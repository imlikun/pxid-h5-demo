const crypto = require('node:crypto');

const cookieName = 'pxid_h5_orders';

function visitorCookie(req) {
  const cookie = (req.get('cookie') || '').split(';').map(part => part.trim())
    .find(part => part.startsWith(cookieName + '='));
  const token = cookie?.slice(cookieName.length + 1);
  return /^[\w-]{43}$/.test(token || '') ? token : null;
}

function openSession(req, res) {
  if (!visitorCookie(req)) {
    res.cookie(cookieName, crypto.randomBytes(32).toString('base64url'), {
      ...cookieOptions(req), maxAge:365 * 86400_000,
    });
  }
  res.json({ ok:true });
}

function cookieOptions(req) {
  return { httpOnly:true, sameSite:'lax', secure:req.secure || req.get('x-forwarded-proto') === 'https', path:'/demo-api/' };
}

function tokenHash(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function guestOwner(req) {
  const token = visitorCookie(req);
  return token ? tokenHash(token) : null;
}

function requireVisitor(req, res, next) {
  const owner = res.locals.h5Account?.id || guestOwner(req);
  if (!owner) return res.status(401).json({ ok:false, error:'当前会话已过期，请重试' });
  res.locals.h5Visitor = owner;
  next();
}

module.exports = { openSession, requireVisitor, guestOwner, tokenHash, cookieOptions };
