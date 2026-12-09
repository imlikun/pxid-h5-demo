(() => {
  'use strict';

  const base = new URL('../', document.currentScript.src);
  const tabs = window.PXIDAppTabs;
  const views = document.querySelector('.tab-shell__views');
  const nav = document.querySelector('.tab-shell .pxid-app-tabs');
  const shell = views.parentElement;
  const boot = document.querySelector('.boot');
  const topInset = shell.querySelector('.tab-shell__top-inset');
  const startupTemplate = document.querySelector('#tab-startup');
  const androidUpgradeTemplate = document.querySelector('#tab-android-upgrade');
  const startupAccountTimeout = 1_800;
  const searchPath = new URL('search.html',base).pathname;
  const panes = new Map();
  const storageKey = 'pxid-h5-tab-views';
  const homeFiles = { discover:'recommend.html', featured:'featured.html', community:'community.html', activity:'activity.html' };
  const aliases = { '':'discover', dicover:'discover', recommend:'discover', vehicle:'models', me:'profile' };
  const modelIds = /^(P1|P5|G1|P2|P3|P4|P9)$/;
  let active;
  let searchPane;
  let ownerSignedIn;
  let boundVehicleId;
  let ownerRevision = 0;
  let startupMode = tabs.startupMode?.();
  let startupDialog;
  let androidUpgradeShown = false;
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(storageKey)) || {}; } catch {}

  function rootDestination(input) {
    const url = new URL(input, base);
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) return null;
    const file = url.pathname.slice(base.pathname.length);
    let route;
    if (file === '' || file === 'index.html') {
      const [fragment, query] = url.hash.replace(/^#\/?/, '').split('?');
      const first = fragment.split('/')[0];
      route = Object.hasOwn(aliases,first) ? aliases[first] + fragment.slice(first.length) : fragment;
      const merged = new URLSearchParams(url.search);
      new URLSearchParams(query).forEach((value,key) => merged.set(key,value));
      const address = Object.hasOwn(homeFiles,route)
        ? new URL(homeFiles[route],base)
        : new URL('app/#' + route,base);
      address.search = merged.toString();
      return rootDestination(address);
    }
    if (file === 'recommend.html') return { tab:'discover', route:'discover', url };
    if (file === 'community.html') return { tab:'discover', route:'community', url };
    if (file === 'activity.html') return { tab:'discover', route:'activity', url };
    if (file === 'featured.html') return { tab:'featured', route:'featured', url };
    if (file !== 'app/' && file !== 'app/index.html') return null;
    route = url.hash.replace(/^#\/?/, '') || 'models';
    const [page, model, ...extra] = route.split('/');
    if (route === 'owner') return { tab:'vehicle', route, url };
    if (page === 'models' && !extra.length && (!model || modelIds.test(model))) {
      return { tab:'vehicle', route, url };
    }
    if (page === 'service' || route === 'profile' || page === 'profile' && model === 'bookings') {
      return { tab:page, route, url };
    }
    return null;
  }

  function frameLocation(pane) {
    try { return rootDestination(pane.frame.contentWindow.location.href); }
    catch { return null; }
  }

  function updateAddress() {
    if (!active || history.state?.pxidSearch) return;
    const entry = frameLocation(active) || active.destination;
    const address = new URL('#/' + entry.route,base);
    address.search = entry.url.search;
    history.replaceState({ pxidTabShell:true },'',address);
  }

  function notifyVisibility(frame) {
    if (!frame.contentDocument) return;
    const win = frame.contentWindow;
    win.dispatchEvent(new win.Event('pxid-tab-visibility'));
  }

  function syncModal() {
    const doc = active?.frame.contentDocument;
    nav.inert = Boolean(doc?.querySelector('dialog[open]'));
    const servicePane = active?.destination.tab === 'service';
    const ownerPane = active?.destination.route === 'owner';
    nav.classList.toggle('pxid-app-tabs--fixed', servicePane);
    if (servicePane || ownerPane || active?.destination.route.startsWith('profile/bookings')) {
      const view = doc?.body?.dataset.view;
      nav.hidden = view ? view === 'detail' : active.destination.route !== active.destination.tab;
    }
  }

  function setOwnerStatus(signedIn,id,source) {
    ownerRevision++;
    if (signedIn === ownerSignedIn && id === boundVehicleId) return;
    ownerSignedIn = signedIn;
    boundVehicleId = id;
    tabs.setOwnerLabel?.(nav,signedIn);
    const pane = panes.get('vehicle');
    const owner = pane?.frame.contentWindow;
    if (pane && owner !== source && frameLocation(pane)?.route === 'owner') {
      owner.dispatchEvent(new owner.Event('pxid-owner-change'));
    }
  }

  function refreshOwnerStatus() {
    const revision = ++ownerRevision;
    window.PXIDMember.read().then(member => {
      if (revision !== ownerRevision) return;
      const car = member.account && member.records.find(record => record.kind === 'vehicle');
      setOwnerStatus(Boolean(member.account),car?.id || '');
    }).catch(() => {});
  }

  function syncStartupMode() {
    const viewingModels = active?.destination.tab === 'vehicle';
    nav.hidden = viewingModels && (startupMode === 'choice' || startupMode === 'browse');
    if (!viewingModels) return;
    const frame = active.frame;
    const mode = startupMode || 'full';
    if (frame.dataset.pxidStartupMode === mode) return;
    frame.dataset.pxidStartupMode = mode;
    if (frame.contentDocument) {
      const win = frame.contentWindow;
      win.dispatchEvent(new win.Event('pxid-startup-mode'));
    }
  }

  function setStartupMode(mode) {
    startupMode = mode;
    tabs.setStartupMode?.(mode);
    syncStartupMode();
  }

  function open(source, address) {
    if (source !== active?.frame.contentWindow && source !== searchPane?.frame.contentWindow) return false;
    const url = new URL(address, source.location.href);
    if (!['https:','http:'].includes(url.protocol)) return false;
    const root = rootDestination(url);
    if (url.origin === base.origin && url.pathname === searchPath) {
      if (searchPane?.url === url.href) return true;
      history.pushState({ pxidTabShell:true, pxidSearch:true },'',url);
      showSearch(url);
    } else if (root && !/^(?:service|profile)\//.test(root.route)) {
      if (searchPane) {
        hideSearch();
        history.replaceState({ pxidTabShell:true },'');
      }
      show(root.tab,root);
    }
    else {
      saveVisiblePages();
      location.assign(url.href);
    }
    return true;
  }

  function topInsetHeight() {
    return topInset?.getBoundingClientRect().height || 0;
  }

  function setFrameTopInset(doc, height) {
    doc.documentElement.style.setProperty('--pxid-host-inset-top',height + 'px');
  }

  function connectLinks(doc, frame) {
    doc.addEventListener('click', event => {
      const link = event.composedPath().find(node => node.matches?.('a[href]'));
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || !link || link.hasAttribute('download') ||
          (link.target && link.target !== '_self') || link.getAttribute('href').startsWith('#')) return;
      if (open(frame.contentWindow,link.href)) event.preventDefault();
    });
  }

  function showSearch(url) {
    if (searchPane?.url === url.href) return;
    hideSearch();
    const dialog = document.createElement('dialog');
    dialog.className = 'tab-shell__search';
    dialog.setAttribute('aria-label','搜索');
    const frame = document.createElement('iframe');
    frame.dataset.pxidTab = 'search';
    frame.title = '搜索';
    frame.src = url.href;
    const pane = { dialog, frame, url:url.href };
    searchPane = pane;
    dialog.addEventListener('cancel',event=>{
      event.preventDefault();
      history.back();
    });
    frame.addEventListener('load',()=>{
      if (searchPane !== pane || !frame.contentDocument) return;
      setFrameTopInset(frame.contentDocument,topInsetHeight());
      connectLinks(frame.contentDocument,frame);
      if (dialog.open) return;
      shell.inert = true;
      if (active) notifyVisibility(active.frame);
      dialog.showModal();
    });
    dialog.append(frame);
    document.body.append(dialog);
  }

  function hideSearch() {
    if (!searchPane) return;
    const { dialog } = searchPane;
    searchPane = null;
    if (dialog.open) dialog.close();
    dialog.remove();
    shell.inert = false;
    if (active) notifyVisibility(active.frame);
  }

  function closeSearch(source) {
    if (source !== searchPane?.frame.contentWindow) return false;
    history.back();
    return true;
  }

  if (topInset && window.ResizeObserver) {
    new ResizeObserver(([entry]) => {
      for (const pane of panes.values()) {
        if (pane.document) setFrameTopInset(pane.document,entry.contentRect.height);
      }
      if (searchPane?.frame.contentDocument) setFrameTopInset(searchPane.frame.contentDocument,entry.contentRect.height);
    }).observe(topInset);
  }

  function connect(pane) {
    const frame = pane.frame;
    const doc = frame.contentDocument;
    const current = frameLocation(pane);
    if (!doc || !current || pane.document === doc) return;
    pane.document = doc;
    setFrameTopInset(doc,topInsetHeight());
    pane.destination = current;
    if (pane.scrollTop) {
      frame.contentWindow.scrollTo({top:pane.scrollTop,behavior:'instant'});
      pane.scrollTop = 0;
    }
    connectLinks(doc,frame);
    const sync = () => { if (pane === active) syncModal(); };
    const observer = new MutationObserver(sync);
    observer.observe(doc.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
    pane.observer?.disconnect();
    pane.observer = observer;
    frame.contentWindow.addEventListener('hashchange',() => { if (pane === active) updateAddress(); });
    if (pane === active) {
      updateAddress();
      syncModal();
    }
  }

  function createPane(destination) {
    const frame = document.createElement('iframe');
    frame.className = 'tab-shell__view';
    frame.dataset.pxidTab = destination.tab;
    if (destination.tab === 'service') frame.dataset.pxidFixedTabs = 'true';
    frame.title = tabs.items.find(tab => tab.id === destination.tab).label;
    frame.allow = 'autoplay; clipboard-write; web-share';
    frame.src = destination.url.href;
    const scrollTop = saved[destination.tab]?.url === frame.src ? Number(saved[destination.tab].scrollTop) : 0;
    const pane = { frame, destination, scrollTop };
    frame.addEventListener('load',() => connect(pane));
    views.append(frame);
    return pane;
  }

  function show(tabId, destination) {
    shell.hidden = false;
    boot.hidden = true;
    let pane = panes.get(tabId);
    if (!pane) {
      const item = tabs.items.find(tab => tab.id === tabId);
      const previous = saved[tabId]?.url && rootDestination(saved[tabId].url);
      const target = destination || (previous?.tab === tabId && previous) || rootDestination(tabs.href(item.route));
      pane = createPane(target);
      panes.set(tabId,pane);
    } else if (destination) {
      const current = frameLocation(pane) || pane.destination;
      const keepModel = tabId === 'vehicle' && destination.route === 'models' && !destination.url.search;
      if (current.url.href !== destination.url.href && !keepModel) {
        pane.destination = destination;
        pane.frame.contentWindow.location.replace(destination.url.href);
      }
    }
    active = pane;
    if (tabId !== 'vehicle') {
      if (startupMode === 'choice') setStartupMode('full');
      closeStartupDialog();
    }
    syncStartupMode();
    for (const entry of panes.values()) {
      const hidden = entry !== active;
      const changed = entry.frame.getAttribute('aria-hidden') !== String(hidden);
      entry.frame.inert = hidden;
      entry.frame.setAttribute('aria-hidden',String(hidden));
      if (changed) notifyVisibility(entry.frame);
    }
    tabs.select(nav,tabId);
    updateAddress();
    syncModal();
  }

  function saveVisiblePages() {
    for (const [tabId, pane] of panes) {
      const entry = frameLocation(pane);
      if (entry?.tab === tabId) saved[tabId] = { url:entry.url.href, scrollTop:pane.frame.contentWindow.scrollY };
    }
    try { sessionStorage.setItem(storageKey,JSON.stringify(saved)); } catch {}
  }

  function closeStartupDialog() {
    if (!startupDialog) return;
    startupDialog.close();
    startupDialog.remove();
    startupDialog = null;
  }

  function showStartupDialog(upgrade = false) {
    if (startupDialog || !startupTemplate) return;
    const dialog = startupTemplate.content.firstElementChild.cloneNode(true);
    const sections = [...dialog.querySelectorAll('[data-startup-view]')];
    if (upgrade) {
      dialog.querySelector('#startup-title').textContent = '进入完整模式';
      dialog.querySelector('[data-startup-copy]').textContent = '完整模式提供车型定制、虚拟体验和预约服务。';
      dialog.querySelector('[data-startup-action="continue"]').textContent = '进入完整模式';
      dialog.querySelector('[data-startup-action="browse"]').textContent = '继续仅浏览';
    }
    dialog.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const {startupOpen, startupAction} = button.dataset;
      if (startupOpen) {
        const selected = sections.find(section=>section.dataset.startupView === startupOpen);
        for (const section of sections) section.hidden = section !== selected;
        dialog.setAttribute('aria-labelledby',selected.querySelector('h2').id);
        selected.querySelector('button').focus();
      } else if (startupAction === 'browse') {
        setStartupMode('browse');
        closeStartupDialog();
      } else if (startupAction === 'continue') {
        if (upgrade) {
          setStartupMode('full');
          closeStartupDialog();
        } else {
          saveVisiblePages();
          location.assign(new URL('app/?from=opening#profile/login',base).href);
        }
      }
    });
    dialog.addEventListener('cancel', event=>{
      event.preventDefault();
      if (upgrade) closeStartupDialog();
    });
    startupDialog = dialog;
    document.body.append(dialog);
    dialog.showModal();
  }

  function shouldPlayOpening(replay) {
    if (replay) return true;
    if (navigationBack()) return false;
    try { return !sessionStorage.getItem('pxid-h5-opening-seen'); }
    catch { return true; }
  }

  function showOpening(replay) {
    try { sessionStorage.setItem('pxid-h5-opening-seen','1'); } catch {}
    if (startupTemplate) setStartupMode('choice');
    if (startupTemplate && replay) {
      window.PXIDAccount?.read().then(account => {
        if (account && startupMode === 'choice') {
          setStartupMode('full');
          closeStartupDialog();
        }
      }).catch(() => {});
    }
    const opening = document.querySelector('#tab-opening').content.firstElementChild.cloneNode(true);
    const video = opening.querySelector('video');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const poster = new Image();
      poster.src = video.poster;
      poster.alt = '';
      video.replaceWith(poster);
    }
    document.body.append(opening);
    shell.inert = true;
    opening.showModal();
    let timer = setTimeout(finish,reduced ? 2800 : 5500);
    function finish() {
      if (!opening.open) return;
      clearTimeout(timer);
      video.pause();
      opening.close();
      opening.remove();
      shell.inert = false;
      if (active) notifyVisibility(active.frame);
      if (startupMode === 'choice') showStartupDialog();
    }
    opening.addEventListener('cancel',event=>event.preventDefault());
    if (reduced) return;
    const motion = opening.getAnimations({subtree:true});
    const paint = seconds => { for (const animation of motion) animation.currentTime = seconds * 1000; };
    for (const animation of motion) animation.pause();
    paint(0);
    video.addEventListener('playing',()=>clearTimeout(timer));
    video.addEventListener('waiting',()=>{
      clearTimeout(timer);
      timer = setTimeout(finish,5500);
    });
    video.addEventListener('ended',finish,{once:true});
    video.addEventListener('error',finish,{once:true});
    if (video.requestVideoFrameCallback) {
      const onFrame = (_,frame) => {
        if (!opening.open) return;
        paint(frame.mediaTime);
        video.requestVideoFrameCallback(onFrame);
      };
      video.requestVideoFrameCallback(onFrame);
    } else video.addEventListener('timeupdate',()=>paint(video.currentTime));
    video.play().catch(finish);
  }

  function ownerAddress() {
    const url = new URL('app/#owner',base);
    url.search = location.search;
    return url;
  }

  async function readStartupAccount() {
    return window.PXIDAccount?.read(startupAccountTimeout).catch(() => undefined);
  }

  async function startWithAccount(destination,playing) {
    const account = await readStartupAccount();
    if (active) return;
    if (account === null) {
      if (playing) showOpening(false);
      show(destination.tab,destination);
      if (!playing && startupMode === 'choice') showStartupDialog();
      return;
    }
    setStartupMode('full');
    show('vehicle',rootDestination(ownerAddress()));
  }

  function showAndroidUpgrade(onClose) {
    if (androidUpgradeShown || !androidUpgradeTemplate || window !== window.top ||
        !['appin.site','h5.pxidmold.com'].includes(location.hostname) ||
        typeof window.PXIDAndroidUpdate?.postMessage === 'function' ||
        !/\bAndroid\b/i.test(navigator.userAgent) ||
        typeof window.PXIDStatusBar?.postMessage !== 'function') return false;
    const version = androidUpgradeTemplate.dataset.version;
    const seenKey = 'pxid-android-upgrade-seen';
    try { if (sessionStorage.getItem(seenKey) === version) return false; } catch {}

    const dialog = androidUpgradeTemplate.content.firstElementChild.cloneNode(true);
    const address = dialog.querySelector('.app-startup__download');
    const status = dialog.querySelector('[data-android-upgrade-status]');
    const copy = dialog.querySelector('[data-android-upgrade-copy]');
    copy.addEventListener('click',async ()=>{
      let copied = false;
      try {
        await navigator.clipboard.writeText(address.value);
        copied = true;
      } catch {
        address.focus();
        address.select();
        try { copied = document.execCommand('copy'); } catch {}
      }
      status.textContent = copied ? '已复制。请在手机浏览器粘贴并打开。' : '请长按地址复制，再到手机浏览器打开。';
      status.hidden = false;
    });
    dialog.querySelector('[data-android-upgrade-dismiss]').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('close',()=>{
      dialog.remove();
      onClose();
    },{once:true});
    androidUpgradeShown = true;
    try { sessionStorage.setItem(seenKey,version); } catch {}
    document.body.append(dialog);
    dialog.showModal();
    return true;
  }

  function start(target, {opening=false, replay=false} = {}) {
    if (showAndroidUpgrade(()=>start(target,{opening,replay}))) return true;
    const destination = rootDestination(opening && startupTemplate ? tabs.href('models/P5') : target);
    const accountStartup = opening && startupTemplate && !replay && !navigationBack();
    if (tabs.isNative()) {
      if (!accountStartup) return false;
      readStartupAccount().then(account=>{
        if (account === null) return location.replace(target);
        tabs.setStartupMode?.('full');
        location.replace(ownerAddress());
      });
      return true;
    }
    if (!destination) return false;
    tabs.fill(nav,destination.tab);
    refreshOwnerStatus();
    nav.addEventListener('click', event => {
      const link = event.target.closest('a[data-tab]');
      if (!link || nav.inert || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const tabId = link.dataset.tab;
      show(tabId,tabId === 'vehicle' ? rootDestination('app/#owner') : undefined);
    });
    window.addEventListener('pagehide', saveVisiblePages);
    const restoreLocation = () => {
      if (history.state?.pxidSearch && location.pathname === searchPath) {
        showSearch(new URL(location.href));
        return;
      }
      hideSearch();
      const target = rootDestination(location.href);
      if (target) show(target.tab,target);
      else location.reload();
    };
    window.addEventListener('popstate',restoreLocation);
    window.addEventListener('hashchange',restoreLocation);
    window.addEventListener('pageshow', event => {
      if (!event.persisted || !active) return;
      refreshOwnerStatus();
      startupMode = tabs.startupMode?.() || startupMode;
      syncStartupMode();
      if (startupMode !== 'choice') closeStartupDialog();
      if (startupMode === 'choice' && active.destination.tab === 'vehicle') showStartupDialog();
      notifyVisibility(active.frame);
    });
    const playing = opening && shouldPlayOpening(replay);
    if (accountStartup) {
      startWithAccount(destination,playing);
      return true;
    }
    if (playing) showOpening(replay);
    const previous = saved[destination.tab]?.url && rootDestination(saved[destination.tab].url);
    const initial = !playing && navigationBack() && previous?.tab === destination.tab ? previous : destination;
    show(destination.tab,initial);
    if (!playing && startupMode === 'choice' && initial.tab === 'vehicle') showStartupDialog();
    return true;
  }

  function navigationBack() {
    return history.state?.pxidTabShell === true ||
      performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  }

  window.PXIDTabShell = {
    start, open, topInsetHeight, closeSearch,
    ownerChanged(source,signedIn,vehicleId) {
      if ([...panes.values()].some(pane => pane.frame.contentWindow === source)) setOwnerStatus(signedIn,vehicleId,source);
    },
    routeChanged(source) {
      if (source === searchPane?.frame.contentWindow && history.state?.pxidSearch) {
        searchPane.url = source.location.href;
        history.replaceState(history.state,'',searchPane.url);
      } else if (source === active?.frame.contentWindow) updateAddress();
    },
    openFullMode(source) {
      if (source === active?.frame.contentWindow && startupMode === 'browse') showStartupDialog(true);
    },
  };
})();
