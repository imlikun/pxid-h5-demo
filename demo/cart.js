(() => {
  'use strict';

  const keys = ['pxid-h5-demo.v1.cart', 'pxid_cart'];
  let migration;

  function legacyContents() {
    const contents = Object.create(null);
    for (const key of keys) {
      try {
        const value = JSON.parse(localStorage.getItem(key));
        if (!value || Array.isArray(value) || typeof value !== 'object') continue;
        for (const [id, quantity] of Object.entries(value)) {
          if (/^[a-z0-9][a-z0-9_-]*$/i.test(id) && Number.isSafeInteger(quantity) && quantity > 0) {
            contents[id] = Math.min(20, (contents[id] || 0) + quantity);
          }
        }
      } catch {}
    }
    return contents;
  }

  function cart(change) {
    return window.PXIDCommerce.cart(change);
  }

  function migrate() {
    const contents = legacyContents();
    if (!Object.keys(contents).length) return Promise.resolve(null);
    if (!migration) {
      migration = cart({ action:'import', contents }).then(result => {
        try { keys.forEach(key => localStorage.removeItem(key)); } catch {}
        return result;
      }).finally(() => { migration = null; });
    }
    return migration;
  }

  window.PXIDCart = {
    async read() { return await migrate() || cart(); },
    async add(productId, quantity, key) {
      await migrate();
      return cart({ action:'add', productId, quantity, key });
    },
    async set(productId, quantity) {
      await migrate();
      return cart({ action:'set', productId, quantity });
    },
  };
})();
