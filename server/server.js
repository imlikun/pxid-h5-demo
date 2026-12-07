/* 品向智行 demo 社区后端（2026-12-03）
   独立服务，不动 pxid-feed-server。
   库：同目录 demo.db；端口 8710；nginx 反代 /demo-api/ → 127.0.0.1:8710/
   社区支持访客和 H5 账号。 */
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');
const mountCommerce = require('./commerce');
const mountConfigurations = require('./configurations');
const mountMember = require('./member');
const createAccounts = require('./accounts');
const { decodeImage } = require('./image-data');

const PORT = process.env.PORT || 8710;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'demo.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.exec(`
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author TEXT NOT NULL,
  avatar TEXT,
  topic TEXT,
  place TEXT,
  text TEXT NOT NULL,
  images TEXT DEFAULT '[]',
  device TEXT,
  created_at INTEGER NOT NULL,
  base_likes INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_posts_newest ON posts(created_at DESC, id DESC);
CREATE TABLE IF NOT EXISTS post_media (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  bytes BLOB NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_post_media_post ON post_media(post_id);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  author TEXT NOT NULL,
  avatar TEXT,
  parent_id TEXT,
  text TEXT NOT NULL,
  device TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id, created_at);
CREATE TABLE IF NOT EXISTS likes (
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (target_type, target_id, device)
);
`);

db.transaction(() => {
  const postColumns = db.pragma('table_info(posts)');
  const commentColumns = db.pragma('table_info(comments)');
  if (!postColumns.some(column => column.name === 'place')) db.exec('ALTER TABLE posts ADD COLUMN place TEXT');
  if (!postColumns.some(column => column.name === 'submission_id')) db.exec('ALTER TABLE posts ADD COLUMN submission_id TEXT');
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_posts_submission ON posts(device, submission_id) WHERE submission_id IS NOT NULL');
  if (!commentColumns.some(column => column.name === 'parent_id')) db.exec('ALTER TABLE comments ADD COLUMN parent_id TEXT');
})();

const app = express();

// 同域反代，理论上不需要 CORS；留着以防直连
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: '2mb' }));
const accounts = createAccounts(db);
app.use(accounts.resolve);

const uid = () => crypto.randomBytes(8).toString('hex');
const now = () => Date.now();
const mediaPrefix = '/demo-api/post-media/';

function communityDevice(res, value) {
  if (res.locals.h5Account) return res.locals.h5Account.id;
  const device = typeof value === 'string' ? value.slice(0, 120) : '';
  return device.startsWith('account:') ? '' : device;
}

function communityAuthor(res, author) {
  const account = res.locals.h5Account;
  if (!account) return author;
  return db.prepare('SELECT nickname FROM member_profiles WHERE visitor = ?').get(account.id)?.nickname || account.username;
}

function parsePostImage(value) {
  if (typeof value !== 'string') throw new Error('图片格式无法读取');
  if (/^(?:https:\/\/[^\s]+|\.\/assets\/[^\s]+|\/nav\/pxid-h5-demo\/assets\/[^\s]+)$/.test(value) && value.length < 2048) return { url:value };
  return decodeImage(value);
}

function likeCount(type, id) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE target_type=? AND target_id=?').get(type, id);
  return row ? row.n : 0;
}
function likedBy(type, id, device) {
  if (!device) return false;
  return !!db.prepare('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND device=?').get(type, id, device);
}

function postRecord(row, device) {
  let images = [];
  try {
    const parsed = JSON.parse(row.images || '[]');
    if (Array.isArray(parsed)) images = parsed;
  } catch {}
  return {
    id:row.id, author:row.author, avatar:row.avatar, topic:row.topic, place:row.place,
    text:row.text, images, createdAt:row.created_at,
    likes:(row.base_likes || 0) + likeCount('post', row.id),
    liked:likedBy('post', row.id, device),
    comments:db.prepare('SELECT COUNT(*) AS n FROM comments WHERE post_id=?').get(row.id).n,
    mine:!!device && row.device === device,
  };
}

/* ---------------- 帖子 ---------------- */
app.get('/posts', (req, res) => {
  const device = communityDevice(res, req.query.device);
  const limit = req.query.limit === undefined ? 100 : Number(req.query.limit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ok:false, error:'invalid page size'});
  }
  const clauses = [];
  const values = [];
  const topic = req.query.topic;
  if (typeof topic === 'string' && topic) {
    clauses.push('topic = ?');
    values.push(topic);
  }
  const before = req.query.before;
  if (before !== undefined) {
    try {
      if (typeof before !== 'string' || before.length > 256) throw new Error('invalid cursor');
      const cursor = JSON.parse(Buffer.from(before, 'base64url').toString());
      if (!Array.isArray(cursor) || !Number.isSafeInteger(cursor[0])
        || typeof cursor[1] !== 'string' || !cursor[1]) throw new Error('invalid cursor');
      clauses.push('(created_at, id) < (?, ?)');
      values.push(cursor[0], cursor[1]);
    } catch {
      return res.status(400).json({ok:false, error:'invalid cursor'});
    }
  }
  const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
  const rows = db.prepare('SELECT * FROM posts' + where + ' ORDER BY created_at DESC, id DESC LIMIT ?')
    .all(...values, limit + 1);
  const hasMore = rows.length > limit;
  if (hasMore) rows.pop();
  const last = rows[rows.length - 1];
  const nextCursor = hasMore ? Buffer.from(JSON.stringify([last.created_at, last.id])).toString('base64url') : null;
  res.json({ok:true, posts:rows.map(row => postRecord(row, device)), nextCursor});
});

app.get('/posts/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM posts WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ ok:false, error:'post not found' });
  res.json({ ok:true, post:postRecord(row, communityDevice(res, req.query.device)) });
});

const savePost = db.transaction((b, text, images, device, submissionId) => {
  if (submissionId) {
    const saved = db.prepare('SELECT id FROM posts WHERE device=? AND submission_id=?').get(device, submissionId);
    if (saved) return saved.id;
  }
  const id = 'p' + uid();
  const urls = images.map((image, index) => image.url || mediaPrefix + id + '-' + index);
  db.prepare(`INSERT INTO posts (id, author, avatar, topic, place, text, images, device, created_at, submission_id)
              VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
    id,
    String(b.author || '车友').slice(0, 20),
    String(b.avatar || ''),
    String(b.topic || '骑行日常').slice(0, 20),
    String(b.place || '').slice(0, 30),
    text.slice(0, 500),
    JSON.stringify(urls),
    device,
    now(),
    submissionId
  );
  const insertImage = db.prepare('INSERT INTO post_media (id, post_id, mime, bytes) VALUES (?, ?, ?, ?)');
  images.forEach((image, index) => {
    if (image.bytes) insertImage.run(id + '-' + index, id, image.mime, image.bytes);
  });
  return id;
});

app.post('/posts', (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim();
  const rawImages = Array.isArray(b.images) ? b.images.slice(0, 9) : [];
  if (!text && !rawImages.length) return res.status(400).json({ ok:false, error:'请填写正文或添加图片' });
  const device = communityDevice(res, b.device);
  const submissionId = typeof b.submissionId === 'string' && /^[a-z\d-]{32,64}$/i.test(b.submissionId) && device ? b.submissionId : null;
  let images;
  try { images = rawImages.map(parsePostImage); }
  catch (error) { return res.status(400).json({ ok:false, error:error.message }); }
  const id = savePost.immediate({ ...b, author:communityAuthor(res, b.author) }, text, images, device, submissionId);
  res.json({ ok: true, id });
});

app.get('/post-media/:id', (req, res) => {
  if (!/^p[a-f\d]{16}-[0-8]$/.test(req.params.id)) return res.sendStatus(404);
  const asset = db.prepare('SELECT mime, bytes FROM post_media WHERE id=?').get(req.params.id);
  if (!asset) return res.sendStatus(404);
  res.set('X-Content-Type-Options', 'nosniff').type(asset.mime).send(asset.bytes);
});

/* ---------------- 评论 ---------------- */
app.get('/posts/:id/comments', (req, res) => {
  const device = communityDevice(res, req.query.device);
  const rows = db.prepare('SELECT * FROM comments WHERE post_id=? ORDER BY created_at ASC').all(req.params.id);
  res.json({
    ok: true,
    comments: rows.map(r => ({
      id: r.id, author: r.author, avatar: r.avatar, text: r.text, parent: r.parent_id,
      createdAt: r.created_at,
      likes: likeCount('comment', r.id),
      liked: likedBy('comment', r.id, device),
      mine: !!device && r.device === device,
    })),
  });
});

app.post('/posts/:id/comments', (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim();
  if (!text) return res.status(400).json({ ok: false, error: 'empty text' });
  const id = 'c' + uid();
  const author = String(communityAuthor(res, b.author) || '车友').slice(0,20);
  db.prepare(`INSERT INTO comments (id, post_id, author, avatar, parent_id, text, device, created_at)
              VALUES (?,?,?,?,?,?,?,?)`).run(
    id, req.params.id,
    author,
    String(b.avatar || ''),
    typeof b.parent === 'string' ? b.parent.slice(0, 64) : null,
    text.slice(0, 500),
    communityDevice(res, b.device),
    now()
  );
  res.json({ ok: true, id, author });
});

/* ---------------- 点赞 ---------------- */
app.post('/like', (req, res) => {
  const b = req.body || {};
  const type = b.type === 'comment' ? 'comment' : 'post';
  const id = String(b.id || '');
  const device = communityDevice(res, b.device);
  if (!id || !device) return res.status(400).json({ ok: false, error: 'id/device required' });

  const existing = db.prepare('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND device=?').get(type, id, device);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE target_type=? AND target_id=? AND device=?').run(type, id, device);
  } else {
    db.prepare('INSERT INTO likes (target_type, target_id, device, created_at) VALUES (?,?,?,?)').run(type, id, device, now());
  }
  const post = type === 'post' ? db.prepare('SELECT base_likes FROM posts WHERE id=?').get(id) : null;
  res.json({ ok: true, liked: !existing, count: (post?.base_likes || 0) + likeCount(type, id) });
});

/* ---------------- 健康检查 ---------------- */
app.get('/health', (req, res) => {
  const p = db.prepare('SELECT COUNT(*) AS n FROM posts').get().n;
  const c = db.prepare('SELECT COUNT(*) AS n FROM comments').get().n;
  res.json({ ok: true, posts: p, comments: c, ts: now() });
});

mountCommerce(app, db);
mountConfigurations(app, db);
mountMember(app, db);
accounts.mount(app);

app.use((error, req, res, next) => {
  if (error.type === 'entity.too.large') return res.status(413).json({ ok:false, error:'payload too large' });
  next(error);
});

const server = app.listen(PORT, process.env.HOST, () => console.log(`[pxid-demo-api] listening on ${server.address().port}, db=${DB_PATH}`));
