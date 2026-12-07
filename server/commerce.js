const crypto = require('node:crypto');
const path = require('node:path');
const { openSession, requireVisitor } = require('./visitor-session');
const { readOwnedConfiguration } = require('./configurations');

const catalog = require(process.env.PXID_SHOP_CATALOG || path.join(__dirname, '../demo/products.js'));
const knownProduct = id => typeof id === 'string' && Object.hasOwn(catalog, id) && catalog[id].price > 0;
const validQuantity = (value, min = 1) => Number.isInteger(value) && value >= min && value <= 20;

function normalizeAddress(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object') return null;
  const { recipient, phone, street } = value;
  if (![recipient, phone, street].every(field => typeof field === 'string')) return null;
  const address = { recipient:recipient.trim(), phone:phone.trim(), street:street.trim() };
  if (!address.recipient || address.recipient.length > 32 || !/^\+?[\d()][\d ()-]{5,23}[\d)]$/.test(address.phone)
      || address.phone.replace(/\D/g,'').length < 7 || address.street.length < 5 || address.street.length > 200) return null;
  return address;
}

module.exports = function mountCommerce(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS shop_orders (
      id TEXT PRIMARY KEY,
      visitor TEXT NOT NULL,
      checkout_key TEXT NOT NULL,
      status TEXT NOT NULL,
      total_cents INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (visitor, checkout_key)
    );
    CREATE INDEX IF NOT EXISTS idx_shop_orders_visitor ON shop_orders(visitor, created_at DESC, id DESC);
    CREATE TABLE IF NOT EXISTS shop_order_items (
      order_id TEXT NOT NULL REFERENCES shop_orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_cents INTEGER NOT NULL,
      PRIMARY KEY (order_id, product_id)
    );
    CREATE TABLE IF NOT EXISTS shop_order_details (
      order_id TEXT PRIMARY KEY REFERENCES shop_orders(id) ON DELETE CASCADE,
      address_json TEXT NOT NULL, from_cart INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shop_order_configurations (
      order_id TEXT PRIMARY KEY REFERENCES shop_orders(id) ON DELETE CASCADE,
      configuration_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shop_cart (
      visitor TEXT NOT NULL, product_id TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 20),
      PRIMARY KEY (visitor, product_id)
    );
    CREATE TABLE IF NOT EXISTS shop_addresses (
      visitor TEXT PRIMARY KEY, address_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS shop_cart_updates (
      visitor TEXT NOT NULL, mutation_key TEXT NOT NULL, created_at INTEGER NOT NULL,
      PRIMARY KEY (visitor, mutation_key)
    );
    CREATE INDEX IF NOT EXISTS idx_shop_cart_updates_expiry ON shop_cart_updates(created_at);
  `);

  const withDetails = `SELECT o.*, d.address_json, d.from_cart, c.configuration_json FROM shop_orders o
    LEFT JOIN shop_order_details d ON d.order_id=o.id
    LEFT JOIN shop_order_configurations c ON c.order_id=o.id`;
  const lookup = db.prepare(withDetails + ' WHERE o.visitor=? AND o.checkout_key=?');
  const allOrders = db.prepare(withDetails + ' WHERE o.visitor=? ORDER BY o.created_at DESC, o.id DESC');
  const orderById = db.prepare(withDetails + ' WHERE o.visitor=? AND o.id=?');
  const cancel = db.prepare("UPDATE shop_orders SET status='cancelled' WHERE visitor=? AND id=? AND status='pending_payment'");
  const allItems = db.prepare('SELECT * FROM shop_order_items WHERE order_id=? ORDER BY rowid');
  const insertOrder = db.prepare(`INSERT INTO shop_orders
    (id, visitor, checkout_key, status, total_cents, created_at) VALUES (?, ?, ?, ?, ?, ?)`);
  const insertDetails = db.prepare('INSERT INTO shop_order_details VALUES (?, ?, ?)');
  const insertConfiguration = db.prepare('INSERT INTO shop_order_configurations VALUES (?, ?)');
  const insertItem = db.prepare('INSERT INTO shop_order_items VALUES (?, ?, ?, ?, ?)');
  const readCart = db.prepare('SELECT product_id, quantity FROM shop_cart WHERE visitor = ? ORDER BY rowid');
  const readQuantity = db.prepare('SELECT quantity FROM shop_cart WHERE visitor=? AND product_id=?');
  const writeCart = db.prepare(`INSERT INTO shop_cart VALUES (?, ?, ?)
    ON CONFLICT(visitor, product_id) DO UPDATE SET quantity=excluded.quantity`);
  const removeCart = db.prepare('DELETE FROM shop_cart WHERE visitor=? AND product_id=?');
  const recordCartUpdate = db.prepare('INSERT OR IGNORE INTO shop_cart_updates VALUES (?, ?, ?)');
  const expireCartUpdates = db.prepare('DELETE FROM shop_cart_updates WHERE created_at < ?');
  const readAddress = db.prepare('SELECT address_json FROM shop_addresses WHERE visitor=?');
  const writeAddress = db.prepare('INSERT INTO shop_addresses VALUES (?, ?) ON CONFLICT(visitor) DO UPDATE SET address_json=excluded.address_json');
  const removeAddress = db.prepare('DELETE FROM shop_addresses WHERE visitor=?');

  const cartContents = visitor => Object.fromEntries(readCart.all(visitor).filter(row => knownProduct(row.product_id))
    .map(row => [row.product_id, row.quantity]));
  const quantityInCart = (visitor, id) => readQuantity.get(visitor,id)?.quantity || 0;

  function setQuantity(visitor, id, quantity) {
    if (quantity > 0) writeCart.run(visitor,id,quantity);
    else removeCart.run(visitor,id);
  }

  function record(order) {
    const items = allItems.all(order.id).map(item => ({
      productId:item.product_id, name:item.product_name, quantity:item.quantity, unitCents:item.unit_cents,
    }));
    return { id:order.id, createdAt:order.created_at, status:order.status, totalCents:order.total_cents, items,
      address:order.address_json ? JSON.parse(order.address_json) : null,
      ...(order.configuration_json ? {configuration:JSON.parse(order.configuration_json)} : {}) };
  }

  const createOrder = db.transaction((visitor, key, items, address, fromCart, rememberAddress, configuration) => {
    const previous = lookup.get(visitor, key);
    if (previous) {
      const saved = record(previous);
      const sameItems = saved.items.length === items.length && saved.items.every(item => items.some(next =>
        next.productId === item.productId && next.quantity === item.quantity));
      return sameItems && previous.address_json === address && Boolean(previous.from_cart) === fromCart &&
        previous.configuration_json === configuration ? saved : null;
    }
    if (fromCart && items.some(item => quantityInCart(visitor,item.productId) < item.quantity)) return null;
    const id = 'PX' + crypto.randomBytes(8).toString('hex').toUpperCase();
    const total = items.reduce((sum, item) => sum + item.unitCents * item.quantity, 0);
    insertOrder.run(id, visitor, key, 'pending_payment', total, Date.now());
    if (address) insertDetails.run(id,address,Number(fromCart));
    if (configuration) insertConfiguration.run(id,configuration);
    for (const item of items) {
      insertItem.run(id, item.productId, item.name, item.quantity, item.unitCents);
      if (fromCart) setQuantity(visitor,item.productId,quantityInCart(visitor,item.productId)-item.quantity);
    }
    if (rememberAddress) writeAddress.run(visitor,address);
    return record(lookup.get(visitor, key));
  });

  const importCart = db.transaction((visitor, contents) => {
    for (const [id, quantity] of contents) setQuantity(visitor,id,Math.max(quantity,quantityInCart(visitor,id)));
  });
  const changeCart = db.transaction((visitor, id, quantity, add, key) => {
    if (add) {
      const now = Date.now();
      expireCartUpdates.run(now - 7 * 86400_000);
      if (!recordCartUpdate.run(visitor,key,now).changes) return;
    }
    setQuantity(visitor,id,add ? Math.min(20,quantityInCart(visitor,id)+quantity) : quantity);
  });

  app.get('/orders/session', openSession);
  app.use('/orders', requireVisitor);

  app.get('/orders/cart', (req, res) => res.json({ ok:true, cart:cartContents(res.locals.h5Visitor) }));
  app.post('/orders/cart', (req, res) => {
    const visitor = res.locals.h5Visitor;
    const { action, productId, quantity, contents, key } = req.body || {};
    if (!req.is('application/json')) return res.status(400).json({ ok:false, error:'请求格式有误' });
    if (action === 'import') {
      const entries = contents && typeof contents === 'object' && !Array.isArray(contents) ? Object.entries(contents) : [];
      importCart.immediate(visitor,entries.filter(([id,count]) => knownProduct(id) && validQuantity(count)));
    } else {
      const add = action === 'add';
      if ((!add && action !== 'set') || !knownProduct(productId) || !validQuantity(quantity, add ? 1 : 0)
          || (add && (typeof key !== 'string' || !/^[a-f\d]{32}$/.test(key)))) {
        return res.status(400).json({ ok:false, error:'商品或数量不正确' });
      }
      changeCart.immediate(visitor,productId,quantity,add,key);
    }
    res.json({ ok:true, cart:cartContents(visitor) });
  });

  app.get('/orders/address', (req, res) => {
    const saved = readAddress.get(res.locals.h5Visitor);
    res.json({ ok:true, address:saved ? JSON.parse(saved.address_json) : null });
  });
  app.post('/orders/address', (req, res) => {
    if (!req.is('application/json')) return res.status(400).json({ ok:false, error:'请求格式有误' });
    const visitor = res.locals.h5Visitor;
    if (req.body?.action === 'remove') {
      removeAddress.run(visitor);
      return res.json({ ok:true, address:null });
    }
    const address = normalizeAddress(req.body?.address);
    if (!address) return res.status(400).json({ ok:false, error:'请填写有效的收货人、联系电话和详细地址' });
    writeAddress.run(visitor, JSON.stringify(address));
    res.json({ ok:true, address });
  });

  app.get('/orders', (req, res) => {
    res.json({ ok:true, orders:allOrders.all(res.locals.h5Visitor).map(record) });
  });

  app.post('/orders/:id/cancel', (req, res) => {
    if (!req.is('application/json')) return res.status(400).json({ ok:false, error:'请求格式有误' });
    const visitor = res.locals.h5Visitor;
    const { id } = req.params;
    cancel.run(visitor,id);
    const order = orderById.get(visitor,id);
    if (!order) return res.status(404).json({ ok:false, error:'订单不存在' });
    if (order.status !== 'cancelled') return res.status(409).json({ ok:false, error:'当前订单无法取消' });
    res.json({ ok:true, order:record(order) });
  });

  app.post('/orders', (req, res) => {
    const { checkoutKey, items, address:rawAddress, fromCart = false, rememberAddress = false, configurationId } = req.body || {};
    if (!req.is('application/json') || typeof checkoutKey !== 'string' || !/^[a-f\d-]{32,64}$/i.test(checkoutKey)
        || !Array.isArray(items) || !items.length || items.length > Object.keys(catalog).length) {
      return res.status(400).json({ ok:false, error:'订单商品为空或格式不正确' });
    }
    const address = rawAddress === undefined ? null : normalizeAddress(rawAddress);
    if (typeof fromCart !== 'boolean' || typeof rememberAddress !== 'boolean'
        || ((rawAddress !== undefined || fromCart || rememberAddress) && !address)) {
      return res.status(400).json({ ok:false, error:'请填写有效的收货人、联系电话和详细地址' });
    }
    const products = new Set();
    const lines = [];
    for (const item of items) {
      const { productId, quantity } = item || {};
      if (!knownProduct(productId) || products.has(productId) || !validQuantity(quantity)) {
        return res.status(400).json({ ok:false, error:'商品或数量不正确，请重新选择' });
      }
      const { name, price } = catalog[productId];
      if (!Number.isFinite(price) || price <= 0) return res.status(400).json({ ok:false, error:'此商品当前无法下单' });
      products.add(productId);
      lines.push({ productId, name, quantity, unitCents:Math.round(price * 100) });
    }
    let configuration = null;
    if (configurationId !== undefined) {
      if (!res.locals.h5Account) return res.status(401).json({ ok:false, error:'请先登录购买定制方案' });
      const plan = readOwnedConfiguration(db,req,res.locals.h5Visitor,configurationId);
      if (!plan) return res.status(404).json({ ok:false, error:'找不到这份定制方案' });
      if (!address || fromCart || lines.length !== 1 || lines[0].quantity !== 1 ||
          lines[0].productId !== 'model-' + plan.model.toLowerCase()) {
        return res.status(400).json({ ok:false, error:'订单与定制车型不匹配，请返回确认' });
      }
      configuration = JSON.stringify(plan);
    }
    const order = createOrder.immediate(res.locals.h5Visitor, checkoutKey, lines, address ? JSON.stringify(address) : null,
      fromCart, rememberAddress, configuration);
    if (!order) return res.status(409).json({ ok:false, error:fromCart ? '购物车已更新，请返回确认' : '订单内容已变更，请重新确认' });
    res.json({ ok:true, order });
  });
};
