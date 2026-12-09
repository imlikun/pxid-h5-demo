(() => {
  'use strict';

  const { models, guides, foldingSteps } = window.PXIDCatalog;
  const tabs = window.PXIDAppTabs;
  const page = document.querySelector('#page');
  const navigation = document.querySelector('#app-navigation');
  const v3Source = window.PXIDV3Source;
  const memberPages = window.PXIDMemberPages;
  const theme = window.PXIDTheme;
  const v3Links = {
    maintenance: 'maintenance',
    guide: 'guide',
    manual: 'manual',
    warranty: 'warranty',
    faq: 'faq',
  };
  const v3FrameStyles = `
    :host {
      display: block; min-height: inherit; --pxid-font: var(--pxid-font-family);
      --space: var(--pxid-space-page); --pxid-corner: var(--pxid-radius-control);
      --ink: var(--pxid-color-ink); --muted: var(--pxid-color-action); --paper: var(--pxid-color-surface);
      --white: var(--pxid-color-surface); --line: var(--pxid-color-line); --soft: var(--pxid-color-panel);
      --warm: var(--pxid-color-panel); --dark: var(--pxid-color-cta);
      color: var(--pxid-color-ink);
    }
    .v3-experience {
      --pxid-top-inset: max(var(--pxid-host-inset-top, 0px), env(safe-area-inset-top, 0px));
      display: block; min-height: inherit; padding-block-start: var(--pxid-top-inset);
      background: var(--pxid-color-surface); font-family: var(--pxid-font-family);
    }
    .v3-experience[data-view="models"] { padding-block-start: 0; }
    .model-stage video[data-src]:not(.pxid-video-has-frame) { opacity: 0; }
    #device.device, #screen.screen {
      display: block; width: 100%; max-width: none; height: auto; min-height: inherit;
      margin: 0; overflow: visible; border-radius: 0; box-shadow: none;
    }
    #screen.screen > .page { min-height: inherit; }
    #device.device[data-page="models"] {
      --status-height: var(--pxid-top-inset);
      height: max(390px, calc(100vh - var(--v3-bottom-gap)));
      height: max(390px, calc(100dvh - var(--v3-bottom-gap)));
      min-height: 0;
    }
    #device.device[data-page="models"] :is(#screen.screen, .page.is-landing) {
      height: 100%; min-height: 0;
    }
    .page.is-landing.on-dark { --white:#fff; color:#fff; }
    .service-hero .story, .profile-care { color:#fff; }
    .is-landing .model-rail { padding-inline: var(--pxid-space-page); }
    .is-landing .model-chip { font-size: var(--pxid-font-size-tab); }
    .is-landing .model-chip[aria-pressed=true] { font-weight: var(--pxid-font-weight-semibold); }
    .is-landing .model-copy h1 {
      font-size: var(--pxid-font-size-hero); font-weight: var(--pxid-font-weight-semibold);
      line-height: 1.3; letter-spacing: 0; text-wrap: balance;
    }
    .is-landing :is(.hero-explore, .model-actions > .button), .service-hero .button.primary {
      min-height: var(--pxid-height-cta); border-radius: var(--pxid-radius-control);
      color: var(--pxid-color-cta-on-media); background: #fff;
      font-size: var(--pxid-font-size-button); font-weight: var(--pxid-font-weight-medium);
    }
    .is-landing .model-more button {
      min-height: var(--pxid-height-cta); border-radius: var(--pxid-radius-control);
      font-size: var(--pxid-font-size-button); font-weight: var(--pxid-font-weight-medium);
    }
    .is-landing .model-more button:hover { color:var(--pxid-color-cta-on-media); }
    .is-landing .model-gift-entry {
      display:inline-flex; align-items:center; justify-self:end; gap:5px; min-height:44px;
      margin-block-end:-4px; padding:0 8px 0 4px; border:1px solid rgb(255 255 255 / 28%);
      border-radius:var(--pxid-radius-control); color:#fff; background:rgb(15 19 25 / 70%);
      font-size:var(--pxid-font-size-meta); font-weight:var(--pxid-font-weight-semibold);
    }
    .model-gift-entry img { display:block; width:30px; height:30px; object-fit:contain; }
    .model-gift-entry svg { width:13px; height:13px; }
    .is-landing [hidden] { display:none !important; }
    .is-landing.is-browsing [data-slice="model-title"] span:first-child:not(:only-child) { display:none; }
    #device[data-page="service"] .masthead, .profile-tools { min-height: 52px; padding-inline: var(--pxid-space-page); }
    #device[data-page="service"] .masthead h1 {
      font-size: var(--pxid-font-size-tab); font-weight: var(--pxid-font-weight-semibold); letter-spacing:0;
    }
    #device[data-page="service"] .service-hero { border-radius: var(--pxid-radius-control); }
    #device[data-page="service"] .service-hero h2 { font-size: var(--pxid-font-size-hero); letter-spacing:0; }
    #device[data-page="service"] .section-header h2 {
      font-size: var(--pxid-font-size-section); font-weight: var(--pxid-font-weight-semibold); letter-spacing:0;
    }
    #device[data-page="service"] .section { margin-block-start: var(--pxid-space-section); }
    #device[data-page="service"] .split-status .tile,
    .profile-page :is(.profile-car, .profile-care) { border-radius: var(--pxid-radius-control); }
    #device[data-page="service"] .tile { border-color: var(--pxid-color-line); }
    #device[data-page="service"] .split-status .tile,
    .profile-page .profile-car { background: var(--pxid-color-panel); }
    :is(#device[data-page="service"], .profile-page) :is(.tool, .row, .tile) {
      color: var(--pxid-color-ink); font-size: var(--pxid-font-size-button);
    }
    #device:is([data-page="service"], [data-page="profile"]) .tool {
      font-size: clamp(11px, 3.4vw, var(--pxid-font-size-caption));
      font-weight: var(--pxid-font-weight-normal);
    }
    :is(#device[data-page="service"], .profile-page) :is(.head-actions .icon, .tool-glyph .icon) {
      width: 22px; height: 22px; stroke-width: 1.7;
    }
    .profile-shortcuts .tool .tool-glyph { background: transparent; }
    #device[data-page="service"] .tool-grid {
      width:100%; margin-inline:0; grid-template-columns:repeat(4,minmax(0,1fr)); gap:7px;
    }
    #device[data-page="service"] .tool {
      min-width:0; min-height:66px; padding-block:8px; gap:4px; align-content:center;
    }
    #device[data-page="service"] .tool .tool-glyph {
      width:30px; height:30px; background:transparent; color:inherit;
    }
    #device[data-page="profile"] .tool .tool-glyph { background-color: transparent; }
    #device:is([data-page="service"],[data-page="profile"]) .row:hover { background-color: var(--pxid-color-surface); }
    #device:is([data-page="service"],[data-page="profile"]) .row .chevron { color: var(--pxid-color-action); }
    #device[data-page="profile"] :is(.profile-stats button,.profile-shortcuts .tool):hover { background-color: transparent; }
    #device:is([data-page="service"],[data-page="profile"])
      :is(.tool,.row,.tile,.icon-button,.profile-identity,.profile-stats button,.profile-car,.profile-care,.button):not(:disabled):active {
        filter: none;
        background-image: var(--pxid-press-feedback);
    }
    @media (hover: hover) and (pointer: fine) {
      #device:is([data-page="service"],[data-page="profile"])
        :is(.tool,.row,.tile,.icon-button,.profile-identity,.profile-stats button,.profile-car,.profile-care,.button):not(:disabled,:active):hover {
          background-image: var(--pxid-hover-feedback);
      }
    }
    .profile-page .profile-content { padding-inline: var(--pxid-space-page); }
    .profile-page .profile-user strong, .profile-page .profile-car-label strong {
      font-size: var(--pxid-font-size-section); font-weight: var(--pxid-font-weight-semibold); letter-spacing:0;
    }
    .profile-page .profile-stats, .profile-page .profile-stats button + button { border:0; }
    .profile-stats strong { font-size: var(--pxid-font-size-tab); }
    .profile-stats span { color: var(--pxid-color-action); }
    .profile-page :is(.row small, .profile-user small, .profile-car-label small) { color: var(--pxid-color-action); }
    .profile-tools [data-action="theme"]:focus-visible {
      outline: 2px solid var(--pxid-color-link);
      outline-offset: -2px;
    }
    :host-context(html[data-theme="dark"]) :is(.profile-tools, .profile-stats, .link-list, .page .row) {
      background:var(--pxid-color-surface); border-color:var(--pxid-color-line); color:var(--pxid-color-ink);
    }
    #device:is([data-page="service"], [data-page="profile"]) .link-list {
      gap:0; padding:0; border:0; border-radius:0; background:transparent;
    }
    #device:is([data-page="service"], [data-page="profile"]) .link-list .row {
      min-height:49px; padding-inline:0; border-radius:0;
    }
    #device:is([data-page="service"], [data-page="profile"]) .link-list .row + .row { border-top-color:var(--pxid-color-line); }
    #device:is([data-page="service"], [data-page="profile"]) .link-list .row-label strong { font-weight:var(--pxid-font-weight-normal); }
    :host-context(html[data-theme="dark"]) :is(.profile-page .profile-car-label small, .profile-stats button, .profile-page .profile-user small) {
      color:var(--pxid-color-action);
    }
    :host-context(html[data-theme="dark"]) :is(.intro-cover, .profile-page .profile-car-media) {
      background-color:var(--pxid-color-panel);
    }
    :host-context(html[data-theme="dark"]) .profile-identity .avatar {
      background: var(--pxid-color-panel);
      box-shadow: inset 0 0 0 1px var(--pxid-color-line);
    }
    :host-context(html[data-theme="dark"]) .profile-avatar-logo {
      content: url("./media/logo-white.svg");
    }
    .profile-car .profile-car-media {
      display: grid; place-items: center;
      background: var(--pxid-color-panel);
    }
    .profile-car .profile-car-media img {
      position: absolute; inset: 0; width: 100%; height: 100%; min-height: 0;
      padding: 10px 6px 12px; object-fit: contain; object-position: center bottom;
      mix-blend-mode: multiply;
    }
    .profile-car .profile-car-media img[data-cutout] { mix-blend-mode: normal; }
    :host-context(html[data-theme="dark"]) .profile-car-media img[data-cutout] {
      filter: brightness(1.22) contrast(.86) drop-shadow(0 0 1px rgba(205,217,225,.42));
    }
    :host-context(html[data-theme="dark"]) .profile-care-photo {
      mask-image: linear-gradient(90deg, transparent, #000 29%);
    }
    :host-context(html[data-theme="dark"]) .profile-shortcuts .tool-glyph { color:var(--pxid-color-ink); }
    #device.device[data-page="detail"] {
      --intro-action-height: calc(60px + env(safe-area-inset-bottom, 0px));
    }
    #device.device[data-page="detail"] #screen.screen { overflow: visible; }
    .is-model-detail .intro-head { top: 0; padding-top: env(safe-area-inset-top, 0px); }
    .is-model-detail .intro-head, .screen > .page.is-model-detail, .v3-intro-footer.intro-footer { background: var(--pxid-color-surface); }
    .intro-headline > span, .intro-nav button { color: var(--pxid-color-ink); }
    .intro-summary h1 { font-size: var(--pxid-font-size-hero); font-weight: var(--pxid-font-weight-semibold); }
    .intro-section h2, .intro-chapter-copy h3 { font-size: var(--pxid-font-size-section); font-weight: var(--pxid-font-weight-semibold); }
    :is(.intro-summary, .intro-chapter-copy) > p:last-child, :is(.intro-kind,.intro-note,.intro-benchmarks dt,.intro-spec-table dd) { color: var(--pxid-color-action); }
    .intro-spec-table dt { color:var(--pxid-color-ink); font-weight:var(--pxid-font-weight-semibold); }
    .intro-spec-table dd { font-weight:var(--pxid-font-weight-normal); }
    .intro-chapter, .intro-thumb, .intro-thumb img { background: var(--pxid-color-panel); }
    .intro-thumb { color: var(--pxid-color-ink); }
    .is-model-detail .intro-section:last-child { min-height: max(0px, calc(100dvh - var(--intro-action-height) - 130px)); }
    .v3-intro-footer.intro-footer {
      position: fixed; inset: auto auto 0 50%; transform: translateX(-50%);
      width: min(100%, var(--pxid-width-home-max)); min-height: 60px;
      padding: 8px var(--pxid-space-page) calc(8px + env(safe-area-inset-bottom, 0px));
    }
    .v3-intro-footer .button {
      min-height:var(--pxid-height-cta); border-radius:var(--pxid-radius-control);
      background:var(--pxid-color-cta); color:var(--pxid-color-on-cta, #fff);
      font-size:var(--pxid-font-size-button); font-weight:var(--pxid-font-weight-medium);
    }
    .v3-photo-dialog {
      width: min(calc(100% - 24px), var(--pxid-width-home-max)); margin: auto;
      padding: 16px; border: 0; border-radius: var(--pxid-radius-sheet);
      color: var(--pxid-color-ink); background: var(--pxid-color-surface);
    }
    .v3-photo-dialog::backdrop { background: var(--pxid-color-dialog-backdrop); }
    .v3-photo-dialog header { display:flex; align-items:center; justify-content:space-between; gap:12px; margin-bottom:12px; }
    .v3-photo-dialog header button { min-width:48px; min-height:44px; }
  `;
  const modelIds = Object.keys(models);
  const videoModelIds = modelIds.filter(id=>v3Source.modelScreens[id].includes('<video '));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const svgPaths = {
    back: '<path d="m15 5-7 7 7 7"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    settings: '<path d="M3 6h18M3 12h18M3 18h18M8 3.5v5m8 1v5m-6 1v5"/>',
    gear: '<path d="M19 10l2.4.5v3l-2.4.5-.6 1.5 1.3 2.1-2.1 2.1-2.1-1.3-1.5.6-.5 2.4h-3l-.5-2.4-1.5-.6-2.1 1.3-2.1-2.1 1.3-2.1-.6-1.5-2.4-.5v-3L5 10l.6-1.5-1.3-2.1 2.1-2.1 2.1 1.3 1.5-.6.5-2.4h3L14 5l1.5.6 2.1-1.3 2.1 2.1-1.3 2.1Z"/><circle cx="12" cy="12" r="3"/>',
    wrench: '<path d="M21 7a6 6 0 0 1-7.5 5.8l-6.7 6.7a2.1 2.1 0 0 1-3-3l6.7-6.7a6 6 0 0 1 5.8-7.5L13 5.6l.8 3.1 3.1.8L21 5.4Z"/>',
    scan: '<path d="M8 3H4v4m12-4h4v4M4 17v4h4m12-4v4h-4M3 12h18"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 6-1 7-2.5 9h17C19 15 18 14 18 8Zm-8 12a2 2 0 0 0 4 0"/>',
    'bell-alert': '<path d="M18 8a6 6 0 0 0-12 0c0 6-1 7-2.5 9h17C19 15 18 14 18 8Zm-8 12a2 2 0 0 0 4 0M12 6.8v4.1m0 2.8h.01"/>',
    warning: '<path d="M11 4a1.2 1.2 0 0 1 2 0l8 14a1.15 1.15 0 0 1-1 1.7H4A1.15 1.15 0 0 1 3 18zm1 5v4m0 3h.01"/>',
    moon: '<path d="M20.7 14a8.6 8.6 0 0 1-10.7-10.7A9 9 0 1 0 20.7 14Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    file: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
    book: '<path d="M12 6C9 3 4 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-1-1-6-2-9 1Zm0 0v14"/>',
    bike: '<circle cx="5.5" cy="16" r="4"/><circle cx="18.5" cy="16" r="4"/><path d="m5.5 16 4-7h5l-3.5 7H5.5m13 0L16 5h-3M8 8h3"/>',
    star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
    pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.4"/>',
    store: '<path d="M3 9 5 4h14l2 5v2a2 2 0 0 1-3.5 1.3 2 2 0 0 1-3.7 0 2 2 0 0 1-3.6 0 2 2 0 0 1-3.7 0A2 2 0 0 1 3 11V9zm1.5 4v7h15v-7M10 20v-4h4v4M3 9h18"/>',
    headset: '<path d="M3 13v-1a9 9 0 0 1 18 0v1m0 4c0 2.2-2.2 4-5 4h-3M3 13h3v5H4a1 1 0 0 1-1-1zm18 0h-3v5h2a1 1 0 0 0 1-1z"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-11 5h2m2 0h2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    lock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 6 0v3m-3 4v2"/>',
    unlock: '<rect x="6" y="10" width="12" height="10" rx="2"/><path d="M9 10V7a3 3 0 0 1 5.2-2m-2.2 9v2"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4zm4 4a5 5 0 0 1 0 6m2.8-9a9 9 0 0 1 0 12"/>',
    route: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h8a3.5 3.5 0 0 1 0 7H9a3.5 3.5 0 0 0 0 7h8"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.2 3.1 7.5 7.5 9.5 4.4-2 7.5-5.3 7.5-9.5V6zm-3 9 2 2 4-4"/>',
    diagnostics: '<path d="M12 3 4.5 6v5.5c0 4.2 3.1 7.5 7.5 9.5 4.4-2 7.5-5.3 7.5-9.5V6zM7 12h2.5l1.5-3 2 5.5 1.5-2.5H17"/>',
  };

  function icon(name, classes = '') {
    return `<svg class="${classes}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${svgPaths[name]}</svg>`;
  }

  function heading(title, back) {
    const link = back ? `<a class="page-back" href="${back}" aria-label="返回">${icon('back')}</a>` : '';
    return `<header class="page-heading${back ? ' with-back' : ''}">${link}<h1 tabindex="-1">${title}</h1></header>`;
  }

  function action(label, href, style = '') {
    return `<a class="action ${style}" href="${href}">${label}${icon('next')}</a>`;
  }

  function row(label, symbol, href, status = '') {
    const name = `${icon(symbol)}<span>${label}</span>`;
    if (href) return `<li><a class="item-row" href="${href}">${name}${icon('next')}</a></li>`;
    return `<li class="item-row">${name}${status ? `<small>${status}</small>` : ''}</li>`;
  }

  const serviceModels = window.PXIDMemberData.models;

  function guideOperation(model) {
    const key = model.toLowerCase();
    return `<section class="guide-section guide-operation">
      <h2>${model} 操作视频</h2>
      <video controls playsinline preload="none" src="./media/${key}-operation.mp4"
        poster="./media/${key}-operation-poster.webp" aria-label="${model} 车辆操作视频"></video>
      <p class="guide-caption">仪表、电池、折叠和展开</p>
    </section>`;
  }

  function manualResources(model) {
    const guide = guides[model];
    if (!guide) return `<div class="service-info-card">
      <h2>${model} 车辆说明书</h2>
      <p>请查阅随车说明书，或联系品向客服获取对应版本。</p>
      ${action('在线客服', '#service/customer-service')}
    </div>`;
    return `${guideOperation(model)}
      <div class="service-info-card">
        <h2>${model} 车辆说明书</h2><p>官网英文版 · 折叠、展开、充电和仪表说明</p>
        <div class="manual-actions">
          ${action('查看折叠步骤', '#service/guide-' + model, 'action-dark')}
          ${action('打开官网 PDF', guide.manual)}
        </div>
      </div>`;
  }

  function manualDetail(requestedModel) {
    const model = serviceModels.includes(requestedModel) ? requestedModel : 'P2';
    return `${heading('车辆说明书', '#service')}<section class="detail-body service-document">
      <div class="manual-models" role="group" aria-label="说明书车型">
        ${serviceModels.map(id => `<button type="button" class="manual-model" data-manual-model="${id}" aria-pressed="${id === model}">${id}</button>`).join('')}
      </div>
      <div class="manual-resources">${manualResources(model)}</div>
    </section>`;
  }

  function maintenanceDetail(requestedModel) {
    const knownModel = serviceModels.includes(requestedModel) ? requestedModel : '';
    const { due, status, timing, cycle, reminder } = window.PXIDVehicleDashboard.maintenanceReading;
    return `${heading('用车保养', '#service')}<section class="detail-body service-document">
      <section class="service-info-card maintenance-reminder" data-due="${due}" aria-labelledby="maintenance-reminder-title">
        <div class="maintenance-reminder__heading">
          <h2 id="maintenance-reminder-title">${knownModel ? knownModel + ' 保养提醒' : '保养提醒'}</h2>
          ${status}
        </div>
        <p>演示数据 · ${reminder}</p>
        ${timing}
        <p class="maintenance-reminder__hint">${cycle}</p>
      </section>
      <div class="maintenance-appointment">${action('预约保养', '#service/booking' + (knownModel ? '/' + knownModel : ''), 'action-dark')}</div>
      <section aria-labelledby="maintenance-checks-title">
        <h2 id="maintenance-checks-title">建议保养项目</h2>
        <p class="maintenance-checks-intro">骑行前检查轮胎、制动、车灯和电池固定情况。清洁或维护车辆前，先关闭车辆电源。</p>
        <dl class="member-record">${window.PXIDMemberData.maintenanceChecks.map(([label,copy])=>
          `<div><dt>${label}</dt><dd>${copy}</dd></div>`).join('')}</dl>
      </section>
      <ul class="item-list">
        ${row('我的预约', 'calendar', '#profile/bookings')}
      </ul>
    </section>`;
  }

  async function bindMaintenance(requestedModel, requestedVehicle) {
    const heading = page.querySelector('#maintenance-reminder-title');
    const booking = page.querySelector('.maintenance-appointment a');
    const knownModel = serviceModels.includes(requestedModel) ? requestedModel : '';
    if (knownModel && !requestedVehicle) return;
    const member = await window.PXIDMember.read().catch(() => null);
    if (!heading.isConnected) return;
    const vehicles = member?.records?.filter(record => record.kind === 'vehicle' && serviceModels.includes(record.model));
    const car = requestedVehicle ? vehicles?.find(record => record.id === requestedVehicle && record.model === knownModel) : vehicles?.[0];
    const selectedModel = car?.model || knownModel || 'P9';
    heading.textContent = `${selectedModel} 保养提醒`;
    booking.href = '#service/booking/' + selectedModel + (car ? '/' + encodeURIComponent(car.id) : '');
  }

  const serviceArticles = {
    guide: {
      title: '用车指南',
      content: () => `<ul class="item-list">${Object.keys(guides).map(model =>
        row(model + ' 折叠与收纳', 'bike', '#service/guide-' + model)).join('')}
        ${row('首次骑行准备', 'bike', '#service/first-ride')}</ul>
        ${action('车辆说明书', '#service/manual')}`,
    },
    'first-ride': {
      title: '首次骑行准备',
      back: '#service/guide',
      content: () => `<div class="guide-section"><h2>展开后检查锁扣</h2><p>查看随车说明书，确认车架、立管及座管的锁扣都已锁紧。</p></div>
        <div class="guide-section"><h2>查看车辆状态</h2><p>按说明书检查电量、刹车和灯光。</p></div>
        <ul class="item-list">${row('按车型查看说明书', 'book', '#service/manual')}${row('车辆检测', 'shield', '#service/inspect')}</ul>`,
    },
    warranty: {
      title: '三包政策',
      content: () => `<p>适用的保修范围和期限以随车凭证为准。查询时请准备车辆型号、车架号及购车凭证。</p>${action('联系品向客服', '#service/customer-service')}`,
    },
    faq: {
      title: '常见问题',
      content: () => `<details><summary>在哪里找车辆说明书？</summary><p>「车辆说明书」提供 Light P2 和 Light P4 的官方 PDF。${action('查看车辆说明书', '#service/manual')}</p></details>
        <details><summary>折叠车怎么收纳？</summary><p>收车前先关闭电源，按对应车型的折叠顺序操作。${action('查看折叠指南', '#service/guide')}</p></details>
        <details><summary>车辆保修范围在哪里查？</summary><p>打开「三包政策」查看需要核对的材料。${action('查看三包政策', '#service/warranty')}</p></details>`,
    },
  };

  function serviceDetail(article, value) {
    if (article === 'manual') return manualDetail(value);
    if (article === 'maintenance') return maintenanceDetail(value);
    if (article.startsWith('guide-')) {
      const model = article.slice(6);
      if (!Object.hasOwn(guides, model)) return null;
      const guide = guides[model];
      const steps = [guide.first, ...foldingSteps];
      const key = model.toLowerCase();
      return `${heading(model + ' 折叠与收纳', '#service/guide')}
        <section class="detail-body folding-guide">
          ${guideOperation(model)}
          <section class="guide-section"><h2>折叠步骤</h2>
            <ol class="guide-steps">${steps.map((step, index) => `<li>
              <img src="./media/${key}-fold-${index + 1}.png" alt="" loading="lazy" decoding="async">
              <p>${step}</p></li>`).join('')}</ol>
            <p class="guide-caption">图示参考官网英文手册，车型版本以随车说明书为准。</p>
          </section>
          ${model === 'P2' ? `<section class="guide-section">
            <h2>展开车架与扣上锁扣</h2>
            <video controls playsinline muted preload="metadata" src="./media/p2-unfold.mp4?v=2" aria-label="P2 展开车架与扣上锁扣视频"></video>
          </section>` : ''}
          <section class="guide-section"><h2>后备箱收纳示例</h2>
            <img class="guide-trunk" src="./media/${key}-trunk.jpg" alt="${model} 折叠后放在汽车后备箱里" loading="lazy" decoding="async">
          </section>
          <div class="guide-manual-action">${action('打开官网说明书 PDF', guide.manual, 'action-dark')}</div>
        </section>`;
    }

    if (!Object.hasOwn(serviceArticles, article)) return null;
    const item = serviceArticles[article];
    return `${heading(item.title, item.back || '#service')}<section class="detail-body guide-content">${item.content()}</section>`;
  }

  function mountOrders() {
    page.innerHTML = `${heading('我的订单', '#profile')}<section class="detail-body orders" aria-label="订单列表"></section>`;
    const list = page.querySelector('.orders');
    const money = new Intl.NumberFormat('zh-CN', { style:'currency', currency:'CNY', minimumFractionDigits:0 });
    const date = new Intl.DateTimeFormat('zh-CN', { dateStyle:'medium', timeStyle:'short' });
    const node = (tag, text) => Object.assign(document.createElement(tag), { textContent:text });

    async function load() {
      const state = node('p', '正在读取订单…');
      state.setAttribute('role','status');
      list.replaceChildren(state);
      try {
        const orders = await window.PXIDCommerce.orders();
        if (!list.isConnected) return;
        if (!orders.length) {
          list.innerHTML = `<p>还没有订单</p>${action('逛逛精选商城', '../featured.html')}`;
          return;
        }
        const cards = orders.map(order => {
          const card = document.createElement('article');
          card.className = 'order-record';
          const top = document.createElement('header');
          const label = {pending_payment:'待支付',cancelled:'已取消',paid:'已支付'};
          top.append(node('h2', order.id), node('strong', label[order.status] || order.status));
          const items = document.createElement('ul');
          for (const item of order.items) {
            items.append(node('li', `${item.name} × ${item.quantity} · ${money.format(item.unitCents * item.quantity / 100)}`));
          }
          if (order.configuration?.lines?.length) {
            const details = document.createElement('details');
            details.append(node('summary',order.configuration.model+' 定制方案'));
            for (const [label,value] of order.configuration.lines) details.append(node('p',label+' '+value));
            const configuration = document.createElement('li');
            configuration.append(details);
            items.append(configuration);
          }
          card.append(top, node('p', date.format(order.createdAt)), items, node('strong', '订单合计 ' + money.format(order.totalCents / 100)));
          if (order.address) {
            const {recipient, phone, street} = order.address;
            card.append(node('p', recipient + ' · ' + phone),node('p', street));
          }
          if (order.status === 'pending_payment') {
            const state = node('p','');
            state.setAttribute('role','status');
            const cancel = Object.assign(node('button','取消订单'),{ type:'button', className:'action' });
            cancel.onclick = async () => {
              if (!window.confirm('确认取消这笔待支付订单？')) return;
              cancel.disabled = true;
              try { await window.PXIDCommerce.cancelOrder(order.id); await load(); }
              catch (error) { state.textContent = error.message; cancel.disabled = false; }
            };
            card.append(cancel,state);
          }
          return card;
        });
        list.replaceChildren(...cards);
      } catch {
        state.textContent = '暂时无法读取订单';
        const retry = node('button', '重试');
        retry.type = 'button';
        retry.className = 'action';
        retry.addEventListener('click', load);
        list.append(retry);
      }
    }
    load();
  }

  let route;
  let model = 'P5';
  let navTab;
  let isRoot;
  let gesture;

  function configuratorLink(screen, from) {
    const url = new URL('./configurator/', location.href);
    url.searchParams.set('from', from);
    if (from !== 'profile') url.searchParams.set('model', model);
    url.hash = screen;
    return url;
  }

  function navigate(address) {
    if (!tabs.openInShell?.(address)) location.assign(address);
  }

  function isBrowsing() {
    return (tabs.modelMode?.() ?? tabs.startupMode?.()) === 'browse';
  }

  function updateModelMode(shadow) {
    const landing = shadow?.querySelector('.is-landing');
    if (!landing) return;
    const browsing = isBrowsing();
    landing.classList.toggle('is-browsing',browsing);
    const actions = landing.querySelector('.model-actions');
    let upgrade = actions.querySelector('.browse-enter');
    if (browsing && !upgrade) {
      upgrade = Object.assign(document.createElement('button'),{
        type:'button', className:'browse-enter', textContent:'进入完整模式',
      });
      upgrade.dataset.action = 'open-full-mode';
      actions.append(upgrade);
    }
    for (const action of actions.children) {
      if (!action.classList.contains('model-gift-entry')) action.hidden = action === upgrade ? !browsing : browsing;
    }
    const explore = landing.querySelector('.hero-explore');
    if (explore) explore.hidden = browsing;
    for (const chip of landing.querySelectorAll('.model-chip')) {
      chip.hidden = browsing && !videoModelIds.includes(chip.dataset.model);
    }
  }

  function showModelPhoto(button) {
    const thumb = button.querySelector('img');
    const dialog = document.createElement('dialog');
    dialog.className = 'v3-photo-dialog';
    dialog.setAttribute('aria-label', thumb.alt);
    dialog.innerHTML = '<header><strong></strong><button type="button">关闭</button></header>';
    dialog.querySelector('strong').textContent = thumb.alt;
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    const image = new Image();
    image.className = 'intro-photo-large';
    image.src = thumb.src;
    image.alt = thumb.alt;
    dialog.append(image);
    dialog.addEventListener('close', () => dialog.remove(), { once:true });
    button.getRootNode().append(dialog);
    dialog.showModal();
  }

  function handleV3Entry(event) {
    const control = event.target.closest('[data-model], [data-go], [data-action]');
    if (!control) return;
    if (Object.hasOwn(models, control.dataset.model)) {
      chooseModel(control.dataset.model, event.detail === 0);
      return;
    }
    if (control.dataset.action === 'theme') {
      changeTheme(theme.isDark() ? 'light' : 'dark');
      return;
    }
    if (control.dataset.action === 'open-full-mode') {
      tabs.openFullMode?.();
      return;
    }
    if (control.dataset.action === 'virtual' && route === 'models') {
      window.PXIDVehicleDashboard.resetVirtual(model);
      navigate('#virtual/' + model);
      return;
    }
    if (control.dataset.action === 'scan-choice') {
      navigate(route === 'profile' ? '#profile/scan' : '#service/bind/' + model);
      return;
    }
    if (route === 'model') {
      const { action, value } = control.dataset;
      if (action === 'back') {
        if (history.state?.pxidAppBack) history.back();
        else if (!tabs.returnToShell?.()) navigate('#models/' + model);
        return;
      }
      if (action === 'intro-section') {
        const shadow = control.getRootNode();
        const section = shadow.getElementById(value);
        section.querySelector('h2').focus({ preventScroll:true });
        window.scrollBy({
          top: section.getBoundingClientRect().top - shadow.querySelector('.intro-head').offsetHeight - 14,
          behavior: reducedMotion.matches ? 'instant' : 'smooth',
        });
        return;
      }
      if (action === 'intro-photo') {
        showModelPhoto(control);
        return;
      }
      if (control.dataset.go === 'guide-detail' && Object.hasOwn(guides, value)) {
        navigate('#service/guide-' + value);
        return;
      }
    }
    const article = control.dataset.go;
    if (route === 'profile' && article === 'vehicle-detail') {
      navigate('#profile/vehicles/' + encodeURIComponent(control.dataset.vehicleId));
      return;
    }
    if (article === 'bind') {
      navigate(route === 'profile' ? '#profile/bind' : '#service/bind/' + model);
      return;
    }
    if (article === 'config-models' && (route === 'model' || route === 'models')) {
      navigate(configuratorLink('config-models/' + model, route === 'model' ? 'detail' : 'models'));
      return;
    }
    if (article === 'detail' && Object.hasOwn(models, control.dataset.value)) {
      navigate('#model/' + control.dataset.value);
      return;
    }
    if (route === 'profile' && article === 'orders') {
      navigate('#profile/orders');
      return;
    }
    if (route === 'profile' && article === 'config-done') {
      navigate(configuratorLink('config-done', 'profile'));
      return;
    }
    if (Object.hasOwn(v3Links, article)) {
      const address = '#service/' + v3Links[article];
      if (route === 'service' && (article === 'manual' || article === 'maintenance')) location.hash = address;
      else navigate(address);
      return;
    }
    if (memberPages.has(article)) navigate((route === 'profile' ? '#profile/' : '#service/') + article);
  }

  function mountV3Screen(view) {
    const host = document.createElement('div');
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = v3Source.css + v3FrameStyles;
    const frame = document.createElement('div');
    frame.className = 'v3-experience';
    frame.dataset.mode = 'app';
    frame.dataset.view = view;
    const markup = view === 'models' ? v3Source.modelScreens[model]
      : view === 'detail' ? window.PXIDV3ModelDetails[model] : v3Source.screens[view];
    frame.innerHTML = `<div class="device" id="device" data-page="${view}">
      <div class="screen" id="screen">${markup}</div>
    </div>`;
    syncThemeImages(frame);
    if (view === 'models') frame.querySelector('[data-action="hero-video"]')?.remove();
    shadow.append(style, frame);
    if (view === 'detail') {
      const footer = frame.querySelector('.intro-footer');
      footer.classList.add('v3-intro-footer');
      shadow.append(footer);
    }
    shadow.addEventListener('click', handleV3Entry);
    page.replaceChildren(host);
    if (view === 'models') {
      updateModelMode(shadow);
      syncModelVideo(shadow);
      memberPages.mountModelGift(page,frame.querySelector('.model-actions'),icon,()=>navigate('#service/bind/' + model));
    }
    if (view === 'profile') {
      const toggle = shadow.querySelector('.profile-tools [data-go="settings"]');
      delete toggle.dataset.go;
      toggle.dataset.action = 'theme';
      toggle.setAttribute('role','switch');
      toggle.setAttribute('aria-label','夜间模式');
      updateThemeControl(toggle);
      shadow.querySelector('.profile-tools .head-actions').insertAdjacentHTML('beforeend',`
        <button type="button" class="icon-button" aria-label="设置" title="设置" data-go="settings">${icon('gear','icon')}</button>`);
      const carImage = shadow.querySelector('.profile-car img');
      carImage.dataset.placeholderSrc = carImage.getAttribute('src');
      carImage.dataset.placeholderAlt = carImage.alt;
      carImage.dataset.cutout = '';
      carImage.src = window.PXIDVehicleDashboard.cutout('P2');
      const links = shadow.querySelector('.profile-support .link-list');
      links.parentElement.setAttribute('aria-label','更多功能');
      links.insertAdjacentHTML('afterbegin', [['我的收藏','favorites','star'],['收货地址','address','pin']].map(([label,key,glyph])=>
        `<button class="row" data-go="${key}" type="button">${icon(glyph,'icon')}
        <span class="row-label"><strong>${label}</strong></span>${icon('next','icon sm chevron')}</button>`).join(''));
      shadow.querySelector('.profile-stats [data-go="config-done"] strong').textContent = '—';
      refreshProfile(shadow);
    }
  }

  function updateThemeControl(toggle) {
    if (!toggle) return;
    const dark = theme.isDark();
    toggle.setAttribute('aria-checked',String(dark));
    toggle.title = dark ? '切换到日间模式' : '切换到夜间模式';
    toggle.innerHTML = icon(dark ? 'sun' : 'moon','icon');
  }

  function syncThemeImages(screen) {
    if (!screen) return;
    const dark = theme.isDark();
    for (const image of screen.querySelectorAll('img[data-dark-src]')) {
      image.dataset.lightSrc ??= image.getAttribute('src');
      const source = dark ? image.dataset.darkSrc : image.dataset.lightSrc;
      if (image.getAttribute('src') !== source) image.setAttribute('src',source);
    }
  }

  async function changeTheme(mode, sync = () => {}) {
    const surface = window.frameElement?.ownerDocument || document;
    const root = surface.documentElement;
    const outerTheme = surface.defaultView.PXIDTheme;
    if (root.hasAttribute('data-pxid-theme-transition')) {
      sync();
      return;
    }
    const dark = mode === 'dark';
    const apply = () => {
      if (theme.isDark() !== dark) theme.toggle();
      if (outerTheme && outerTheme.isDark() !== dark) outerTheme.toggle();
      sync();
    };
    if (reducedMotion.matches || surface.hidden || theme.isDark() === dark) {
      apply();
      return;
    }

    const marker = surface.createElement('div');
    marker.className = 'pxid-theme-marker';
    marker.dataset.themeTarget = mode;
    marker.setAttribute('aria-hidden','true');
    marker.innerHTML = icon(dark ? 'moon' : 'sun');
    let fade;
    try {
      if (surface.startViewTransition) {
        root.dataset.pxidThemeTransition = 'snapshot';
        const transition = surface.startViewTransition(() => {
          apply();
          surface.body.append(marker);
        });
        transition.ready.catch(() => {});
        await transition.finished;
      } else {
        fade = surface.createElement('div');
        fade.className = 'pxid-theme-fade';
        fade.dataset.themeTarget = mode;
        fade.setAttribute('aria-hidden','true');
        root.dataset.pxidThemeTransition = 'fallback';
        surface.body.append(fade,marker);
        const easing = 'cubic-bezier(.45, 0, .22, 1)';
        await fade.animate([{opacity:0},{opacity:1}],{duration:190,easing,fill:'forwards'}).finished;
        apply();
        await fade.animate([{opacity:1},{opacity:0}],{duration:310,easing,fill:'forwards'}).finished;
      }
    } catch {
      apply();
    } finally {
      fade?.remove();
      marker.remove();
      root.removeAttribute('data-pxid-theme-transition');
    }
  }

  function refreshProfile(shadow) {
    const count = shadow.querySelector('.profile-stats [data-go="config-done"] strong');
    window.PXIDConfigurations.list().then(plans => { count.textContent = String(plans.length); }).catch(() => {});
    window.PXIDMember.read().then(member => {
      if (!shadow.host.isConnected) return;
      shadow.querySelector('.profile-stats [data-go="bookings"] strong').textContent = String(member.records.filter(record=>record.kind === 'booking').length);
      shadow.querySelector('.profile-stats [data-go="points"] strong').textContent = String(member.points);
      const vehicles = member.records.filter(record => record.kind === 'vehicle');
      shadow.querySelector('.profile-stats [data-go="vehicles"] strong').textContent = String(vehicles.length);
      const car = shadow.querySelector('.profile-car');
      const boundVehicle = vehicles[0];
      updateOwnerTab(Boolean(member.account),boundVehicle?.id);
      const ownerArt = window.PXIDVehicleDashboard;
      const name = boundVehicle && ownerArt.nameOf(boundVehicle.model);
      car.dataset.go = boundVehicle ? 'vehicle-detail' : 'bind';
      car.dataset.vehicleId = boundVehicle?.id || '';
      car.querySelector('strong').textContent = name || '绑定车辆';
      car.querySelector('small').textContent = boundVehicle ? '已绑定演示车辆' : '绑定后查看状态和骑行记录';
      const image = car.querySelector('img');
      const cutout = ownerArt.cutout(boundVehicle?.model || 'P2');
      const fallback = boundVehicle ? ownerArt.photo(boundVehicle.model) : image.dataset.placeholderSrc;
      image.onerror = () => {
        image.onerror = null;
        image.removeAttribute('data-cutout');
        image.src = fallback;
      };
      image.toggleAttribute('data-cutout',Boolean(cutout));
      image.src = cutout || fallback;
      image.alt = name || image.dataset.placeholderAlt;
      const identity = shadow.querySelector('.profile-identity');
      identity.querySelector('strong').textContent = member.nickname || member.account || '登录';
      identity.querySelector('small').textContent = member.account ? '个人资料与账号' : '登录后同步个人记录';
      identity.dataset.go = member.account ? 'account' : 'login';
    }).catch(() => {});
  }

  function syncNavigation() {
    navigation.hidden = !isRoot || tabs.isNative();
    const overlaidServiceTabs = isRoot && route === 'service' && window.frameElement?.hasAttribute('data-pxid-fixed-tabs');
    document.body.classList.toggle('has-app-navigation', !navigation.hidden || Boolean(overlaidServiceTabs));
  }

  function updateOwnerTab(signedIn,vehicleId) {
    tabs.setOwnerLabel?.(navigation,signedIn);
    tabs.ownerChanged?.(signedIn,vehicleId);
  }

  function syncModelVideo(shadow) {
    const player = shadow?.querySelector('.model-stage video');
    if (!player) return;
    const isVisible = () => !reducedMotion.matches && (tabs.foreground?.() ?? !document.hidden);
    if (!isVisible()) player.pause();
    else if (player.dataset.src) void window.PXIDPlayCoverVideo(player,isVisible);
    else player.play().catch(() => {});
  }

  function render() {
    const [view, value = '', item = '', ...extra] = location.hash.replace(/^#\/?/, '').split('/');
    if (view === 'profile' && value === 'configurations') {
      location.replace(configuratorLink('config-done', 'profile'));
      return;
    }
    const article = view === 'service' && value ? serviceDetail(value,item) : null;
    const showOrders = view === 'profile' && value === 'orders';
    const showOwnerTab = view === 'owner';
    const virtual = view === 'virtual' && Object.hasOwn(models, value);
    const showMember = virtual || (['service','profile'].includes(view) && memberPages.has(value));
    route = ['model','virtual'].includes(view) && Object.hasOwn(models, value) ? view
      : view === 'service' || view === 'profile' || showOwnerTab ? view : 'models';
    if (['models','model','virtual'].includes(route) && Object.hasOwn(models, value)) model = value;
    if (route === 'models' && isBrowsing() && !videoModelIds.includes(model)) {
      model = 'P5';
      history.replaceState(history.state,'','#models/P5');
      tabs.routeChanged?.();
    }
    isRoot = route !== 'model' && !article && !showOrders && !showMember;
    if (isRoot && tabs.launch?.(route === 'models' && Object.hasOwn(models,value) ? route + '/' + model : route)) return;
    const selection = route === 'models' || showOwnerTab ? 'vehicle' : route;
    if (isRoot && navTab !== selection) {
      navTab = selection;
      tabs.fill(navigation, navTab, true);
    }
    document.body.dataset.view = isRoot ? route : 'detail';
    if (showOwnerTab) {
      memberPages.mountOwnerTab(page,heading,icon,(signedIn,vehicleId) => {
        updateOwnerTab(signedIn,vehicleId);
        if (signedIn) return;
        history.replaceState(history.state,'','#models/' + model);
        render();
        tabs.routeChanged?.();
      });
    } else if (showOrders) mountOrders();
    else if (showMember) memberPages.mount(page,view,value,item,model,heading,icon,extra,changeTheme);
    else if (route === 'model') mountV3Screen('detail');
    else if (isRoot) mountV3Screen(route);
    else {
      page.innerHTML = article;
      if (value === 'maintenance') bindMaintenance(item,extra[0]);
    }
    if (!showMember && !showOwnerTab) document.title = (article ? page.querySelector('h1').textContent
      : showOrders ? '我的订单' : route === 'profile' ? '我的' : route === 'service' ? '服务' : models[model].name) + ' · 品向智行';
    syncNavigation();
  }

  function chooseModel(id, moveFocus = false) {
    if (id === model || (isBrowsing() && !videoModelIds.includes(id))) return;
    history.replaceState(history.state, '', '#models/' + id);
    render();
    tabs.routeChanged?.();
    if (moveFocus) page.firstElementChild?.shadowRoot?.querySelector('[aria-pressed="true"][data-model]')?.focus({ preventScroll: true });
  }

  function stepModel(offset, moveFocus) {
    const choices = isBrowsing() ? videoModelIds : modelIds;
    const index = choices.indexOf(model);
    chooseModel(choices[(index + offset + choices.length) % choices.length], moveFocus);
  }

  page.addEventListener('click', event => {
    const manualModel = event.target.closest('button[data-manual-model]');
    if (manualModel && manualModel.getAttribute('aria-pressed') !== 'true') {
      const selectedModel = manualModel.dataset.manualModel;
      page.querySelector('.manual-model[aria-pressed="true"]').setAttribute('aria-pressed','false');
      manualModel.setAttribute('aria-pressed','true');
      page.querySelector('.manual-resources').innerHTML = manualResources(selectedModel);
      history.replaceState(history.state,'','#service/manual/' + selectedModel);
      tabs.routeChanged?.();
      return;
    }
    const back = event.target.closest('.page-back:not([data-local-back])');
    if (!back) return;
    if (history.state?.pxidAppBack) {
      event.preventDefault();
      history.back();
    } else if (tabs.returnToShell?.()) event.preventDefault();
  });

  page.addEventListener('keydown', event => {
    if (!event.composedPath()[0].matches?.('button[data-model]')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stepModel(event.key === 'ArrowLeft' ? -1 : 1, true);
  });

  page.addEventListener('pointerdown', event => {
    const target = event.composedPath()[0];
    if (event.pointerType !== 'touch' || !target.closest?.('.model-stage') || target.closest('a,button')) return;
    gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  page.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) stepModel(dx < 0 ? 1 : -1, false);
  });
  page.addEventListener('pointercancel', () => { gesture = null; });

  const serviceMotionPages = { manual:1, maintenance:1, 'guide-P2':2, 'guide-P4':2, booking:2 };
  const serviceHomeHash = /^#\/?service$/;
  let serviceTransition;
  let serviceScrollTop = 0;

  function serviceMotionLevel(hash) {
    const [view, detail] = hash.replace(/^#\/?/, '').split('/');
    return view === 'service' ? serviceMotionPages[detail] || 0 : 0;
  }

  function renderHash(hash, scrollTop) {
    if (location.hash !== hash) return;
    if (!history.state?.pxidAppPage) history.replaceState({ pxidAppPage: true, pxidAppBack: true }, '');
    render();
    window.scrollTo(0, scrollTop);
    if (!isRoot) page.querySelector('h1')?.focus({ preventScroll: true });
  }

  window.addEventListener('hashchange', event => {
    const hash = location.hash;
    if (event.newURL && new URL(event.newURL).hash !== hash) return;
    const oldHash = event.oldURL ? new URL(event.oldURL).hash : hash;
    const oldLevel = serviceMotionLevel(oldHash);
    const newLevel = serviceMotionLevel(hash);
    const root = document.documentElement;
    if (newLevel === 1 && serviceHomeHash.test(oldHash)) serviceScrollTop = window.scrollY;
    const scrollTop = oldLevel === 1 && serviceHomeHash.test(hash) ? serviceScrollTop : 0;
    if (serviceTransition) {
      serviceTransition.skipTransition();
      serviceTransition = null;
      delete root.dataset.pxidServiceMotion;
    }
    const shouldAnimate = oldLevel !== newLevel && (oldLevel === 1 || newLevel === 1) &&
      !reducedMotion.matches && !document.hidden && !root.hasAttribute('data-pxid-theme-transition');
    if (!shouldAnimate) {
      renderHash(hash,scrollTop);
      return;
    }
    const forward = newLevel > oldLevel;
    if (!document.startViewTransition) {
      renderHash(hash,scrollTop);
      const area = page.querySelector('.detail-body') || page.firstElementChild;
      if (area) {
        area.dataset.pxidServiceEnter = forward ? 'forward' : 'back';
        area.addEventListener('animationend',() => delete area.dataset.pxidServiceEnter,{ once:true });
      }
      return;
    }
    root.dataset.pxidServiceMotion = forward ? 'forward' : 'back';
    const transition = document.startViewTransition(() => renderHash(hash,scrollTop));
    serviceTransition = transition;
    transition.ready.catch(() => {});
    const cleanup = () => {
      if (serviceTransition !== transition) return;
      serviceTransition = null;
      delete root.dataset.pxidServiceMotion;
    };
    transition.finished.then(cleanup,cleanup);
  });
  window.addEventListener('pxid-themechange', () => {
    const shadow = page.firstElementChild?.shadowRoot;
    updateThemeControl(shadow?.querySelector('[data-action="theme"]'));
    syncThemeImages(shadow);
  });
  window.addEventListener('pxid-startup-mode', () => {
    if (route === 'models') updateModelMode(page.firstElementChild?.shadowRoot);
  });
  const updateVideo = () => syncModelVideo(page.firstElementChild?.shadowRoot);
  const showVehicleReminder = () => page.querySelector('.vehicle-dashboard')?.dispatchEvent(new Event('pxid-vehicle-visible'));
  reducedMotion.addEventListener('change', updateVideo);
  document.addEventListener('visibilitychange', updateVideo);
  document.addEventListener('visibilitychange', showVehicleReminder);
  window.addEventListener('pxid-owner-change', () => { if (route === 'owner') render(); });
  window.addEventListener('pxid-tab-visibility', () => {
    const shadow = page.firstElementChild?.shadowRoot;
    syncModelVideo(shadow);
    showVehicleReminder();
    if (isRoot && route === 'profile' && shadow && (tabs.foreground?.() ?? !document.hidden)) refreshProfile(shadow);
  });

  if (!history.state?.pxidAppPage) history.replaceState({ pxidAppPage: true }, '');
  render();
  tabs.watchHost(syncNavigation);
})();
