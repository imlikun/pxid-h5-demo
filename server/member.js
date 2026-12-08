const crypto = require('node:crypto');
const path = require('node:path');
const { requireVisitor } = require('./visitor-session');
const { decodeImage } = require('./image-data');
const { readOwnedConfiguration } = require('./configurations');

const dataDirectory = process.env.PXID_H5_DATA_DIR || path.join(__dirname, '../demo');
const { stores, models, bookingServices, feedbackCategories } = require(path.join(dataDirectory, 'member-data.js'));
const { list, anniversary } = require(path.join(dataDirectory, 'activities.js'));
const products = require(process.env.PXID_SHOP_CATALOG || path.join(__dirname, '../demo/products.js'));
const activities = new Map([...list, anniversary].map(item => [item.id, item]));
const shanghaiDay = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' });
const recordPrefixes = { booking:'YY', feedback:'FK', repair:'GD', activity:'HD', checkin:'JF', vehicle:'CL' };
const mediaPrefix = '/demo-api/member/media/';
const welcomeGiftCards = 2;
const yesterday = () => shanghaiDay.format(Date.now() - 86400000);
const isConfigurationId = id => Number.isSafeInteger(id) && id > 0;

function normalized(kind, body) {
  const { model, store, slot, service, category, activityId } = body;
  if (kind === 'booking' && models.includes(model) && typeof store === 'string' && Object.hasOwn(stores, store)
      && stores[store].slots.includes(slot) && typeof service === 'string' && Object.hasOwn(bookingServices, service)) {
    return { model, store, storeName:stores[store].label, slot, service:bookingServices[service] };
  }
  if (kind === 'feedback' || kind === 'repair') {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (!description || description.length > 500) return null;
    if (kind === 'feedback' && feedbackCategories.includes(category) && (model === '' || models.includes(model))) {
      return { category, model, description };
    }
    if (kind === 'repair' && models.includes(model)) return { model, description };
  }
  if (kind === 'activity') {
    const event = activities.get(activityId);
    if (event && event.status !== '已结束') return { activityId, title:event.name, venue:event.venue, dates:event.dates };
  }
  if (kind === 'vehicle' && models.includes(model) && body.vin === 'DEMO-PXID-' + model) {
    return { model, vin:body.vin };
  }
  if (kind === 'checkin') return { day:shanghaiDay.format(Date.now()) };
  return null;
}

module.exports = function mountMember(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS member_favorites (
      visitor TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, title TEXT NOT NULL, created_at INTEGER NOT NULL,
      PRIMARY KEY (visitor, kind, target)
    );
    CREATE TABLE IF NOT EXISTS member_profiles (
      visitor TEXT PRIMARY KEY, nickname TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS member_records (
      id TEXT PRIMARY KEY, visitor TEXT NOT NULL, kind TEXT NOT NULL, record_key TEXT NOT NULL,
      payload TEXT NOT NULL, fingerprint TEXT NOT NULL, created_at INTEGER NOT NULL,
      UNIQUE (visitor, kind, record_key)
    );
    CREATE INDEX IF NOT EXISTS idx_member_records_visitor ON member_records(visitor, kind, created_at DESC, id DESC);
    CREATE TABLE IF NOT EXISTS member_media (
      id TEXT PRIMARY KEY, record_id TEXT NOT NULL REFERENCES member_records(id) ON DELETE CASCADE,
      mime TEXT NOT NULL, bytes BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS member_welcome_gifts (
      visitor TEXT PRIMARY KEY, claimed_at INTEGER NOT NULL, cards INTEGER NOT NULL CHECK (cards >= 0),
      gender TEXT, birth_year INTEGER
    );
  `);

  const getProfile = db.prepare('SELECT nickname FROM member_profiles WHERE visitor=?');
  const setProfile = db.prepare('INSERT INTO member_profiles VALUES (?, ?) ON CONFLICT(visitor) DO UPDATE SET nickname=excluded.nickname');
  const getRecords = db.prepare('SELECT * FROM member_records WHERE visitor=? AND kind<>\'checkin\' ORDER BY created_at DESC, id DESC');
  const find = db.prepare('SELECT * FROM member_records WHERE visitor=? AND kind=? AND record_key=?');
  const findVehicle = db.prepare("SELECT * FROM member_records WHERE id=? AND visitor=? AND kind='vehicle'");
  const updateVehicle = db.prepare("UPDATE member_records SET payload=? WHERE id=? AND visitor=? AND kind='vehicle'");
  const points = db.prepare("SELECT COUNT(*) AS count FROM member_records WHERE visitor=? AND kind='checkin'");
  const insert = db.prepare('INSERT INTO member_records VALUES (?, ?, ?, ?, ?, ?, ?)');
  const insertMedia = db.prepare('INSERT INTO member_media VALUES (?, ?, ?, ?)');
  const readMedia = db.prepare('SELECT m.mime, m.bytes FROM member_media m JOIN member_records r ON m.record_id=r.id WHERE m.id=? AND r.visitor=?');
  const record = row => ({ id:row.id, kind:row.kind, createdAt:row.created_at, ...JSON.parse(row.payload) });
  const hasVehicle = db.prepare("SELECT 1 FROM member_records WHERE visitor=? AND kind='vehicle' LIMIT 1");
  const getGift = db.prepare('SELECT cards FROM member_welcome_gifts WHERE visitor=?');
  const addGift = db.prepare(`INSERT INTO member_welcome_gifts (visitor, claimed_at, cards, gender, birth_year)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(visitor) DO NOTHING`);
  const spendCard = db.prepare('UPDATE member_welcome_gifts SET cards=cards-1 WHERE visitor=? AND cards>0');

  function readWelcomeGift(visitor, account) {
    const gift = account && getGift.get(visitor);
    const day = yesterday();
    const cards = gift?.cards || 0;
    return {
      canClaim:Boolean(account && !gift && hasVehicle.get(visitor)),
      claimed:Boolean(gift), cards,
      makeupDay:cards && !find.get(visitor, 'checkin', day) ? day : null,
    };
  }

  const save = db.transaction((visitor, kind, key, payload, images) => {
    const digest = crypto.createHash('sha256').update(JSON.stringify(payload));
    images.forEach(image => digest.update(crypto.createHash('sha256').update(image.bytes).digest()));
    const fingerprint = digest.digest('hex');
    const previous = find.get(visitor, kind, key);
    if (previous) return previous.fingerprint === fingerprint ? record(previous) : null;
    const id = recordPrefixes[kind] + '-' + crypto.randomBytes(7).toString('hex').toUpperCase();
    const createdAt = Date.now();
    const stored = { ...payload, images:images.map((_, index) => mediaPrefix + id + '-' + index) };
    insert.run(id, visitor, kind, key, JSON.stringify(stored), fingerprint, createdAt);
    images.forEach((image, index) => insertMedia.run(id + '-' + index, id, image.mime, image.bytes));
    return { id, kind, createdAt, ...stored };
  });

  const attachConfiguration = db.transaction((req, visitor, {vehicleId, configurationId, previousConfigurationId}) => {
    const row = findVehicle.get(vehicleId,visitor);
    if (!row) return {status:404,error:'找不到这辆车'};
    const payload = JSON.parse(row.payload);
    const currentId = payload.configuration?.id ?? null;
    if (currentId === configurationId) return {record:record(row)};
    if (currentId !== previousConfigurationId) return {status:409,error:'这辆车的配置已更新，请重新打开详情'};
    const plan = readOwnedConfiguration(db,req,visitor,configurationId);
    if (!plan) return {status:404,error:'找不到这份定制方案'};
    if (plan.model !== payload.model) return {status:400,error:'定制方案与车辆型号不匹配'};
    const configuration = {id:plan.id,model:plan.model,savedAt:plan.savedAt,lines:plan.lines};
    const updated = JSON.stringify({...payload,configuration});
    updateVehicle.run(updated,vehicleId,visitor);
    return {record:record({...row,payload:updated})};
  });

  const makeUpCheckin = db.transaction((visitor, day) => {
    if (find.get(visitor, 'checkin', day)) return '昨天已经签到';
    if (!spendCard.run(visitor).changes) return '补签卡已用完';
    save(visitor, 'checkin', day, { day }, []);
    return '';
  });

  app.use('/member', requireVisitor);

  const favorites = db.prepare('SELECT kind, target, title FROM member_favorites WHERE visitor=? ORDER BY created_at DESC, rowid DESC');
  const favoriteTitle = db.prepare('SELECT text FROM posts WHERE id=?');
  const addFavorite = db.prepare('INSERT OR IGNORE INTO member_favorites VALUES (?, ?, ?, ?, ?)');
  const removeFavorite = db.prepare('DELETE FROM member_favorites WHERE visitor=? AND kind=? AND target=?');

  app.get('/member/favorites', (req, res) => {
    res.json({ ok:true, favorites:favorites.all(res.locals.h5Visitor) });
  });

  app.post('/member/favorites', (req, res) => {
    const { kind, target, saved, title } = req.body || {};
    if (!req.is('application/json') || !['post','article','product'].includes(kind) || typeof target !== 'string'
        || !/^[a-z\d][a-z\d_-]{0,79}$/i.test(target) || typeof saved !== 'boolean'
        || (kind === 'product' && !Object.hasOwn(products,target))) {
      return res.status(400).json({ ok:false, error:'收藏对象无效' });
    }
    const visitor = res.locals.h5Visitor;
    if (saved) {
      const original = kind === 'product' ? products[target].name : kind === 'post' ? favoriteTitle.get(target)?.text : '';
      const label = String(original || (typeof title === 'string' ? title : '')).trim().slice(0,100) || '查看收藏';
      addFavorite.run(visitor,kind,target,label,Date.now());
    } else {
      removeFavorite.run(visitor,kind,target);
    }
    res.json({ ok:true, saved });
  });

  app.get('/member', (req, res) => {
    const visitor = res.locals.h5Visitor;
    const account = res.locals.h5Account;
    const day = shanghaiDay.format(Date.now());
    res.json({ ok:true, member:{ account:account?.username || null, nickname:getProfile.get(visitor)?.nickname || '', records:getRecords.all(visitor).map(record),
      points:points.get(visitor).count, checkedIn:Boolean(find.get(visitor, 'checkin', day)), welcomeGift:readWelcomeGift(visitor, account) } });
  });

  app.get('/member/media/:id', (req, res) => {
    if (!/^FK-[A-F\d]{14}-[0-2]$/.test(req.params.id)) return res.sendStatus(404);
    const image = readMedia.get(req.params.id, res.locals.h5Visitor);
    if (!image) return res.sendStatus(404);
    res.set('X-Content-Type-Options', 'nosniff').type(image.mime).send(image.bytes);
  });

  app.post('/member', (req, res) => {
    const body = req.body || {};
    const { kind, key } = body;
    const visitor = res.locals.h5Visitor;
    if (!req.is('application/json') || typeof key !== 'string' || !/^[a-f\d]{32}$/.test(key)) {
      return res.status(400).json({ ok:false, error:'请求格式有误，请重试' });
    }
    if (kind === 'nickname') {
      const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
      if (!nickname || Array.from(nickname).length > 20) return res.status(400).json({ ok:false, error:'请输入 1 至 20 字的昵称' });
      setProfile.run(visitor, nickname);
      return res.json({ ok:true, nickname });
    }
    if (kind === 'vehicle-configuration') {
      if (!res.locals.h5Account) return res.status(401).json({ ok:false, error:'登录后才能关联定制方案' });
      const { vehicleId, configurationId, previousConfigurationId } = body;
      if (typeof vehicleId !== 'string' || !/^CL-[A-F\d]{14}$/.test(vehicleId) ||
          !isConfigurationId(configurationId) || (previousConfigurationId !== null && !isConfigurationId(previousConfigurationId))) {
        return res.status(400).json({ ok:false, error:'请重新选择车辆和定制方案' });
      }
      const result = attachConfiguration.immediate(req,visitor,{vehicleId,configurationId,previousConfigurationId});
      if (result.status) return res.status(result.status).json({ ok:false, error:result.error });
      return res.json({ ok:true, record:result.record });
    }
    if (kind === 'welcome-gift' || kind === 'make-up') {
      const account = res.locals.h5Account;
      if (!account) return res.status(401).json({ ok:false, error:'请先登录账号' });
      if (kind === 'welcome-gift') {
        if (!hasVehicle.get(visitor)) return res.status(403).json({ ok:false, error:'绑定车辆后可领取欢迎礼' });
        const { gender = '', birthYear = '' } = body;
        const year = Number(shanghaiDay.format(Date.now()).slice(0, 4));
        if (!['', 'male', 'female'].includes(gender) || typeof birthYear !== 'string' || (birthYear &&
          (!/^\d{4}$/.test(birthYear) || Number(birthYear) < 1900 || Number(birthYear) > year))) {
          return res.status(400).json({ ok:false, error:'请检查选填资料' });
        }
        addGift.run(visitor, Date.now(), welcomeGiftCards, gender || null, birthYear ? Number(birthYear) : null);
        return res.json({ ok:true, rewardCards:welcomeGiftCards, welcomeGift:readWelcomeGift(visitor, account) });
      }
      const day = yesterday();
      if (body.day !== day) return res.status(409).json({ ok:false, error:'日期已更新，请重新打开签到积分' });
      const error = makeUpCheckin.immediate(visitor, day);
      if (error) return res.status(409).json({ ok:false, error });
      return res.json({ ok:true, points:points.get(visitor).count, welcomeGift:readWelcomeGift(visitor, account) });
    }
    if (kind === 'vehicle' && !res.locals.h5Account) {
      return res.status(401).json({ ok:false, error:'登录后才能绑定车辆' });
    }
    const payload = normalized(kind, body);
    if (!payload) return res.status(400).json({ ok:false, error:'资料有误或活动已结束，请核对后重试' });
    const attachments = body.images === undefined ? [] : body.images;
    if (!Array.isArray(attachments) || attachments.length > (kind === 'feedback' ? 3 : 0)) {
      return res.status(400).json({ ok:false, error:'每条反馈最多添加 3 张图片' });
    }
    let images;
    try { images = attachments.map(decodeImage); }
    catch (error) { return res.status(400).json({ ok:false, error:error.message }); }
    const recordKey = { activity:payload.activityId, checkin:payload.day, vehicle:payload.vin }[kind] || key;
    const saved = save.immediate(visitor, kind, recordKey, payload, images);
    if (!saved) return res.status(409).json({ ok:false, error:'内容已变化，请重新提交' });
    res.json({ ok:true, record:saved });
  });
};
