(() => {
  'use strict';

  const key = 'pxid-h5-theme';
  const root = document.documentElement;

  function read() {
    try { return localStorage.getItem(key) === 'dark' ? 'dark' : 'light'; }
    catch { return root.dataset.theme || 'light'; }
  }

  function apply(mode) {
    const changed = root.dataset.theme !== mode;
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
    let toolbar = document.querySelector('meta[name="theme-color"]');
    if (!toolbar) {
      toolbar = document.createElement('meta');
      toolbar.name = 'theme-color';
      document.head.append(toolbar);
    }
    toolbar.content = mode === 'dark' ? '#181b1f' : '#ffffff';
    if (changed) window.dispatchEvent(new Event('pxid-themechange'));
  }

  window.PXIDTheme = {
    isDark:() => root.dataset.theme === 'dark',
    toggle() {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key,next); } catch {}
      apply(next);
    },
  };
  window.addEventListener('storage',event=>{ if (event.key === key || event.key === null) apply(read()); });
  window.addEventListener('pageshow',()=>apply(read()));
  apply(read());
})();
