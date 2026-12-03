/* 品向智行 demo 社区后端（2026-12-03）
   独立服务，不动 pxid-feed-server。
   库：同目录 demo.db；端口 8710；nginx 反代 /demo-api/ → 127.0.0.1:8710/
   身份：前端 localStorage 生成 device，不登录。 */
const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const crypto = require('crypto');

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
  text TEXT NOT NULL,
  images TEXT DEFAULT '[]',
  device TEXT,
  created_at INTEGER NOT NULL,
  base_likes INTEGER DEFAULT 0
);
CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  author TEXT NOT NULL,
  avatar TEXT,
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

const app = express();
app.use(express.json({ limit: '2mb' }));

// 同域反代，理论上不需要 CORS；留着以防直连
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

const uid = () => crypto.randomBytes(8).toString('hex');
const now = () => Date.now();

function likeCount(type, id) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM likes WHERE target_type=? AND target_id=?').get(type, id);
  return row ? row.n : 0;
}
function likedBy(type, id, device) {
  if (!device) return false;
  return !!db.prepare('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND device=?').get(type, id, device);
}

/* ---------------- 帖子 ---------------- */
app.get('/posts', (req, res) => {
  const device = String(req.query.device || '');
  const rows = db.prepare('SELECT * FROM posts ORDER BY created_at DESC LIMIT 100').all();
  const out = rows.map(r => {
    let images = [];
    try { images = JSON.parse(r.images || '[]'); } catch (e) {}
    return {
      id: r.id, author: r.author, avatar: r.avatar, topic: r.topic,
      text: r.text, images, createdAt: r.created_at,
      likes: (r.base_likes || 0) + likeCount('post', r.id),
      liked: likedBy('post', r.id, device),
      comments: db.prepare('SELECT COUNT(*) AS n FROM comments WHERE post_id=?').get(r.id).n,
      mine: !!device && r.device === device,
    };
  });
  res.json({ ok: true, posts: out });
});

app.post('/posts', (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim();
  if (!text) return res.status(400).json({ ok: false, error: 'empty text' });
  const id = 'p' + uid();
  const images = Array.isArray(b.images) ? b.images.slice(0, 9) : [];
  db.prepare(`INSERT INTO posts (id, author, avatar, topic, text, images, device, created_at)
              VALUES (?,?,?,?,?,?,?,?)`).run(
    id,
    String(b.author || '车友').slice(0, 20),
    String(b.avatar || ''),
    String(b.topic || '骑行日常').slice(0, 20),
    text.slice(0, 500),
    JSON.stringify(images),
    String(b.device || ''),
    now()
  );
  res.json({ ok: true, id });
});

/* ---------------- 评论 ---------------- */
app.get('/posts/:id/comments', (req, res) => {
  const device = String(req.query.device || '');
  const rows = db.prepare('SELECT * FROM comments WHERE post_id=? ORDER BY created_at ASC').all(req.params.id);
  res.json({
    ok: true,
    comments: rows.map(r => ({
      id: r.id, author: r.author, avatar: r.avatar, text: r.text,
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
  db.prepare(`INSERT INTO comments (id, post_id, author, avatar, text, device, created_at)
              VALUES (?,?,?,?,?,?,?)`).run(
    id, req.params.id,
    String(b.author || '车友').slice(0, 20),
    String(b.avatar || ''),
    text.slice(0, 500),
    String(b.device || ''),
    now()
  );
  res.json({ ok: true, id });
});

/* ---------------- 点赞 ---------------- */
app.post('/like', (req, res) => {
  const b = req.body || {};
  const type = b.type === 'comment' ? 'comment' : 'post';
  const id = String(b.id || '');
  const device = String(b.device || '');
  if (!id || !device) return res.status(400).json({ ok: false, error: 'id/device required' });

  const existing = db.prepare('SELECT 1 FROM likes WHERE target_type=? AND target_id=? AND device=?').get(type, id, device);
  if (existing) {
    db.prepare('DELETE FROM likes WHERE target_type=? AND target_id=? AND device=?').run(type, id, device);
  } else {
    db.prepare('INSERT INTO likes (target_type, target_id, device, created_at) VALUES (?,?,?,?)').run(type, id, device, now());
  }
  res.json({ ok: true, liked: !existing, count: likeCount(type, id) });
});

/* ---------------- 健康检查 ---------------- */
app.get('/health', (req, res) => {
  const p = db.prepare('SELECT COUNT(*) AS n FROM posts').get().n;
  const c = db.prepare('SELECT COUNT(*) AS n FROM comments').get().n;
  res.json({ ok: true, posts: p, comments: c, ts: now() });
});

app.listen(PORT, () => console.log(`[pxid-demo-api] listening on ${PORT}, db=${DB_PATH}`));
