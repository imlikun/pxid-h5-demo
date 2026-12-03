# PXID H5 Demo

品向智行（PXID）「发现 / 精选」H5，按保时捷 App 版式 1:1 复刻，嵌在 Flutter App 内，同时支持手机浏览器直接演示。

- **线上**：https://appin.site/nav/pxid-h5-demo/
- **交接文档**：`交接说明-PXID-H5-DEMO-20261203.md`（在上级目录）
- **仓库**：
  - GitHub `git@github.com:imlikun/pxid-h5-demo.git`
  - GitLab `git@47.100.82.63:likun/pxid-h5-demo.git`

## 目录

```
*.html              21 个页面，各自内联 <style>
demo/
  app.js            通用渲染库（帖子流、商品列表、详情页、发帖页）
  api.js            后端接入（发帖 / 评论 / 点赞，localStorage 降级）
  products.js       31 个商品详情数据
  fonts.css         中文字体（思源黑体子集）+ 全局字体栈
  fullscreen.js     全屏通道（ENABLED=false，等 Flutter）
  hero-swipe.js     Hero 手势轮播
  base.css          跨页覆盖样式
  route.js          hash 路由表
assets/
  v2/               商品图、帖子实拍、Hero 图、路线地图 SVG、头像
  video/            Hero 视频 10 条（720p / 6 秒）
  fonts/            思源黑体子集 ×4 + 等线 Bold
server/
  server.js         demo 社区后端（Node + SQLite，独立部署）
```

## 页面

| 页面 | 说明 |
|---|---|
| `recommend.html` | 推荐流：视频 Hero + 社群精选路线 + 帖子流 |
| `community.html` | 社区：视频 Hero + 三入口 + 帖子流 + 发帖 FAB |
| `activity.html` | 活动列表（10 个） |
| `calendar.html` | 活动日历（点日期看当天活动） |
| `featured.html` | 精选 |
| `shop-list.html` | 商品列表（31 个） |
| `shop-detail.html` | 商品详情（4 图轮播 + 4 Tab 滚动联动） |
| `routes.html` | 社群路线列表 |
| `route-detail.html` | 路线详情 |
| `post-detail.html` | 帖子详情（评论 / 点赞接后端） |
| `post-compose.html` | 发帖 |
| `topics.html` `topic-detail.html` | 话题 |
| `article-detail.html` `activity-detail.html` | 文章 / 活动详情 |
| `search.html` `shop-category.html` `post-templates.html` | 搜索 / 分类 / 模板 |

## 本地预览

页面全是静态文件，起个静态服务器即可：

```bash
# 在仓库根目录
npx serve .          # 或 python -m http.server 8791
```

注意：`assets/video/` 若缺失，Hero 会显示黑屏（视频文件较大，按需从服务器拉取）。

## 部署

前端是纯静态，直接同步到服务器目录：

```bash
scp <改动的文件> root@101.133.136.140:/tmp/
ssh root@101.133.136.140 "cd /www/wwwroot/appin.site/nav/pxid-h5-demo && cp /tmp/<文件> . && chown www:www <文件>"
```

要点：
- **点名文件上传，不要整包覆盖**（服务器上有本地没有的素材）
- 上传后必须 `chown www:www`
- 改了 JS/CSS 记得升版本号（`app.js?v=N`），否则浏览器读缓存

## 后端

`server/server.js` 是独立服务，与前端同域反代：

```
浏览器 → https://appin.site/demo-api/* → nginx → 127.0.0.1:8710
```

部署：

```bash
scp server/server.js root@101.133.136.140:/root/pxid-demo-api/
ssh root@101.133.136.140 "cd /root/pxid-demo-api && pm2 restart pxid-demo-api"
```

依赖：`express` + `better-sqlite3`（复用 `/root/pxid-feed-server/node_modules`）。

接口：

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/posts` | 帖子列表（带点赞数、评论数、是否已赞） |
| POST | `/posts` | 发帖 |
| GET | `/posts/:id/comments` | 评论列表 |
| POST | `/posts/:id/comments` | 发评论 |
| POST | `/like` | 点赞 / 取消（`{type, id, device}`） |
| GET | `/health` | 健康检查 |

**不需要登录**：前端 localStorage 生成 `pxid_device`，昵称默认「车友+尾号」。

## 数据重置（演示前）

```bash
ssh root@101.133.136.140 "cd /root/pxid-demo-api && node -e \"
const db=require('better-sqlite3')('./demo.db');
db.exec('DELETE FROM posts; DELETE FROM comments; DELETE FROM likes;');
\""
```

## 注意

- **本机加密壳**：ffmpeg 生成的视频、npm pack 的压缩包、字体子集产物都可能被包一层，上传前先 `cp` 一份用副本
- **前端目录不是 git 仓库的来源**：线上目录的改动需要手动同步回本仓库
- 详见 `交接说明-PXID-H5-DEMO-20261203.md`
