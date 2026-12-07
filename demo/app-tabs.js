(() => {
  'use strict';

  const script = document.currentScript;
  const base = new URL('../', script.src);
  const startupKey = 'pxid-h5-startup-mode';
  const routes = [
    { id: 'discover', route: 'discover', label: '发现', icon: '<path d="M2 3a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H7l-5 4zm4 3v2h12V6zm0 4v2h12v-2zm0 4v2h12v-2z" fill-rule="evenodd"/>' },
    { id: 'featured', route: 'featured', label: '精选', icon: '<circle cx="12" cy="12" r="9.8" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="12" cy="12" r="3.1"/>' },
    { id: 'vehicle', route: 'models', label: '车型', icon: '<path d="M4.3 12.6a4.9 4.9 0 1 0 5.3 6.2h5a4.8 4.8 0 1 0 4.8-6.3l-2.4-8.1a1 1 0 0 0-.9-.7h-3a1 1 0 1 0 0 2h2.3l2.4 8-3.5 2.9h-4l2-3.6a1.6 1.6 0 0 0-1.4-2.3H7.8a2.6 2.6 0 0 0-2.4 1.4zm3 5.5a2.7 2.7 0 1 1-3.4-3.3l-.8 2.2a1 1 0 0 0 1 1.3zm10.9-3.4.8 2.7a1 1 0 0 0 1.9-.6l-.8-2.4a2.7 2.7 0 1 1-1.9.3z" fill-rule="evenodd"/><rect x="6.4" y="7.3" width="6.6" height="2.3" rx="1.15"/>' },
    { id: 'service', route: 'service', label: '服务', icon: '<path d="M12 21.3 3.65 13A6.12 6.12 0 1 1 12 4.1a6.12 6.12 0 1 1 8.35 8.9z"/>' },
    { id: 'profile', route: 'profile', label: '我的', icon: '<path d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm0 4.3a3.6 3.6 0 1 1 0 7.2 3.6 3.6 0 0 1 0-7.2zm0 15.4a8.7 8.7 0 0 1-6.1-2.5c.8-2.1 3.3-3.3 6.1-3.3s5.3 1.2 6.1 3.3a8.7 8.7 0 0 1-6.1 2.5z" fill-rule="evenodd"/>' },
  ];

  function isNative() {
    const bridge = window.PXIDBridge;
    return window.top !== window ||
      bridge?.isNative === true || bridge?.isNative === 'true' ||
      typeof window.ToFlutter_H5OpenFullscreen?.postMessage === 'function' ||
      typeof window.ToFlutter_H5PageReady?.postMessage === 'function';
  }

  function href(route) {
    return new URL('#/' + route, base).href;
  }

  function shellHost() {
    return window.frameElement?.hasAttribute('data-pxid-tab') ? window.parent.PXIDTabShell : null;
  }

  function launch(route) {
    if (script.dataset.tabShell !== 'true' || isNative()) return false;
    const destination = new URL(href(route));
    destination.search = location.search;
    location.replace(destination);
    return true;
  }

  function returnToShell(steps = 1) {
    if (shellHost()?.closeSearch?.(window)) return true;
    if (isNative() || !document.referrer || history.length <= steps) return false;
    const previous = new URL(document.referrer);
    if (previous.origin !== base.origin || ![base.pathname,base.pathname + 'index.html'].includes(previous.pathname)) return false;
    history.go(-steps);
    return true;
  }

  function foreground() {
    const frame = window.frameElement;
    return !document.hidden && frame?.getAttribute('aria-hidden') !== 'true' && !frame?.closest('.tab-shell')?.inert;
  }

  function startupMode() {
    try { return sessionStorage.getItem(startupKey); } catch { return null; }
  }

  function setStartupMode(mode) {
    try { sessionStorage.setItem(startupKey,mode); } catch {}
  }

  function finishStartupLogin(mode = 'full') {
    if (new URLSearchParams(location.search).get('from') !== 'opening') return false;
    setStartupMode(mode);
    if (!returnToShell(history.state?.pxidStartupForm ? 2 : 1)) location.replace(href('models/P5'));
    return true;
  }

  function fill(nav, active, inApp = false) {
    nav.classList.add('pxid-app-tabs');
    nav.setAttribute('aria-label', '主导航');
    nav.innerHTML = routes.map(({ id, route, icon, label }) => {
      const current = id === active ? ' aria-current="page"' : '';
      const destination = id === 'vehicle' ? 'owner' : route;
      const target = inApp && id !== 'discover' && id !== 'featured' ? '#' + destination : href(destination);
      return `<a class="pxid-app-tab" href="${target}" data-tab="${id}"${current}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><span>${label}</span></a>`;
    }).join('');
  }

  function setOwnerLabel(nav, hasVehicle) {
    const label = nav?.querySelector('[data-tab="vehicle"] span');
    if (label) label.textContent = hasVehicle ? '爱车' : '车型';
  }

  function watchHost(callback) {
    window.addEventListener('pageshow', callback);
    window.addEventListener('PXIDBridgeReady', callback);
    [250, 750, 1500].forEach(delay => window.setTimeout(callback, delay));
  }

  window.PXIDAppTabs = {
    href,isNative,fill,setOwnerLabel,watchHost,foreground,launch,returnToShell,startupMode,setStartupMode,finishStartupLogin,
    items:routes.map(({id,route,label})=>({id,route,label})),
    openInShell:address=>Boolean(shellHost()?.open(window,address)),
    routeChanged:()=>shellHost()?.routeChanged(window),
    ownerChanged:vehicleId=>shellHost()?.ownerChanged?.(window,vehicleId),
    modelMode:()=>window.frameElement?.dataset.pxidStartupMode,
    openFullMode:()=>shellHost()?.openFullMode(window),
  };
  const host = shellHost();
  if (host) {
    document.documentElement.dataset.pxidTabFrame = 'true';
    if (host.topInsetHeight) {
      document.documentElement.style.setProperty('--pxid-host-inset-top',host.topInsetHeight() + 'px');
    }
  }

  const active = script.dataset.rootTab;
  if (!active || !routes.some(tab => tab.id === active)) return;
  const route = {
    'recommend.html':'discover', 'featured.html':'featured', 'community.html':'community', 'activity.html':'activity',
  }[location.pathname.split('/').pop()];
  if (route && !location.hash && launch(route)) return;

  const nav = document.createElement('nav');
  nav.className = 'pxid-app-tabs--fixed';
  document.body.appendChild(nav);
  function syncTabs() {
    nav.hidden = isNative();
  }
  fill(nav, active);
  syncTabs();
  watchHost(syncTabs);
})();
