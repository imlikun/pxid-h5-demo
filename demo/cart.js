(() => {
  const key = 'pxid-h5-demo.v1.cart';
  const legacyKey = 'pxid_cart';
  let memory = {};
  let storageFailed = false;

  function parseCart(raw) {
    try {
      const value = JSON.parse(raw);
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  }

  function write(contents) {
    memory = { ...contents };
    try {
      localStorage.setItem(key, JSON.stringify(contents));
      localStorage.removeItem(legacyKey);
      storageFailed = false;
    } catch { storageFailed = true; }
  }

  function read() {
    if (storageFailed) return { ...memory };
    try {
      const contents = parseCart(localStorage.getItem(key));
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) {
        Object.entries(parseCart(legacy)).forEach(([id, count]) => {
          if (Number.isSafeInteger(count) && count > 0) contents[id] = (contents[id] || 0) + count;
        });
        write(contents);
      } else {
        memory = contents;
      }
    } catch {}
    return { ...memory };
  }

  window.PXIDCart = { read, write };
})();
