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

  const iconSets = {
    discover: {
      discover: '<path d="M7 17.5 3.5 20v-14A2.5 2.5 0 0 1 6 3.5h12A2.5 2.5 0 0 1 20.5 6v9a2.5 2.5 0 0 1-2.5 2.5zM7.5 8h9m-9 4.5h6"/>',
      featured: '<path d="m12 2.8 2.4 5.9 6.3.5-4.8 4.1 1.5 6.2-5.4-3.4-5.4 3.4 1.5-6.2-4.8-4.1 6.3-.5z"/>',
      vehicle: '<circle cx="5.6" cy="16.7" r="3.3"/><circle cx="18.4" cy="16.7" r="3.3"/><path d="m5.6 16.7 3.8-6.3 3.4 6.3h-7.2m7.2 0 3.7-7.5m1.9 7.5-2.8-11H13m-5.6 4.7h3.8"/>',
      service: '<path d="M12 20.3 4.6 13A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 7.4 6.4z"/>',
      profile: '<circle cx="12" cy="7.5" r="3.5"/><path d="M4.6 20v-1.6a4.8 4.8 0 0 1 4.8-4.8h5.2a4.8 4.8 0 0 1 4.8 4.8V20"/>',
    },
    vehicle: {
      discover: '<path d="M3 4h18v13H9l-6 4V4Zm5 5h8m-8 4h5"/>',
      featured: '<path d="M12 3 21 9l-9 12L3 9l9-6Zm-9 6h18m-12 0 3 12 3-12"/>',
      vehicle: '<circle cx="5.3" cy="17" r="3.3"/><circle cx="18.7" cy="17" r="3.3"/><path d="M5.3 17 9 10h5l-2 5h3l3.7-2.2L16 5h-3M7 10h4"/>',
      service: '<path d="m12 3 8 3v6c0 3.6-2.5 6.3-8 9-5.5-2.7-8-5.4-8-9V6l8-3Zm-3.5 9 2.2 2.2 4.8-4.8"/>',
      profile: '<path d="M4 20v-3.5l4-3h8l4 3V20H4ZM9.8 4h4.4l2.1 2.2v2.6L14.2 11H9.8L7.7 8.8V6.2z"/>',
    },
    service: {
      discover: '<rect x="3" y="4" width="18" height="13" rx="4" class="pxid-tab-tone"/><path d="m6 16-1 4 5-3m-2-8h8m-8 4h5"/>',
      featured: '<circle cx="12" cy="12" r="9" class="pxid-tab-tone"/><path d="m12 6.5 1.4 4.1 4.1 1.4-4.1 1.4-1.4 4.1-1.4-4.1L6.5 12l4.1-1.4z"/>',
      vehicle: '<circle cx="5.5" cy="17" r="3.6" class="pxid-tab-tone"/><circle cx="18.5" cy="17" r="3.6" class="pxid-tab-tone"/><path d="M5.5 17 9 10.5h5.5L12 17H5.5Zm9 0h4l-3-11h-3m-5 4.5H10"/>',
      service: '<path class="pxid-tab-tone" d="M12 20.6 4.3 13A4.8 4.8 0 0 1 12 7.3 4.8 4.8 0 0 1 19.7 13z"/><path d="M12 10.5v5m-2.5-2.5h5"/>',
      profile: '<circle cx="12" cy="7.1" r="3.7" class="pxid-tab-tone"/><path class="pxid-tab-tone" d="M5.1 20a6.9 6.9 0 0 1 13.8 0z"/>',
    },
    profile: {
      discover: '<path d="M7.5 8h9v6H11l-3.5 2zm2.5 3h4"/>',
      featured: '<path d="m12 7 4.8 5-4.8 5-4.8-5z"/><path d="M12 11.7v.6"/>',
      vehicle: '<circle cx="8" cy="14" r="1.8"/><circle cx="16.2" cy="14" r="1.8"/><path d="m8 14 2.1-3.5h3.2L12 14H8m8.2 0-2-6h-1.6"/>',
      service: '<path d="M12 16.9 8.1 13a2.5 2.5 0 1 1 3.9-3 2.5 2.5 0 1 1 3.9 3z"/>',
      profile: '<circle cx="12" cy="9.5" r="2"/><path d="M8.2 16a3.8 3.8 0 0 1 7.6 0"/>',
    },
  };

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
    if (mode === 'browse' && returnToShell(history.state?.pxidStartupForm ? 2 : 1)) return true;
    location.replace(href(mode === 'browse' ? 'models/P5' : 'owner'));
    return true;
  }

  function fill(nav, active, inApp = false) {
    nav.classList.add('pxid-app-tabs');
    nav.setAttribute('aria-label', '主导航');
    nav.innerHTML = routes.map(({ id, route, label }) => {
      const destination = id === 'vehicle' ? 'owner' : route;
      const target = inApp && id !== 'discover' && id !== 'featured' ? '#' + destination : href(destination);
      return `<a class="pxid-app-tab" href="${target}" data-tab="${id}"><svg viewBox="0 0 24 24" aria-hidden="true"></svg><span>${label}</span></a>`;
    }).join('');
    delete nav.dataset.tabStyle;
    select(nav,active);
  }

  function select(nav, active) {
    if (nav.dataset.tabStyle === active) return;
    nav.dataset.tabStyle = active;
    const icons = iconSets[active];
    const frame = active === 'profile' ? '<circle cx="12" cy="12" r="10"/>' : '';
    for (const {id,icon} of routes) {
      const link = nav.querySelector(`[data-tab="${id}"]`);
      if (id === active) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
      link.querySelector('svg').innerHTML = frame + (icons?.[id] || icon);
    }
  }

  function setOwnerLabel(nav, signedIn) {
    const label = nav?.querySelector('[data-tab="vehicle"] span');
    if (label) label.textContent = signedIn ? '爱车' : '车型';
  }

  function watchHost(callback) {
    window.addEventListener('pageshow', callback);
    window.addEventListener('PXIDBridgeReady', callback);
    [250, 750, 1500].forEach(delay => window.setTimeout(callback, delay));
  }

  window.PXIDAppTabs = {
    href,isNative,fill,select,setOwnerLabel,watchHost,foreground,launch,returnToShell,startupMode,setStartupMode,finishStartupLogin,
    items:routes.map(({id,route,label})=>({id,route,label})),
    openInShell:address=>Boolean(shellHost()?.open(window,address)),
    routeChanged:()=>shellHost()?.routeChanged(window),
    ownerChanged:(signedIn,vehicleId='')=>shellHost()?.ownerChanged?.(window,signedIn,vehicleId),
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
