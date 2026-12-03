/* 品向智行 demo 社区后端接入（2026-12-03）
   目标：办公室几个人打开同一个链接，发帖/评论/点赞互相能看见。
   后端：https://appin.site/demo-api/（Node + SQLite，pm2 pxid-demo-api）
   身份：浏览器生成 device，不登录；昵称可改，默认「车友+尾号」。
   降级：接口不可用时退回本地存储，不影响演示。 */
(function () {
  'use strict';

  var BASE = '/demo-api';
  var AVATARS = ['./assets/v2/p01.png', './assets/v2/p02.png', './assets/v2/p03.png',
    './assets/v2/p04.png', './assets/v2/p05.png', './assets/v2/p06.png',
    './assets/v2/p07.png', './assets/v2/p08.png'];

  function ls(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var device = ls('pxid_device', '');
  if (!device) {
    device = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
    lsSet('pxid_device', device);
  }
  var nick = ls('pxid_nick', '');
  if (!nick) { nick = '车友' + device.slice(-4).toUpperCase(); lsSet('pxid_nick', nick); }
  var avatar = ls('pxid_avatar', '');
  if (!avatar) { avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)]; lsSet('pxid_avatar', avatar); }

  function api(path, opts) {
    opts = opts || {};
    var url = BASE + path + (path.indexOf('?') > -1 ? '&' : '?') + 'device=' + encodeURIComponent(device);
    return fetch(url, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    }).then(function (r) { return r.json(); });
  }

  function toast(msg) {
    var t = document.getElementById('__toast');
    if (!t) {
      t = document.createElement('div');
      t.id = '__toast';
      document.body.appendChild(t);
      var st = document.createElement('style');
      st.textContent = '#__toast{position:fixed;left:50%;bottom:calc(120px + 59px + env(safe-area-inset-bottom,0px));'
        + 'transform:translate(-50%,8px);z-index:300;padding:10px 18px;border-radius:8px;'
        + 'background:rgba(20,20,20,.9);color:#fff;font-size:13.5px;line-height:19px;'
        + 'opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;max-width:80%;text-align:center}'
        + '#__toast.on{opacity:1;transform:translate(-50%,0)}';
      document.head.appendChild(st);
    }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._h);
    t._h = setTimeout(function () { t.classList.remove('on'); }, 1900);
  }

  function timeText(ts) {
    var d = new Date(ts), n = new Date();
    var p = function (x) { return x < 10 ? '0' + x : x; };
    if (d.toDateString() === n.toDateString()) return '今天 ' + p(d.getHours()) + ':' + p(d.getMinutes());
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  var API = {
    device: device,
    nick: function () { return ls('pxid_nick', nick); },
    setNick: function (v) { lsSet('pxid_nick', v); toast('昵称已改为 ' + v); },
    avatar: function () { return ls('pxid_avatar', avatar); },
    posts: function () { return api('/posts'); },
    addPost: function (p) {
      return api('/posts', {
        method: 'POST',
        body: {
          author: API.nick(), avatar: API.avatar(), device: device,
          topic: p.topic || '骑行日常', text: p.text, images: p.images || [],
        },
      });
    },
    comments: function (postId) { return api('/posts/' + encodeURIComponent(postId) + '/comments'); },
    addComment: function (postId, text) {
      return api('/posts/' + encodeURIComponent(postId) + '/comments', {
        method: 'POST',
        body: { author: API.nick(), avatar: API.avatar(), device: device, text: text },
      });
    },
    like: function (type, id) {
      return api('/like', { method: 'POST', body: { type: type, id: id, device: device } });
    },
    toast: toast,
    timeText: timeText,
  };
  window.PXID_API = API;

  /* ---------------- 帖子卡（服务端数据） ---------------- */
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function postCard(p) {
    var imgs = (p.images || []).slice(0, 9);
    var n = imgs.length;
    var tiles = imgs.map(function (src) {
      return '<div class="pc__tile"><img src="' + esc(src) + '" alt=""></div>';
    }).join('');
    var gridCls = n ? 'pc__grid pc__grid--' + Math.min(9, n) : '';
    return '<article class="pc" data-post="' + esc(p.id) + '" data-remote="1" style="cursor:pointer">'
      + '<div class="pc__head"><img class="pc__avatar" src="' + esc(p.avatar || AVATARS[0]) + '" alt="">'
      + '<span class="pc__name">' + esc(p.author) + (p.mine ? '（我）' : '') + '</span>'
      + '<img class="pc__badge" alt="" hidden></div>'
      + '<div class="pc__topic">#' + esc(p.topic) + '</div>'
      + '<p class="pc__text">' + esc(p.text) + '</p>'
      + (tiles ? '<div class="' + gridCls + '">' + tiles + '</div>' : '')
      + '<div class="pc__actions">'
      + '<button class="pc__act"><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg><span>分享</span></button>'
      + '<button class="pc__act pc__act--eye"><svg viewBox="0 0 24 18"><path d="M1 9s4-7 11-7 11 7 11 7-4 7-11 7S1 9 1 9z"/><circle cx="12" cy="9" r="3"/></svg><span>1</span></button>'
      + '<button class="pc__act"><svg viewBox="0 0 24 24"><path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.4 9.4 0 0 1-3.4-.6L3 21l1.7-4.6A8.4 8.4 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/></svg><span>' + (p.comments || 0) + '</span></button>'
      + '<button class="pc__act' + (p.liked ? ' is-on' : '') + '" data-like="' + esc(p.id) + '">'
      + '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8z"/></svg>'
      + '<span>' + (p.likes || 0) + '</span></button>'
      + '</div></article>';
  }

  var likeCSS = document.createElement('style');
  likeCSS.textContent = '.pc__act.is-on svg{stroke:#D8352A;fill:#D8352A}.pc__act.is-on span{color:#D8352A}';
  document.head.appendChild(likeCSS);

  /* ---------------- 帖子流 ---------------- */
  function mountFeed() {
    var feed = document.querySelector('.feed');
    if (!feed) return;
    API.posts().then(function (res) {
      if (!res || !res.ok || !res.posts.length) return;
      var html = res.posts.map(postCard).join('');
      var box = document.createElement('div');
      box.id = 'remotePosts';
      box.innerHTML = html;
      feed.insertBefore(box, feed.firstChild);

      // 点赞
      box.querySelectorAll('[data-like]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.preventDefault(); e.stopPropagation();
          var id = btn.getAttribute('data-like');
          API.like('post', id).then(function (r) {
            if (!r || !r.ok) return;
            btn.classList.toggle('is-on', r.liked);
            btn.querySelector('span').textContent = r.count;
          });
        });
      });
      // 点卡片进详情
      box.querySelectorAll('.pc').forEach(function (card) {
        card.addEventListener('click', function (e) {
          if (e.target.closest('button')) return;
          location.href = './post-detail.html?id=' + card.getAttribute('data-post') + '&remote=1';
        });
      });
    }).catch(function () {});
  }

  /* ---------------- 帖子详情：评论 + 点赞 ---------------- */
  function mountDetail() {
    var list = document.querySelector('.demo-comment-list') || document.querySelector('.comments');
    if (!list) return;
    var postId = (location.search.match(/[?&]id=([^&]+)/) || [])[1] || 'fire-road';
    var remote = /[?&]remote=1/.test(location.search);

    function renderComments(comments) {
      var old = document.getElementById('remoteComments');
      if (old) old.remove();
      if (!comments.length) return;
      var wrap = document.createElement('div');
      wrap.id = 'remoteComments';
      wrap.innerHTML = comments.map(function (c) {
        return '<li class="demo-comment"><div class="demo-comment__avatar" style="overflow:hidden">'
          + '<img src="' + esc(c.avatar || AVATARS[0]) + '" alt="" style="width:100%;height:100%;object-fit:cover">'
          + '</div><div><p class="demo-comment__name">' + esc(c.author) + (c.mine ? '（我）' : '') + '</p>'
          + '<p class="demo-comment__text">' + esc(c.text) + '</p>'
          + '<div class="demo-comment__meta"><span>' + timeText(c.createdAt) + '</span>'
          + '<button class="cmt-like' + (c.liked ? ' is-on' : '') + '" data-cid="' + esc(c.id) + '">赞 ' + (c.likes || 0) + '</button>'
          + '</div></div></li>';
      }).join('');
      list.appendChild(wrap);
      wrap.querySelectorAll('.cmt-like').forEach(function (b) {
        b.style.cssText = 'background:none;border:0;padding:0;font:inherit;color:#9AA0A8;cursor:pointer';
        b.addEventListener('click', function () {
          API.like('comment', b.getAttribute('data-cid')).then(function (r) {
            if (!r || !r.ok) return;
            b.classList.toggle('is-on', r.liked);
            b.textContent = '赞 ' + r.count;
            b.style.color = r.liked ? '#D8352A' : '#9AA0A8';
          });
        });
      });
      // 更新「全部评论（N）」
      var t = document.querySelector('.comments__title, #comments h2');
      if (t) {
        var base = document.querySelectorAll('.demo-comment').length;
        t.textContent = t.textContent.replace(/（\d+）|\(\d+\)/, '（' + base + '）');
      }
    }

    // 用户发的帖子：用接口数据覆盖页面里回退出来的示例内容
    // app.js 也是 defer 且渲染时机不定，这里延后并二次校正，避免被它盖回去
    if (remote) {
      var applyRemote = function () { API.posts().then(function (res) {
        if (!res || !res.ok) return;
        var p = null;
        for (var i = 0; i < res.posts.length; i++) { if (res.posts[i].id === postId) { p = res.posts[i]; break; } }
        if (!p) return;
        document.title = '品向智行 · ' + p.text.slice(0, 18);
        var ava = document.querySelector('.author__avatar');
        if (ava) ava.src = p.avatar || AVATARS[0];
        var name = document.querySelector('.author__name');
        if (name) name.textContent = p.author + (p.mine ? '（我）' : '');
        var time = document.querySelector('.author__time');
        if (time) time.textContent = timeText(p.createdAt);
        var body = document.querySelector('.body-text');
        if (body) { body.style.whiteSpace = 'pre-line'; body.textContent = p.text; }
        var gal = document.querySelector('.gallery');
        if (gal) {
          if (p.images && p.images.length) {
            gal.innerHTML = p.images.map(function (src) {
              return '<img src="' + esc(src) + '" alt="">';
            }).join('');
          } else {
            gal.remove();
          }
        }
        var tag = document.querySelector('.demo-article-tag');
        if (tag) tag.textContent = '#' + p.topic;

        // 这条帖子不是示例数据：清掉 app.js 按 fire-road 渲染出来的评论
        document.querySelectorAll('.demo-comment').forEach(function (n) {
          if (!n.closest('#remoteComments')) n.remove();
        });
        var emptyEl = document.querySelector('.demo-empty');
        if (emptyEl) emptyEl.hidden = true;

        // 点赞数字改成这条帖子的真实计数
        var lb = document.querySelector('.actions__icon[aria-label="点赞"]');
        if (lb) {
          var cnt = lb.querySelector('.demo-label-count') || lb.querySelector('span');
          if (cnt) cnt.textContent = p.likes || 0;
          lb.classList.toggle('demo-active', !!p.liked);
        }
      }).catch(function () {}); };
      setTimeout(applyRemote, 350);
      setTimeout(applyRemote, 1100);
    }

    function pull() {
      API.comments(postId).then(function (r) {
        if (r && r.ok) renderComments(r.comments);
      }).catch(function () {});
    }
    setTimeout(pull, 300);

    // 拦截发送：捕获阶段接管表单提交
    document.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form || !form.querySelector('.demo-field')) return;
      var field = form.querySelector('.demo-field');
      var text = (field.value || '').trim();
      if (!text) return;
      e.preventDefault();
      e.stopPropagation();
      API.addComment(postId, text).then(function (r) {
        if (r && r.ok) {
          field.value = '';
          toast('评论已发布');
          pull();
        } else {
          toast('发送失败，稍后再试');
        }
      }).catch(function () { toast('网络异常'); });
    }, true);

    // 点赞：把按钮换成新节点，彻底摘掉 app.js 的本地计数逻辑（否则它会把数字改回去）
    var likeOld = document.querySelector('.actions__icon[aria-label="点赞"]');
    if (likeOld) {
      var likeBtn = likeOld.cloneNode(true);
      likeOld.parentNode.replaceChild(likeBtn, likeOld);
      likeBtn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        API.like('post', postId).then(function (r) {
          if (!r || !r.ok) return;
          likeBtn.classList.toggle('demo-active', r.liked);
          var span = likeBtn.querySelector('.demo-label-count') || likeBtn.querySelector('span');
          if (span) span.textContent = r.count;
          toast(r.liked ? '已点赞' : '已取消');
        }).catch(function () {});
      });
    }
  }

  /* ---------------- 发帖 ---------------- */
  function mountCompose() {
    var btn = document.getElementById('publish');
    if (!btn) return;
    btn.onclick = function () {
      var t = document.getElementById('txt');
      var text = (t && t.value.trim()) || '';
      if (!text) return;
      var imgs = [].slice.call(document.querySelectorAll('.picked__item img'))
        .map(function (i) { return i.getAttribute('src'); });
      btn.disabled = true;
      API.addPost({ text: text, images: imgs }).then(function (r) {
        if (r && r.ok) {
          toast('发布成功');
          setTimeout(function () { location.href = './community.html'; }, 600);
        } else {
          btn.disabled = false;
          toast('发布失败，稍后再试');
        }
      }).catch(function () {
        btn.disabled = false;
        toast('网络异常，检查一下连接');
      });
    };
  }

  function boot() {
    mountFeed();
    mountDetail();
    mountCompose();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 60); });
  else setTimeout(boot, 60);
})();
