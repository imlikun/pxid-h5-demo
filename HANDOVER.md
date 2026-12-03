# PXID H5 Demo · 任务交接说明

> 交接对象：Codex（接手的开发代理）
> 交接时间：2026-12-03
> 交接人：上一轮执行的 agent
> 目的：坤哥要拿这套东西**在办公室给同事演示**，请你查漏补缺，重点是「演示时不能卡壳」。

---

## 0. 一句话定位

用保时捷 App 的版式做品向智行（PXID）的「发现 / 精选」H5，**嵌在 Flutter App 里**，同时也要能直接用手机浏览器打开演示。
本仓库是 **demo 站**，不是正式产品：`https://appin.site/nav/pxid-h5-demo/`

三个 tab 的归属：

| Tab | 归属 |
|---|---|
| 发现（推荐 / 社区 / 活动） | **本项目** |
| 精选 | **本项目** |
| 购车 / 服务 / 我的 | Flutter 原生，不归本项目 |

---

## 1. 环境与账号

| 项 | 值 |
|---|---|
| 线上入口 | `https://appin.site/nav/pxid-h5-demo/` |
| 服务器 | `root@101.133.136.140`（SSH 已配置免密，可直接 `ssh root@101.133.136.140`） |
| 前端目录 | `/www/wwwroot/appin.site/nav/pxid-h5-demo/` |
| 后端目录 | `/root/pxid-demo-api/` |
| 后端进程 | pm2 `pxid-demo-api`（端口 **8710**） |
| 数据库 | `/root/pxid-demo-api/demo.db`（SQLite） |
| nginx 配置 | `/www/server/panel/vhost/nginx/appin.site.ssl.conf` |
| 接口前缀 | `https://appin.site/demo-api/`（nginx 反代到 8710） |

🔴 **前端目录不是 git 仓库**，没有版本控制。所有回滚只能靠同目录下的 `.bak-rN/` 快照：

```
.bak-r3/  .bak-r4/  .bak-r5/  .bak-r6/  .bak-r7/  .bak-r8/
```

按时间递增，`.bak-r8` 最新（12-03 下午）。

---

## 2. 技术架构

```
手机浏览器 / Flutter WebView
        │
        ├── 静态页面（21 个 .html，各自内联 <style>）
        │      ├── demo/app.js      通用渲染库（帖子流、商品列表、详情页、发帖页）
        │      ├── demo/api.js      后端接入（发帖/评论/点赞，localStorage 降级）
        │      ├── demo/products.js 31 个商品详情数据
        │      ├── demo/fonts.css   中文字体（思源黑体子集）
        │      ├── demo/fullscreen.js 全屏通道（当前关闭）
        │      ├── demo/hero-swipe.js 手势轮播
        │      └── demo/route.js    hash 路由表
        │
        └── /demo-api/*  →  nginx  →  127.0.0.1:8710  (Node + SQLite)
```

**为什么后端单独起一个服务**：现有的 `pxid-feed-server`（pm2 `pxid-feed`，端口 8700）是正式内容服务，4000 行、风险高。演示用的社交数据单独一套，互不影响。

---

## 3. 文件地图

### 3.1 页面（21 个）

| 文件 | 说明 | 数据来源 |
|---|---|---|
| `recommend.html` | 推荐流：Hero 视频轮播 10 帧 → 社群精选路线模块 → 10 条帖子 → 热门话题 6 条 | 静态 + `app.js` + `api.js` |
| `community.html` | 社区：Hero 视频 7 帧 → 订阅条 → 三入口 → 10 条帖子 → 右下角发帖 FAB | 同上 |
| `activity.html` | 活动：Hero 视频 4 帧 → 筛选栏 → **10 个活动卡** | 静态 |
| `featured.html` | 精选：Hero 视频 6 帧 → 四宫格 → 商品栏 | 静态 + `app.js` |
| `shop-list.html` | 商品列表，**31 个商品全展示** | `app.js` catalog |
| `shop-detail.html` | 商品详情：**4 图轮播 + 4 个 Tab 滚动联动** | `products.js` |
| `routes.html` | 社群路线列表：4 张横滑精选卡 + 7 条列表 | 页内 `ROUTES` |
| `route-detail.html` | 路线详情：Hero → 订阅条 → 必驾推荐地图卡 → 臻选 → 话题 → 更多路线 | 页内 11 条数据 |
| `calendar.html` | 活动日历：7 个活动挂日期，点日期弹当天活动 | 页内 `EVENTS` |
| `post-detail.html` | 帖子详情：正文 + 评论（接口）+ 点赞（接口） | `app.js` + `api.js` |
| `post-compose.html` | 发帖：文字 + 图片 → 接口 | `api.js` |
| `topics.html` | 话题广场 8 个 | 静态 |
| `topic-detail.html` | 话题详情 | 静态 |
| `activity-detail.html` | 活动详情（海报全宽 + 报名条） | 静态 |
| `article-detail.html` | 文章详情 | `app.js` |
| `post-templates.html` | 发帖模板 | 静态 |
| `shop-category.html` | 商品分类 | `app.js` |
| `search.html` | 搜索 | `app.js` |
| `index.html` | 入口（hash 路由跳转） | `route.js` |
| `discover.html` | 站点总入口（预览用） | 静态 |
| `probe.html` | 环境探针（调试用，上线前可删） | — |

### 3.2 脚本

| 文件 | 职责 | 注意 |
|---|---|---|
| `demo/app.js` | 通用渲染库，~3800 行。负责帖子流、商品列表、详情页、发帖页、评论渲染 | 改它影响多个页面，动之前先确认哪些页面在用 |
| `demo/api.js` | 后端接入。帖子流插入、评论拉取/发送、点赞 | 有 localStorage 降级 |
| `demo/products.js` | 31 个商品：4 图 / 3 卖点 / 2 段介绍 / 参数 / 须知 / 相关推荐 | 纯数据，改文案只动这里 |
| `demo/fonts.css` | 中文字体声明 + 全局字体栈 | 被 21 个页面 `<link>` 引入 |
| `demo/fullscreen.js` | 详情页交原生全屏 WebView | **`ENABLED = false`，当前关闭** |
| `demo/hero-swipe.js` | Hero 手势轮播（社区/活动页用） | 推荐/精选走 `app.js` 那套 |
| `demo/base.css` | 少量跨页覆盖样式 | 13 个页面引入 |

### 3.3 资源

| 目录 | 内容 |
|---|---|
| `assets/v2/` | 主素材 12MB：商品图、帖子实拍（`post/`）、Hero 图（`hero/`）、路线地图 SVG（`routes/`）、头像（`p01–p08.png`） |
| `assets/video/` | Hero 视频 12MB，10 条 `hero-r1~r10.mp4`（720p / 6 秒 / 1.5–2.5MB） |
| `assets/fonts/` | 思源黑体子集 4 个字重（各 ~150KB）+ 等线 Bold（英文数字，11KB） |

---

## 4. 后端接口

Base：`https://appin.site/demo-api/`

| 方法 | 路径 | 参数 | 返回 |
|---|---|---|---|
| GET | `/posts` | `device`（可选，用于标记"我的"和"已赞"） | `{ok, posts:[{id,author,avatar,topic,text,images[],createdAt,likes,liked,comments,mine}]}` |
| POST | `/posts` | `{author, avatar, topic, text, images[], device}` | `{ok, id}` |
| GET | `/posts/:id/comments` | `device` | `{ok, comments:[{id,author,avatar,text,createdAt,likes,liked,mine}]}` |
| POST | `/posts/:id/comments` | `{author, avatar, text, device}` | `{ok, id}` |
| POST | `/like` | `{type:'post'\|'comment', id, device}` | `{ok, liked, count}` |
| GET | `/health` | — | `{ok, posts, comments, ts}` |

**身份机制**：不登录。前端 localStorage 生成 `pxid_device`（随机串），昵称 `pxid_nick` 默认「车友+尾号」，头像 `pxid_avatar` 从 8 张里随机。

**表结构**：
```sql
posts(id, author, avatar, topic, text, images, device, created_at, base_likes)
comments(id, post_id, author, avatar, text, device, created_at)
likes(target_type, target_id, device, created_at)  -- 主键三元组，天然去重
```

---

## 5. 已完成清单（按模块）

### 5.1 视觉与版式
- 全部按保时捷 App 版式 1:1 复刻，缩放基准 **S = 420/864**（设计稿 420 宽）
- 顶栏统一 56px，内容区留白 23.3px
- **Hero 高度 520px**（推荐/社区/活动/精选四页一致），搜索框 y=9、标题 y=332、按钮 y=421、轮播点 y=491
- 轮播点：未激活 6×6 圆点，激活 23.3×6 胶囊，四页居中

### 5.2 视频 Hero
- 推荐 3 条 / 社区 3 条 / 活动 2 条 / 精选 2 条，共 10 条，**互不重复**
- 非首帧 `preload="metadata"`，切到才加载
- 支持左右滑 + 点圆点切换，切换时自动播放/暂停

### 5.3 商品
- **31 个商品全部数据化**，每个 4 图 / 3 卖点 / 2 段介绍 / 5–8 行参数 / 3 个相关推荐
- 详情页 4 个 Tab（商品/详情/须知/更多）**滚动联动**：滚动自动高亮、点 Tab 跳区块
- 底部交互：数量弹层、加购、收藏、toast 反馈

### 5.4 社群路线（对标保时捷「社群风景驾驶」）
- 推荐流内插「社群精选路线」横滑模块（4 张卡）
- 路线列表页 7 条 + 4 张精选大卡
- 路线详情页：Hero → 订阅条 → 必驾推荐地图卡 → 臻选路线 → 话题条 → 更多路线
- 路线地图是程序生成的 SVG（深色底 + 金色轨迹 + 地名标注），三种规格：`map-x.svg`（760×380 带字）/ `map-x-v.svg`（520×600 竖版）/ `map-x-min.svg`（无字）

### 5.5 社交（后端）
- 发帖、评论、点赞全部走服务端，**办公室多人互通**
- 帖子详情页：评论列表、发送、点赞（含取消）
- 推荐流 / 社区页顶部插入服务端帖子（`#remotePosts`）
- 点赞跨用户同步

### 5.6 字体
- 中文：思源黑体（Noto Sans SC）子集，命名 `PXID Sans`，四字重共 610KB
- 英文数字：保留等线 Bold（价格、金额类）
- 全站 21 页统一

### 5.7 内容量
| 页面 | 数量 |
|---|---|
| 商品 | 31 |
| 活动 | 10（含"进行中"状态） |
| 社区帖子 | 10 |
| 推荐帖子 | 10 + 服务端 N 条 |
| 话题 | 8 |
| 路线 | 11（7 条列表 + 4 张精选） |

---

## 6. 已知问题 / 待办

### P0（演示前建议处理）

**① 商品详情「须知」Tab 还是通用文案**
`products.js` 里每个商品有 `notices` 字段（我写了 3 条商品专属须知），但**没有渲染**——`shop-detail.html` 的 `#pane-notice` 仍是全站通用的 5 段条款（购买须知/发货须知/验货须知/包装须知/退换货须知）。
→ 建议：在 `pane-notice` 顶部插一段"本商品特别说明"，渲染 `notices` 数组。

**② 商品图片是复用的，不是每个商品的真实图**
31 个商品共用约 30 张素材图，有些品类不精准（比如"骑行手套"的图可能和"护膝"接近）。
→ 有真实产品图就替换 `products.js` 里对应商品的 `images` 数组。

**③ 视频素材本地缺失**
`assets/video/` 线上有 10 条 mp4，**本地仓库没有**（本地预览会 404）。要用本地预览就得先从服务器拉：
```bash
scp -r root@101.133.136.140:/www/wwwroot/appin.site/nav/pxid-h5-demo/assets/video ./_demo_live/assets/
```

### P1（演示后补）

**④ 全屏通道未启用（等 Flutter）**
`demo/fullscreen.js` 里 `var ENABLED = false;`。
机制：H5 点详情页时调 `ToFlutter_H5OpenFullscreen.postMessage('/feed/12')`，Flutter 另开**不带底部 tab 的全屏 WebView**。
为什么关着：打开后 Flutter 拼的地址是老站（`appin.site/nav/pxid-h5/#/feed/12`），demo 站打不开 → **整站点了没反应**，12-03 上午踩过这个事故。
nginx 侧已备好 4 条 rewrite：`/feed/:id` `/activity/:id` `/product/:id` `/activity-center`。
**等 Flutter 侧确认能用 demo 的路径打开，再改 `ENABLED = true`。**

**⑤ 日历只支持 12 月**
「上个月 / 下个月」按钮没绑事件，只渲染 2026 年 12 月。1 月的两场活动放在下方"即将开始"列表里。

**⑥ 字体子集 1206 字**
页面现有文案全覆盖，但**新增生僻字会回退系统字体**。
→ 补字方法：从全站 html/js/css 扫字符 + 常用字补充，用 `pyftsubset` 重新生成，四字重各 ~150KB。

**⑦ 话题页 / 搜索页内容偏少**
话题 8 个、搜索页无热门词推荐。

### P2（清理）

- `probe.html` 是环境探针（调试用），上线前可删
- 老素材未清理：`a01–a12.jpg`、`b01–b08.jpg`、`av-*.jpg`、`头像-示例.png` 等已无引用
- `assets/v2/post/` 26 张实拍图，部分帖子只用了几张

---

## 7. 需要外部配合（Flutter 团队）

给 Flutter 的对接要求（已发过，这里备份）：

1. **二级页另开无 tab 的 WebView**
   收到 `postMessage('/feed/12')` 后，新 WebView 地址用「当前 WebView 的 origin + route」拼，不要写死域名。
   服务端两种形式都支持：`https://appin.site/nav/pxid-h5-demo/feed/12`（路径式）或 `#/feed/12`（hash 式）。

2. **弹层要能盖住底部 tab**
   H5 弹层盖不住原生 tab（tab 画在 WebView 上层）。需要桥方法：
   ```js
   window.PXIDBridge.setTabBarVisible(false)  // 弹层打开
   window.PXIDBridge.setTabBarVisible(true)   // 弹层关闭
   ```

3. **键盘弹起时 tab 自动收起**

**验收标准**：App 内点开帖子详情，底部**只有**「说点什么 + 评论 + 点赞 + 收藏」，没有 5 个全局 tab。

---

## 8. 部署流程

### 8.1 改前端

```bash
# 本地目录
cd D:/WorkBuddy/2026-09-03-13-55-54/_demo_live

# 1. 备份（服务器上）
ssh root@101.133.136.140 "cd /www/wwwroot/appin.site/nav/pxid-h5-demo && mkdir -p .bak-r9 && cp 要改的文件 .bak-r9/"

# 2. 上传（点名文件，不要整包覆盖）
scp 要改的文件 root@101.133.136.140:/tmp/
ssh root@101.133.136.140 "cd /www/wwwroot/appin.site/nav/pxid-h5-demo && cp /tmp/xxx.html . && chown www:www xxx.html"
```

🔴 **铁律**：
- **绝不整包覆盖**（服务器上有本地没有的文件，比如 `assets/video/`）
- **上传后必须 `chown www:www`**，否则 403
- 改了 JS/CSS 记得**升版本号**（`app.js?v=N`），否则浏览器读缓存

### 8.2 改后端

```bash
scp server.js root@101.133.136.140:/root/pxid-demo-api/
ssh root@101.133.136.140 "cd /root/pxid-demo-api && pm2 restart pxid-demo-api"
```

### 8.3 演示前重置数据

```bash
ssh root@101.133.136.140 "cd /root/pxid-demo-api && node -e \"
const db=require('better-sqlite3')('./demo.db');
db.exec('DELETE FROM posts; DELETE FROM comments; DELETE FROM likes;');
console.log('cleared');
\""
```

---

## 9. 踩过的坑（务必避免重复）

| 坑 | 现象 | 正确做法 |
|---|---|---|
| **本机加密壳** | 新生成的文件（ffmpeg 视频 / npm pack 的 tgz / pyftsubset 字体）被包了一层，文件头可能正常但内容坏 | **一律 `cp 原文件 副本`，只用副本**。视频表现为浏览器 `DEMUXER_ERROR_COULD_NOT_OPEN`、ffprobe 报 `moov atom not found` |
| **app.js 覆盖自定义渲染** | 详情页数据被改回去 / 点赞数字弹回 0 | app.js 也是 defer 且渲染时机不定。数据替换要延迟 350ms + 1100ms 各执行一次；按钮交互用 `cloneNode` 换节点，摘掉它的 listener |
| **`match()[1]` 取不到** | `location.search.match(/[?&]remote=1/)[1]` 恒为 undefined | 没有捕获组时用 `.test()` |
| **`fullPage` 截图** | 固定底栏出现在页面中部，误判成遮挡内容 | 用分屏滚动截图验收 |
| **360 屏宽度溢出** | 按 420 设计稿写死 `width:373.4px`，真机右侧被裁 | 一律 `left/right: var(--page-pad)` 流式 |
| **底部固定元素被 tab 压** | 悬浮按钮/操作条只剩一半 | 原生 tab 高 **59px**，固定元素 `bottom` 要加 59 |
| **pyftsubset 输出** | 字体文件也要 cp 再传 | 同上 |
| **服务器 python3.6** | `subprocess.run(capture_output=True)` 报错 | 用 `stdout=PIPE, stderr=PIPE` |
| **ECS 没有 npx** | 构建命令失败 | 用 `node node_modules/.bin/xxx` |

---

## 10. 自测清单（改完跑一遍）

### 10.1 功能

```bash
# 接口通不通
curl https://appin.site/demo-api/health

# 双人互通（开两个浏览器隐私窗口）
# A 发帖 → B 刷新社区页能看到
# B 评论 → A 刷新详情页能看到
# A 点赞 → B 看到数字 +1
```

### 10.2 布局

必测三个宽度：**360（真机）/ 390 / 420**

| 检查项 | 期望 |
|---|---|
| 横向溢出 | `document.documentElement.scrollWidth - innerWidth === 0` |
| 图片裂图 | `[...document.images].filter(i => i.complete && i.naturalWidth === 0)` 应为空 |
| 文字截断 | 列表项名称不被省略号截 |
| 固定底栏 | 不遮挡最后一行内容（原生 tab 59px） |

### 10.3 页面清单（逐个过）

推荐 → 帖子详情 → 返回 → 社区 → 发帖 → 活动 → 活动详情 → 日历 → 点日期 → 精选 → 商品列表 → 商品详情（滑 4 图、点 4 个 Tab）→ 路线列表 → 路线详情 → 话题 → 搜索

---

## 11. 给 Codex 的优先级建议

1. **先跑一遍第 10 节的清单**，把现有问题列出来（可能有我没发现的）
2. **补 P0 的两项**：商品须知渲染、商品图精准度
3. **本地预览环境**：先拉视频素材，否则本地跑起来 Hero 是黑的
4. **不要动**：`demo/app.js` 的通用渲染逻辑（牵一发动全身）、`fullscreen.js` 的 `ENABLED`（等 Flutter）
5. **改完必须线上验证**：本地通了不等于线上通（视频加密壳、字体缓存、nginx 缓存都坑过）

---

## 附：关键数值速查

| 项 | 值 |
|---|---|
| 设计稿宽度 | 420px |
| 缩放基准 | 420/864 = 0.4861 |
| 页面留白 | 23.3px |
| 顶栏高度 | 56px |
| Hero 高度 | 520px |
| 原生底部 tab | 59px |
| 内容最大宽度 | `min(420px, 100%)` |
| 商品卡 | 图 179.9 见方、列距 13.6、行距 19 |
| 轮播间隔 | 4.5 秒 |
| 字体 | PXID Sans（思源黑体子集）+ 等线 Bold（英文数字） |

---

## 12. 代码仓库

| 远端 | 地址 | 说明 |
|---|---|---|
| GitHub | `git@github.com:imlikun/pxid-h5-demo.git` | 当前**公开**仓库，如需私有在 Settings → Danger Zone 改 |
| GitLab（公司） | `git@47.100.82.63:likun/pxid-h5-demo.git` | 自建 GitLab，网页 `http://47.100.82.63:8099/likun/pxid-h5-demo` |

```bash
# 本地仓库位置
cd D:/WorkBuddy/2026-09-03-13-55-54/_demo_live

# 推送（两个远端都要推）
git push origin main   # GitHub
git push gitlab main   # 公司 GitLab
```

**注意**：
- GitLab 开了 push-to-create，项目不存在时 `git push` 会自动创建
- 仓库里已包含 `server/server.js`（后端源码）和 `HANDOVER.md`（本文件副本）
- **线上目录不是 git 仓库**，从线上改了文件要手动同步回本地仓库再提交
- 推送前确认没有把密钥、`.bak` 备份、临时文件提交进去（`.gitignore` 已挡）

### 提交历史

| commit | 内容 |
|---|---|
| `9fc9edf` | 首次提交：21 个页面 + 全部素材 + 后端源码 |
| `7c2b8eb` | 补 README、交接文档、server 目录 |

---
