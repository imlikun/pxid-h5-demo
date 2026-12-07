const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { guestOwner, tokenHash, cookieOptions, requireVisitor } = require('./visitor-session');

const derive = promisify(crypto.scrypt);
const cookie = 'pxid_h5_account';
const sessionLifetime = 30 * 86400_000;
const attemptWindow = 10 * 60_000;
const emptySalt = '00000000000000000000000000000000';
const transferable = ['shop_orders', 'shop_cart', 'shop_cart_updates', 'shop_addresses', 'configuration_saves',
  'member_profiles', 'member_records', 'member_favorites'];

module.exports = function createAccounts(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS h5_accounts (
      id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, password_hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS h5_account_sessions (
      token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES h5_accounts(id), expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_h5_account_session_expiry ON h5_account_sessions(expires_at);
  `);
  const accountByName = db.prepare('SELECT * FROM h5_accounts WHERE username = ?');
  const accountBySession = db.prepare(`
    SELECT a.id, a.username FROM h5_account_sessions s JOIN h5_accounts a ON a.id=s.account_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `);
  const accountInsert = db.prepare('INSERT INTO h5_accounts VALUES (?, ?, ?, ?)');
  const sessionInsert = db.prepare('INSERT INTO h5_account_sessions VALUES (?, ?, ?)');
  const sessionDelete = db.prepare('DELETE FROM h5_account_sessions WHERE token_hash = ?');
  const sessionPurge = db.prepare('DELETE FROM h5_account_sessions WHERE expires_at <= ?');
  const attempts = new Map();

  function readSession(req) {
    const raw = req.get('cookie') || '';
    const token = raw.split(';').map(part => part.trim()).find(part => part.startsWith(cookie + '='))?.slice(cookie.length + 1);
    return /^[\w-]{43}$/.test(token || '') ? tokenHash(token) : null;
  }

  function resolve(req, res, next) {
    const token = readSession(req);
    if (token) res.locals.h5Account = accountBySession.get(token, Date.now());
    next();
  }

  function allowed(req, username) {
    const now = Date.now();
    for (const [key, count] of attempts) if (count.until <= now) attempts.delete(key);
    const peer = req.socket.remoteAddress;
    const address = /^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(peer) ? req.get('x-real-ip') || peer : peer;
    const keys = [[`ip:${address}`, 50], [`user:${username}`, 12]];
    if (attempts.size > 5000 || keys.some(([key, limit]) => (attempts.get(key)?.count || 0) >= limit)) return false;
    for (const [key] of keys) {
      const current = attempts.get(key);
      attempts.set(key, current ? { ...current, count:current.count + 1 } : { count:1, until:now + attemptWindow });
    }
    return true;
  }

  function mount(app) {
    const moveOwnership = transferable.map(table => db.prepare(`UPDATE ${table} SET visitor = ? WHERE visitor = ?`));
    const create = db.transaction((username, salt, hash, guest) => {
      if (accountByName.get(username)) return null;
      const id = 'account:' + crypto.randomBytes(24).toString('hex');
      accountInsert.run(id, username, salt, hash);
      if (guest) for (const move of moveOwnership) move.run(id, guest);
      return { id, username };
    });

    app.get('/account', (req, res) => {
      const account = res.locals.h5Account;
      res.json({ ok:true, account:account ? { username:account.username } : null });
    });

    app.post('/account', requireVisitor, async (req, res, next) => {
      if (!req.is('application/json')) return res.status(400).json({ ok:false, error:'请求格式有误' });
      const { action, username:raw, password } = req.body || {};
      if (action === 'logout') {
        const active = readSession(req);
        if (active) sessionDelete.run(active);
        res.clearCookie(cookie, cookieOptions(req));
        return res.json({ ok:true, account:null });
      }
      if (res.locals.h5Account) return res.status(409).json({ ok:false, error:'请先退出当前账号' });
      const username = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
      const minimumPasswordLength = action === 'register' ? 8 : 1;
      if (!['register','login'].includes(action) || !/^[a-z0-9][a-z0-9._-]{3,23}$/.test(username)
          || typeof password !== 'string' || password.length < minimumPasswordLength || password.length > 72) {
        const error = action === 'register'
          ? '账号需为 4–24 位英文字母或数字，可含 . _ -。密码需为 8–72 字符。'
          : '请输入有效的账号和密码';
        return res.status(400).json({ ok:false, error });
      }
      if (!allowed(req, username)) return res.status(429).json({ ok:false, error:'尝试次数较多，请稍后重试' });
      try {
        let account;
        if (action === 'register') {
          const salt = crypto.randomBytes(16).toString('hex');
          const hash = await derive(password, salt, 64);
          account = create.immediate(username, salt, hash, guestOwner(req));
          if (!account) return res.status(409).json({ ok:false, error:'该账号已被注册' });
        } else {
          account = accountByName.get(username);
          const hash = await derive(password, account?.salt || emptySalt, 64);
          if (!account || !crypto.timingSafeEqual(account.password_hash, hash)) {
            return res.status(401).json({ ok:false, error:'账号或密码不正确' });
          }
        }
        const token = crypto.randomBytes(32).toString('base64url');
        sessionPurge.run(Date.now());
        sessionInsert.run(tokenHash(token), account.id, Date.now() + sessionLifetime);
        res.cookie(cookie, token, { ...cookieOptions(req), maxAge:sessionLifetime });
        res.json({ ok:true, account:{ username:account.username } });
      } catch (error) { next(error); }
    });
  }

  return { resolve, mount };
};
