/* 品向智行演示社区，同域 /demo-api 转发到独立的演示服务。 */
(() => {
  'use strict';

  const avatars = [
    './assets/v2/p01.png', './assets/v2/p02.png', './assets/v2/p03.png', './assets/v2/p04.png',
    './assets/v2/p05.png', './assets/v2/p06.png', './assets/v2/p07.png', './assets/v2/p08.png',
  ];
  function identity(key, create) {
    try {
      const saved = localStorage.getItem(key);
      if (saved) return saved;
    } catch {}
    const value = create();
    try { localStorage.setItem(key, value); } catch {}
    return value;
  }

  const device = identity('pxid_device', () => 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4));
  const nick = identity('pxid_nick', () => '车友' + device.slice(-4).toUpperCase());
  const avatar = identity('pxid_avatar', () => avatars[Math.floor(Math.random() * avatars.length)]);

  async function request(path, data, signal) {
    const url = new URL('/demo-api/' + path, location.origin);
    url.searchParams.set('device', device);
    const response = await fetch(url, data === undefined ? { cache:'no-store', signal } : {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify(data),
      cache:'no-store',
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.ok) {
      throw Object.assign(new Error(result?.error || '请求失败'), { status:response.status });
    }
    return result;
  }

  function timeText(timestamp) {
    const date = new Date(timestamp);
    const clock = date.getHours().toString().padStart(2, '0') + ':' + date.getMinutes().toString().padStart(2, '0');
    return date.toDateString() === new Date().toDateString()
      ? '今天 ' + clock : (date.getMonth() + 1) + '-' + date.getDate() + ' ' + clock;
  }

  const postPath = id => 'posts/' + encodeURIComponent(id);
  async function readWithTimeout(path) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      return await request(path, undefined, controller.signal);
    } finally {
      clearTimeout(timer);
    }
  }

  const api = {
    timeText,
    avatar:() => avatar,
    nick:() => nick,
    posts:({ limit, before, topic } = {}) => {
      const query = new URLSearchParams();
      if (limit) query.set('limit', limit);
      if (before) query.set('before', before);
      if (topic) query.set('topic', topic);
      return readWithTimeout('posts?' + query.toString());
    },
    post:id => readWithTimeout(postPath(id)),
    addPost:async post => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15_000);
      try { return await request('posts', { ...post, author:nick, avatar, device }, controller.signal); }
      finally { clearTimeout(timer); }
    },
    comments:id => request(postPath(id) + '/comments'),
    addComment:(id, text, parent) => request(postPath(id) + '/comments', { author:nick, avatar, device, text, parent }),
    like:(type, id) => request('like', { type, id, device }),
  };
  window.PXID_API = api;

  function escapeHtml(value) {
    const entities = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' };
    return String(value ?? '').replace(/[&<>"]/g, char => entities[char]);
  }

  function postCard(post, topicPage) {
    const esc = escapeHtml;
    const images = (post.images || []).slice(0, 9);
    const tiles = images.map(src => '<div class="pc__tile"><img src="' + esc(src) + '" alt="" loading="lazy" decoding="async" fetchpriority="low"></div>').join('');
    const pictures = topicPage
      ? (images.length ? '<div class="pc__single"><img src="' + esc(images[0]) + '" alt="" loading="lazy" decoding="async"></div>' : '')
      : (tiles ? '<div class="pc__grid pc__grid--' + images.length + '">' + tiles + '</div>' : '');
    const actions = [
      ['share', '分享', '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>', '分享'],
      ['view', '浏览量', '<path d="M1 9s4-7 11-7 11 7 11 7-4 7-11 7S1 9 1 9z"/><circle cx="12" cy="9" r="3"/>', '1'],
      ['comments', '评论', '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9.4 9.4 0 0 1-3.4-.6L3 21l1.7-4.6A8.4 8.4 0 0 1 3 11.5 8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/>', post.comments || 0],
      ['like', '点赞', '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 6.1l-1.5-1.5a5.5 5.5 0 1 0-7.8 7.8L12 21l9.3-8.6a5.5 5.5 0 0 0-.5-7.8z"/>', post.likes || 0],
    ];
    const buttons = actions.map(([action, label, icon, value]) => {
      const liked = action === 'like' && post.liked;
      const cls = 'pc__act' + (liked ? ' demo-active' : '') + (action === 'view' ? ' pc__act--eye' : '');
      const pressed = action === 'like' ? ' aria-pressed="' + Boolean(liked) + '"' : '';
      const box = action === 'view' ? '0 0 24 18' : '0 0 24 24';
      return '<button class="' + cls + '" aria-label="' + label + '" data-post-action="' + action + '"' + pressed + '>'
        + '<svg aria-hidden="true" viewBox="' + box + '">' + icon + '</svg><span>' + value + '</span></button>';
    }).join('');
    return '<article class="pc" data-post="' + esc(post.id) + '" data-remote="1" style="cursor:pointer">'
      + '<div class="pc__head"><img class="pc__avatar" src="' + esc(post.avatar || avatars[0]) + '" alt="" loading="lazy" decoding="async">'
      + '<span class="pc__name">' + esc(post.author) + (post.mine ? '（我）' : '') + '</span></div>'
      + (topicPage ? '' : '<div class="pc__topic">#' + esc(post.topic || '骑行日常') + '</div>')
      + '<p class="pc__text">' + esc(post.text) + '</p>'
      + pictures
      + '<div class="pc__actions">' + buttons + '</div></article>';
  }

  function wireRemoteCards(feed) {
    const { go, share, toast, url } = window.PX;
    feed.addEventListener('click', async event => {
      const card = event.target.closest('article[data-remote]');
      if (!card) return;

      const button = event.target.closest('[data-post-action]');
      const id = card.dataset.post;
      const action = button?.dataset.postAction;
      if (action === 'like') {
        if (button.disabled) return;
        button.disabled = true;
        try {
          const state = await api.like('post', id);
          button.classList.toggle('demo-active', state.liked);
          button.setAttribute('aria-pressed', String(state.liked));
          button.querySelector('span').textContent = state.count;
        } catch { toast('点赞失败，请重试'); }
        finally { button.disabled = false; }
        return;
      }

      const link = url('post-detail.html', { id, remote:'1' }, action === 'comments' ? 'comments' : '');
      if (action === 'share') share(link, card.querySelector('.pc__text').textContent.slice(0, 30));
      else go(link);
    });
  }

  function mountFeed() {
    const feed = document.querySelector('.feed');
    if (!feed) return;
    if (feed.dataset.feed === 'recommended') {
      const slots = feed.querySelectorAll('[data-recommended-post]');
      if (!slots.length) return;
      wireRemoteCards(feed);
      slots.forEach(async slot => {
        try {
          const {post} = await api.post(slot.dataset.recommendedPost);
          slot.outerHTML = postCard(post, false);
        } catch {
          slot.remove();
        }
      });
      return;
    }

    wireRemoteCards(feed);
    const topic = feed.dataset.topicName;
    const box = document.createElement('div');
    box.id = 'remotePosts';
    box.hidden = true;
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'demo-button feed__more';
    more.hidden = true;
    box.append(more);
    feed.prepend(box);
    const shown = new Set();
    let before;

    async function loadPage() {
      more.disabled = true;
      more.textContent = '正在加载…';
      try {
        const result = await api.posts({limit:24, before, topic});
        const additions = [];
        for (const post of result.posts) {
          if (shown.has(post.id) || (topic && post.topic !== topic)) continue;
          shown.add(post.id);
          additions.push(postCard(post, Boolean(topic)));
        }
        more.insertAdjacentHTML('beforebegin', additions.join(''));
        before = result.nextCursor;
        more.hidden = !before;
        more.textContent = '查看更多动态';
        if (topic) document.querySelector('.thead__count').textContent = '动态 ' + (Number(feed.dataset.topicCount) + shown.size);
      } catch {
        more.hidden = false;
        more.textContent = '重试加载动态';
      } finally {
        box.hidden = !shown.size && more.hidden;
        more.disabled = false;
      }
    }

    more.addEventListener('click', loadPage);
    loadPage();
  }

  if (document.readyState === 'loading' || document.readyState === 'interactive') {
    document.addEventListener('DOMContentLoaded', mountFeed, { once:true });
  } else {
    mountFeed();
  }
})();
