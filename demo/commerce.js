(() => {
  'use strict';

  let session;

  async function request(resource, body, timeout = 12_000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const options = { cache:'no-store', credentials:'same-origin', signal:controller.signal };
      if (body) Object.assign(options, {
        method:'POST', headers:{ 'Content-Type':'application/json' }, body:JSON.stringify(body),
      });
      const response = await fetch('/demo-api/' + resource, options);
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) {
        if (response.status === 401) session = null;
        throw new Error(result?.error || '服务暂时无法访问，请重试');
      }
      return result;
    } finally { clearTimeout(timer); }
  }

  function ensureSession() {
    if (!session) {
      const open = () => request('orders/session');
      session = (navigator.locks ? navigator.locks.request('pxid-h5-order-session', open) : open()).catch(error => {
        session = null;
        throw error;
      });
    }
    return session;
  }

  function checkoutKey() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  window.PXIDCommerce = {
    checkoutKey,
    async checkout(key, items, details = {}) {
      await ensureSession();
      return (await request('orders', { checkoutKey:key, items, ...details })).order;
    },
    async orders() {
      await ensureSession();
      return (await request('orders')).orders;
    },
    async cancelOrder(id) {
      await ensureSession();
      return (await request('orders/' + encodeURIComponent(id) + '/cancel', {})).order;
    },
    async address(change) {
      await ensureSession();
      return (await request('orders/address', change)).address;
    },
    async cart(change) {
      await ensureSession();
      return (await request('orders/cart', change)).cart;
    },
  };

  window.PXIDAccount = {
    async read(timeout) { return (await request('account',undefined,timeout)).account; },
    async submit(action, fields = {}) {
      await ensureSession();
      return (await request('account', { ...fields, action })).account;
    },
  };

  window.PXIDConfigurations = {
    saveKey:checkoutKey,
    async get(id) {
      await ensureSession();
      return (await request('configurations/' + encodeURIComponent(id))).plan;
    },
    async save(key, fields) {
      await ensureSession();
      return (await request('configurations', { ...fields, saveKey:key })).plan;
    },
    async list(model) {
      await ensureSession();
      const query = model ? '?model=' + encodeURIComponent(model) : '';
      return (await request('configurations' + query)).plans;
    },
  };

  window.PXIDMember = {
    requestKey:checkoutKey,
    async read() {
      await ensureSession();
      return (await request('member')).member;
    },
    async checkins() {
      await ensureSession();
      return (await request('member/checkins')).checkins;
    },
    async submit(kind, fields, key = checkoutKey()) {
      await ensureSession();
      return request('member', { ...fields, kind, key });
    },
    async favorites() {
      await ensureSession();
      return (await request('member/favorites')).favorites;
    },
    async favorite(kind, target, saved, title) {
      await ensureSession();
      return (await request('member/favorites', { kind, target, saved, title })).saved;
    },
  };
})();
