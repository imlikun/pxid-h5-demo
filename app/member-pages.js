(() => {
  'use strict';

  const { stores, models, bookingServices, feedbackCategories } = window.PXIDMemberData;
  const { list:activities, anniversary } = window.PXIDActivities;
  const api = window.PXIDMember;
  const renewals = window.PXIDDemoRenewals;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const action = (label, href, primary = false) => `<a class="action${primary ? ' action-dark' : ''}" href="${href}">${label}</a>`;
  const links = items => `<ul class="item-list">${items.map(([label, href]) => `<li><a class="item-row" href="${href}"><span>${label}</span><span aria-hidden="true">›</span></a></li>`).join('')}</ul>`;
  const options = items => items.map(([id,label]) => `<option value="${escape(id)}">${escape(label)}</option>`).join('');
  const formsHint = '记录保存在本 H5，示例门店供选择时段。';
  const welcomeGiftImage = './media/vehicle-welcome-gift.webp';
  const date = new Intl.DateTimeFormat('zh-CN',{dateStyle:'medium',timeStyle:'short'});
  const definitions = {
    booking:{ title:'我的预约', empty:'还没有预约记录', add:'预约保养', href:'#service/booking', status:'已登记 · 待确认' },
    feedback:{ title:'反馈记录', empty:'还没有反馈', add:'提交意见反馈', href:'#service/feedback', status:'已记录' },
    repair:{ title:'我的工单', empty:'还没有维修工单', add:'登记维修问题', href:'#service/repair', status:'已登记 · 待处理' },
    activity:{ title:'我的活动', empty:'还没有活动报名', add:'查看活动', href:'../activity.html', status:'已登记' },
  };
  const labels = {
    bookings:'booking', 'feedback-log':'feedback', 'work-orders':'repair', activities:'activity',
  };
  const staticPages = {
    'customer-service':['在线客服','品向在线客服',[
      ['常见问题','#service/faq'],['提交意见反馈','#service/feedback'],['反馈记录','#profile/feedback-log'],['我的工单','#profile/work-orders'],
    ]],
    help:['联系与帮助','',[
      ['在线客服','#service/customer-service'],['常见问题','#service/faq'],['用车指南','#service/guide'],['意见反馈','#service/feedback'],
    ]],
    scan:['扫码','',[
      ['绑定车辆','#profile/bind'],['扫码参加活动','#profile/activity-scan'],
    ]],
  };
  const personalTitles = {
    points:'签到积分',messages:'消息通知',settings:'设置',account:'个人资料与账号',
    'account-security':'账号与安全',about:'关于品向智行',
  };
  const profileSettings = [['关于品向智行','#profile/about'],['联系与帮助','#service/help']];
  const messagePreferencesKey = 'pxid-h5-message-preferences';
  const messageGroups = {vehicle:'vehicle',booking:'service',feedback:'service',repair:'service',activity:'activity'};
  const messageLabels = {vehicle:'车辆提醒',service:'服务进度',activity:'活动消息'};
  const privacyPolicy = 'https://www.pxidiot.com/Listing_compliance_files/pxidiot_toc_app_%E9%9A%90%E7%A7%81%E6%94%BF%E7%AD%96.html';
  const planDate = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
  const benefitDate = new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',timeZone:'UTC'});

  function outer(page, title, back, heading, content) {
    document.title = title + ' · 品向智行';
    page.innerHTML = heading(title, back) + `<section class="detail-body member-content">${content}</section>`;
    return page.querySelector('.member-content');
  }

  function showState(root, message) {
    root.innerHTML = `<p class="member-state" role="status">${message}</p>`;
  }

  async function loadMember(root, onLoad, read = api.read) {
    showState(root, '正在读取记录…');
    try {
      const data = await read();
      if (root.isConnected) onLoad(data);
    } catch {
      if (!root.isConnected) return;
      showState(root, '暂时无法读取记录');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'action';
      retry.textContent = '重试';
      retry.onclick = () => loadMember(root, onLoad, read);
      root.append(retry);
    }
  }

  function bindForm(form, kind, after, collect = () => ({})) {
    const submit = form.querySelector('[type=submit]');
    const state = form.querySelector('.member-state');
    let request;

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const fields = { ...Object.fromEntries(new FormData(form)), ...collect() };
      const signature = JSON.stringify(fields);
      if (request?.signature !== signature) request = { signature, key:api.requestKey() };
      const inputs = Array.from(form.elements).filter(input=>!input.disabled);
      inputs.forEach(input=>{ input.disabled = true; });
      state.textContent = '正在保存…';
      try {
        const saved = await api.submit(kind, fields, request.key);
        if (form.isConnected) after(saved);
      } catch (error) {
        if (form.isConnected) state.textContent = error.name === 'AbortError' ? '保存超时，请重试' : error.message;
      } finally {
        if (form.isConnected) inputs.forEach(input=>{ input.disabled = false; });
      }
    });
  }

  function openWelcomeGift(root, icon, {canClaim = true, onBind, onDismiss, entry} = {}) {
    const currentYear = Number(new Intl.DateTimeFormat('en',{year:'numeric',timeZone:'Asia/Shanghai'}).format(Date.now()));
    const years = Array.from({length:currentYear - 1899}, (_, index)=>currentYear - index);
    const dialog = document.createElement('dialog');
    dialog.className = 'welcome-gift';
    dialog.setAttribute('aria-label','绑车欢迎礼');
    dialog.innerHTML = `<div class="welcome-gift__body">
      <button type="button" class="welcome-gift__close" data-gift-close aria-label="关闭欢迎礼">${icon('close')}</button>
      <div class="welcome-gift__steps">
        <section class="welcome-gift__step" data-gift-step="invite">
          <div class="welcome-gift__intro"><h2 tabindex="-1">你的绑车欢迎礼</h2><p>${canClaim ? '首次绑定车辆可领，每个账号限一次。' : '首次成功绑定车辆后可领取。'}</p></div>
          <div class="welcome-gift__preview"><img src="${welcomeGiftImage}" width="640" height="640" alt="" decoding="async"></div>
          <div class="welcome-gift__actions">
            <button type="button" class="action action-dark" data-gift-next>${canClaim ? '打开欢迎礼' : '去绑定车辆'}</button>
            <button type="button" class="action welcome-gift__later" data-gift-close>稍后领取</button>
          </div>
        </section>
        <section class="welcome-gift__step" data-gift-step="profile" hidden>
          <div class="welcome-gift__intro"><h2 tabindex="-1">完善用车资料</h2><p>资料选填，你也可以直接领取。</p></div>
          <form class="member-form">
            <div class="welcome-gift__fields">
              <label>性别<select name="gender"><option value="">暂不填写</option><option value="male">男</option><option value="female">女</option></select></label>
              <label>出生年份<select name="birthYear"><option value="">暂不填写</option>${years.map(year=>`<option value="${year}">${year} 年</option>`).join('')}</select></label>
            </div>
            <p class="member-state" role="status"></p>
            <button type="submit" class="action action-dark">领取欢迎礼</button>
          </form>
        </section>
        <section class="welcome-gift__step" data-gift-step="reward" hidden>
          <div class="welcome-gift__intro"><h2 tabindex="-1">欢迎礼已到账</h2><p>错过昨天的签到时，可用补签卡补上。</p></div>
          <div class="welcome-gift__ticket">
            <div class="welcome-gift__ticket-copy"><img src="./media/logo-white.svg" alt="" width="48" height="12"><strong>补签卡</strong></div>
            <div class="welcome-gift__ticket-amount">${icon('calendar')}<span data-gift-quantity></span></div>
          </div>
          <button type="button" class="action action-dark" data-gift-finish>去签到积分</button>
        </section>
      </div>
    </div>`;
    const steps = dialog.querySelector('.welcome-gift__steps');
    const form = dialog.querySelector('form');
    const submit = form.querySelector('[type=submit]');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let claimed = false;

    function showStep(step) {
      const start = steps.offsetHeight;
      steps.getAnimations().forEach(animation=>animation.cancel());
      steps.querySelector('[data-gift-step]:not([hidden])').hidden = true;
      const active = steps.querySelector(`[data-gift-step="${step}"]`);
      active.hidden = false;
      if (!reducedMotion.matches) {
        const height = steps.offsetHeight;
        steps.animate([{height:start+'px',overflow:'clip'},{height:height+'px',overflow:'clip'}],
          {duration:255,easing:'cubic-bezier(.22,.75,.22,1)'});
        active.animate([{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0'}],
          {duration:205,easing:'ease-out'});
      }
      active.querySelector('h2').focus({preventScroll:true});
    }

    function close(after = onDismiss) {
      if (submit.disabled || !dialog.open || dialog.hasAttribute('data-closing')) return;
      dialog.dataset.closing = '';
      const finish = () => { dialog.close(); after?.(); };
      if (reducedMotion.matches) {
        finish();
      } else {
        dialog.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(calc(100% + 24px))',opacity:0}],
          {duration:185,easing:'cubic-bezier(.4,0,.8,.2)',fill:'forwards'}).finished.then(finish,finish);
      }
    }

    dialog.addEventListener('close',()=>{
      dialog.remove();
      if (claimed) entry?.remove();
    });
    dialog.addEventListener('cancel',event=>{ event.preventDefault(); close(); });
    dialog.addEventListener('click',event=>{ if (event.target === dialog) close(); });
    dialog.querySelectorAll('[data-gift-close]').forEach(button=>{ button.onclick = () => close(); });
    dialog.querySelector('[data-gift-next]').onclick = () => canClaim ? showStep('profile') : close(onBind);
    dialog.querySelector('[data-gift-finish]').onclick = () => close(()=>{ location.hash = '#profile/points'; });
    bindForm(form,'welcome-gift',result=>{
      claimed = true;
      dialog.querySelector('[data-gift-quantity]').textContent = '×' + result.rewardCards;
      showStep('reward');
    });
    root.append(dialog);
    dialog.showModal();
    steps.querySelector('h2').focus({preventScroll:true});
  }

  function giftShortcut(root, icon, options) {
    const entry = document.createElement('button');
    entry.type = 'button';
    entry.dataset.giftOpen = '';
    entry.innerHTML = `<img src="${welcomeGiftImage}" alt="" width="26" height="26"><span>绑车欢迎礼</span>${icon('next')}`;
    entry.onclick = () => openWelcomeGift(root,icon,{...options,entry});
    return entry;
  }

  async function mountModelGift(root, actions, icon, onBind) {
    const data = await api.read().catch(()=>null);
    const gift = data?.welcomeGift;
    if (!actions.isConnected || !gift || gift.claimed) return;
    const entry = giftShortcut(root,icon,{canClaim:gift.canClaim,onBind});
    entry.className = 'model-gift-entry';
    actions.prepend(entry);
  }

  async function compressImage(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d',{alpha:false});
      for (const [size, quality] of [[1200,.75],[900,.66],[620,.59],[420,.58]]) {
        const ratio = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
        context.fillStyle = '#fff';
        context.fillRect(0,0,canvas.width,canvas.height);
        context.drawImage(image,0,0,canvas.width,canvas.height);
        const encoded = canvas.toDataURL('image/jpeg',quality);
        if (encoded.length < 190_000) return encoded;
      }
      throw new Error('图片过大，请重新选择');
    } finally { URL.revokeObjectURL(url); }
  }

  function bindAttachments(form, images) {
    const input = form.querySelector('input[type=file]');
    const help = form.querySelector('.member-attachment-status');
    const strip = form.querySelector('.member-attachments');
    const submit = form.querySelector('[type=submit]');
    input.onchange = async () => {
      const chosen = Array.from(input.files).slice(0,3-images.length);
      const overflow = input.files.length > chosen.length;
      input.disabled = true;
      submit.disabled = true;
      let failed = false;
      for (const file of chosen) {
        try {
          const ref = await compressImage(file);
          images.push(ref);
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'member-thumb';
          item.setAttribute('aria-label','移除图片');
          const picture = new Image();
          picture.src = ref;
          picture.alt = '反馈图片';
          item.append(picture);
          item.onclick = () => { images.splice(images.indexOf(ref),1); item.remove(); };
          strip.append(item);
        } catch { failed = true; }
      }
      input.value = '';
      help.textContent = failed ? '有图片无法读取，请重新选择' : overflow ? '每条反馈最多添加 3 张图片' : '';
      input.disabled = false;
      submit.disabled = false;
    };
  }

  function openForm(page, type, preferredStore, model, back, heading) {
    const isBooking = type === 'trial';
    const kind = isBooking ? 'booking' : type;
    const service = 'trial';
    const title = isBooking ? bookingServices[service] : type === 'repair' ? '登记维修问题' : '意见反馈';
    let fields = `<label>车型<select name="model" aria-label="车型" ${kind === 'feedback' ? '' : 'required'}>${options([
      ...(kind === 'feedback' ? [['','请选择车型']] : []),...models.map(id=>[id,id]),
    ])}</select></label>`;
    if (isBooking) {
      fields = `<p>${formsHint}</p><label>门店<select name="store" aria-label="门店">${options(Object.entries(stores).map(([id,item])=>[id,item.label]))}</select></label>
        <label>期望到店时段<select name="slot" aria-label="期望到店时段" required></select></label>${fields}`;
    } else {
      if (kind === 'feedback') fields = `<label>反馈类型<select name="category">${options(feedbackCategories.map(label=>[label,label]))}</select></label>${fields}`;
      fields += '<label>问题描述<textarea name="description" rows="5" maxlength="500" required placeholder="请描述遇到的问题"></textarea></label>';
      if (kind === 'feedback') fields += '<label>添加图片（最多 3 张）<input type="file" accept="image/*" multiple></label><p class="member-attachment-status" role="status"></p><div class="member-attachments"></div>';
    }
    const root = outer(page,title,back,heading,`<form class="member-form">${fields}
      <p class="member-state" role="status"></p><button class="action action-dark" type="submit">${isBooking ? '提交预约' : '提交'}</button>
    </form>`);
    const form = root.querySelector('form');
    if (kind !== 'feedback' || (model && models.includes(model))) form.elements.model.value = type === 'trial' ? 'P6' : models.includes(model) ? model : 'P5';
    if (isBooking) {
      const store = form.elements.store;
      if (Object.hasOwn(stores,preferredStore)) store.value = preferredStore;
      const drawSlots = () => { form.elements.slot.innerHTML = options(stores[store.value].slots.map(slot=>[slot,slot])); };
      drawSlots();
      store.onchange = drawSlots;
    }
    const images = [];
    if (kind === 'feedback') bindAttachments(form,images);
    const destination = isBooking ? 'bookings' : kind === 'feedback' ? 'feedback-log' : 'work-orders';
    bindForm(form,kind,result => { location.hash = 'profile/' + destination + '/' + result.record.id; }, () =>
      isBooking ? { service } : kind === 'feedback' ? { images } : {});
  }

  function storeMap(label, preview = false) {
    return `<figure class="service-store__map">
      <div class="service-store__map-viewport" data-store-map
        ${preview ? 'aria-hidden="true"' : `role="region" aria-label="${escape(label)}的地图"`}></div>
      <p class="service-store__map-state" data-store-map-state role="status">正在加载地图</p>
      ${preview ? `<button type="button" class="service-store__map-open" data-store-map-open
        aria-label="查看${escape(label)}地图" aria-haspopup="dialog" aria-controls="service-store-map-dialog">查看地图</button>` : ''}
      <figcaption><span>淮安 · 演示点位</span>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></figcaption>
    </figure>`;
  }

  function storeCard(key, icon) {
    const store = stores[key];
    return `<article class="service-store" data-store="${key}" aria-labelledby="service-store-${key}">
      <header class="service-store__header"><div><h2 id="service-store-${key}">${store.label}</h2><p>${store.area}</p></div>
        <span class="service-store__distance" aria-label="示例距离 ${store.distance}">${icon('pin')}${store.distance}</span>
      </header>
      ${storeMap(store.label,true)}
      <div class="service-store__availability"><h3>${icon('calendar')}可约时段</h3>
        <div class="service-store__slots">${store.slots.map(slot => {
          const [day, hour] = slot.split(' ');
          return `<button type="button" class="service-store__slot" data-slot="${slot}"
            aria-label="${store.label} ${slot}，预约保养"><span>${day}</span><strong>${hour}</strong></button>`;
        }).join('')}</div>
      </div>
    </article>`;
  }

  function bindStoreMaps(root, icon) {
    const dialog = root.querySelector('.service-store-map-dialog');
    const mapBody = dialog.querySelector('.service-store-map-dialog__body');
    const maps = new Map();
    const source = window.PXIDMap;

    async function draw(viewport, store, interactive) {
      const state = viewport.parentElement.querySelector('[data-store-map-state]');
      const L = await source.load().catch(()=>null);
      if (!viewport.isConnected) return;
      if (!L) {
        state.textContent = '地图暂时无法加载';
        return;
      }
      const map = L.map(viewport,{
        zoomControl:false,attributionControl:false,zoomAnimation:false,minZoom:4,maxZoom:19,
        dragging:interactive,touchZoom:interactive,doubleClickZoom:interactive,
        scrollWheelZoom:false,boxZoom:interactive,keyboard:interactive,
      }).setView(store.coordinates,interactive ? 16 : 15);
      maps.set(viewport,map);
      let loaded = false;
      let failed = false;
      source.streetTiles(L).on('loading',()=>{ loaded = failed = false; })
        .on('tileload',()=>{ loaded = true; state.hidden = true; })
        .on('tileerror',()=>{ failed = true; })
        .on('load',()=>{
          state.textContent = '在线地图暂时无法加载';
          state.hidden = loaded || !failed;
        }).addTo(map);
      const pin = L.divIcon({className:'service-store__pin',html:icon('pin'),iconSize:[30,30]});
      L.marker(store.coordinates,{icon:pin,interactive:false,keyboard:false}).addTo(map);
      if (interactive) L.control.zoom({position:'topright',zoomInTitle:'放大地图',zoomOutTitle:'缩小地图'}).addTo(map);
    }

    const visible = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        if (!isIntersecting || !target.isConnected) continue;
        visible.unobserve(target);
        draw(target,stores[target.closest('[data-store]').dataset.store],false);
      }
    });
    root.querySelectorAll('.service-store [data-store-map]').forEach(viewport=>visible.observe(viewport));

    function clearDialogMap() {
      const viewport = mapBody.querySelector('[data-store-map]');
      maps.get(viewport)?.remove();
      maps.delete(viewport);
      mapBody.replaceChildren();
    }

    root.addEventListener('click', event=>{
      const button = event.target.closest('[data-store-map-open]');
      if (!button || dialog.open) return;
      const store = stores[button.closest('[data-store]').dataset.store];
      clearDialogMap();
      dialog.querySelector('h2').textContent = store.label;
      mapBody.innerHTML = storeMap(store.label);
      dialog.showModal();
      draw(mapBody.querySelector('[data-store-map]'),store,true);
    });
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close',()=>{ if (!dialog.open) clearDialogMap(); });

    const removed = new MutationObserver(()=>{
      if (root.isConnected) return;
      removed.disconnect();
      visible.disconnect();
      maps.forEach(map=>map.remove());
      maps.clear();
    });
    removed.observe(root.parentNode,{childList:true});
  }

  function openStoreBooking(page, key, id, model, extra, heading, icon) {
    const preferred = Object.hasOwn(stores,id) ? id : '';
    const nearby = key === 'nearby-stores';
    const storeDetail = key === 'store' && preferred;
    const booking = key === 'booking';
    const title = nearby || (key === 'store' && !preferred) ? '附近门店' : storeDetail ? '门店详情' : '预约保养';
    const vehicle = booking && models.includes(id) ? id : model;
    const vehicleId = booking && models.includes(id) && extra[0]?.match(/^CL-[0-9A-F]{14}$/i);
    const back = vehicleId ? '#profile/vehicles/' + vehicleId[0] : storeDetail ? '#service/nearby-stores' : '#service';
    const mainStores = preferred && !nearby ? [preferred] : Object.keys(stores);
    const otherStores = booking && preferred ? Object.keys(stores).filter(store => store !== preferred) : [];
    const root = outer(page,title,back,heading,`
      <header class="service-booking-intro">${icon('calendar')}
        <div><h2>${booking ? escape(vehicle) + ' · ' : ''}到店保养</h2><p>点门店内的时段即可预约</p></div>
        <span>演示</span>
      </header>
      <div class="service-stores">${mainStores.map(store => storeCard(store,icon)).join('')}</div>
      ${otherStores.length ? `<details class="service-other-stores"><summary>查看其他门店${icon('down')}</summary>
        <div class="service-stores">${otherStores.map(store => storeCard(store,icon)).join('')}</div></details>` : ''}
      <dialog class="service-booking-confirm" aria-labelledby="service-booking-title">
        <form class="member-form">
          <header class="service-booking-confirm__header"><h2 id="service-booking-title">确认保养预约</h2>
            <button type="button" class="service-booking-cancel">关闭</button></header>
          <div class="service-booking-confirm__selection">${icon('calendar')}
            <div><strong data-time></strong><p data-store-name></p></div></div>
          <input type="hidden" name="store"><input type="hidden" name="slot">
          <label>车辆<select name="model" aria-label="车辆" required>${options(models.map(value => [value,value]))}</select></label>
          <p>服务项目 · 到店保养</p>
          <p class="member-state" role="status"></p>
          <button type="submit" class="action action-dark">确认预约</button>
        </form>
      </dialog>
      <dialog id="service-store-map-dialog" class="service-store-map-dialog" aria-labelledby="service-store-map-title">
        <header><h2 id="service-store-map-title"></h2>
          <button type="button" class="service-booking-cancel" autofocus>关闭地图</button></header>
        <div class="service-store-map-dialog__body"></div>
      </dialog>`);
    bindStoreMaps(root,icon);
    const dialog = root.querySelector('.service-booking-confirm');
    const form = dialog.querySelector('form');
    form.elements.model.value = models.includes(vehicle) ? vehicle : 'P5';
    const close = dialog.querySelector('.service-booking-cancel');
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', event => { if (close.disabled) event.preventDefault(); });
    root.addEventListener('click', event => {
      const button = event.target.closest('.service-store__slot');
      if (!button || dialog.open) return;
      const key = button.closest('[data-store]').dataset.store;
      const {slot} = button.dataset;
      form.elements.store.value = key;
      form.elements.slot.value = slot;
      dialog.querySelector('[data-time]').textContent = slot;
      dialog.querySelector('[data-store-name]').textContent = stores[key].label;
      dialog.querySelector('.member-state').textContent = '';
      dialog.showModal();
    });
    bindForm(form,'booking',({record}) => {
      dialog.close();
      location.hash = 'profile/bookings/' + encodeURIComponent(record.id);
    },() => ({ service:'maintenance' }));
  }

  function openRescue(page, heading, icon) {
    const entries = [
      ['查看车辆位置','查看车辆定位示意','#service/position','pin'],
      ['查找附近门店','查看位置和可约时段','#service/nearby-stores','store'],
      ['联系品向客服','查找帮助或提交反馈','#service/customer-service','headset'],
    ];
    outer(page,'道路救援','#service',heading,`
      <section class="service-rescue-intro">
        <h2>需要用车协助？</h2><p>先查看车辆位置，或查找附近服务门店。</p>
      </section>
      <ul class="item-list">${entries.map(([label,copy,href,symbol]) => `<li><a class="item-row service-entry" href="${href}">
        ${icon(symbol)}<span><strong>${label}</strong><small>${copy}</small></span>${icon('next')}
      </a></li>`).join('')}</ul>`);
  }

  function recordText(record) {
    if (record.kind === 'booking') return record.storeName || '';
    if (record.kind === 'activity') return record.title || '';
    if (record.kind === 'repair') return record.model + ' · 维修登记';
    return record.category || '意见反馈';
  }

  function recordLinks(key, kind, records) {
    return links(records.map(record=>[escape(recordText(record)) + ' · ' + escape(definitions[kind].status),
      '#profile/' + key + '/' + encodeURIComponent(record.id)]));
  }

  function detailMarkup(record, definition) {
    const recorded = new Date(record.createdAt ?? Number.NaN);
    const rows = [
      ['记录编号',record.id],['状态',definition.status],['提交时间',Number.isFinite(recorded.getTime()) ? date.format(recorded) : '待同步'],
      ...(record.model ? [['车型',record.model]] : []),
      ...(record.slot ? [['期望到店时段',record.slot],['服务项目',record.service]] : []),
      ...(record.description ? [['问题描述',record.description]] : []),
    ];
    const pictures = (record.images || []).map(src=>`<img src="${escape(src)}" alt="反馈图片" loading="lazy">`).join('');
    const next = record.kind === 'activity'
      ? action('查看活动','../activity-detail.html?id=' + encodeURIComponent(record.activityId) + '&from=my-activities')
      : record.kind === 'booking' && Object.hasOwn(stores,record.store)
        ? action('查看预约门店','#service/store/' + record.store)
        : '';
    return `<div class="member-card"><h2>${escape(recordText(record))}</h2><dl class="member-record">${rows.map(([label,value])=>
      `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl></div>${pictures ? `<div class="member-attachments">${pictures}</div>` : ''}${next}`;
  }

  async function activityHistory(data) {
    const records = data.records.filter(record=>record.kind === 'activity');
    for (const event of [anniversary,...activities]) {
      const flag = 'pxid-demo.activity.signup.' + event.id;
      let local = false;
      try { local = localStorage.getItem(flag) === '1'; } catch {}
      if (!local || records.some(record=>record.activityId === event.id)) continue;
      if (event.status === '已结束') {
        records.push({ history:true, activityId:event.id, title:event.name });
        continue;
      }
      try {
        const result = await api.submit('activity',{activityId:event.id});
        records.unshift(result.record);
        try { localStorage.removeItem(flag); } catch {}
      } catch {
        records.push({ history:true, activityId:event.id, title:event.name });
      }
    }
    return records;
  }

  function openRecords(page, key, id, back, heading) {
    const kind = labels[key];
    const definition = definitions[kind];
    const root = outer(page,id ? definition.title.replace('我的','') + '详情' : definition.title,
      id ? '#profile/' + key : back,heading,'');
    loadMember(root,async data=>{
      const records = kind === 'activity' && !id ? await activityHistory(data) : data.records.filter(record=>record.kind === kind);
      if (!root.isConnected) return;
      const entry = records.find(record=>record.id === id);
      if (entry) {
        root.innerHTML = detailMarkup(entry,definition) + action(definition.title,'#profile/' + key);
        return;
      }
      if (id) {
        root.innerHTML = '<p>找不到这条记录</p>' + action(definition.title,'#profile/' + key);
        return;
      }
      const historical = records.filter(record=>record.history);
      const saved = records.filter(record=>!record.history);
      root.innerHTML = (saved.length ? recordLinks(key,kind,saved) : historical.length ? '' : `<p>${definition.empty}</p>`) +
        (historical.length ? links(historical.map(record=>[escape(record.title) + ' · 本机历史记录',
          '../activity-detail.html?id=' + encodeURIComponent(record.activityId) + '&from=my-activities'])) : '') +
        action(definition.add,definition.href,true);
    });
  }

  function readMessagePreferences() {
    try { return JSON.parse(localStorage.getItem(messagePreferencesKey)) || {}; }
    catch { return {}; }
  }

  function openSettings(page, heading, icon, changeTheme) {
    const tabs = window.PXIDAppTabs;
    const theme = window.PXIDTheme;
    const version = document.querySelector('meta[name="pxid-app-version"]')?.content || '';
    const mode = tabs.startupMode() === 'browse' ? 'browse' : 'full';
    const themeMode = theme.isDark() ? 'dark' : 'light';
    const modeLabels = {full:'完整模式',browse:'仅浏览'};
    const themeLabels = {light:'明亮模式',dark:'夜间模式'};
    const preferences = readMessagePreferences();
    const disclosure = (id,title,content,value = '') => `<details class="settings-disclosure" name="app-preferences" data-setting="${id}">
      <summary><span>${title}</span>${value ? `<small data-setting-value>${value}</small>` : ''}${icon('down')}</summary>
      <div class="settings-panel">${content}</div>
    </details>`;
    const choices = (name,title,labels,selected) => `<fieldset class="app-settings__choices" aria-label="${title}">
      ${Object.entries(labels).map(([id,label])=>`<label><span>${label}</span>
        <input type="radio" name="${name}" value="${id}"${id===selected?' checked':''}></label>`).join('')}
    </fieldset>`;
    const valueRow = (title,value) => `<div class="app-settings__row"><span>${title}</span><small>${value}</small></div>`;
    const root = outer(page,'设置','#profile',heading,`
      <section class="app-settings__group" aria-label="账号和隐私">
        ${disclosure('account','账号与安全','<div class="app-settings__account" data-settings-account></div>')}
        <a class="app-settings__row" href="${privacyPolicy}"><span>隐私政策</span>${icon('next')}</a>
      </section>
      <section class="app-settings__group" aria-label="应用信息和消息">
        ${disclosure('version','版本检查',`<p data-version-status role="status">当前 H5 体验版 ${escape(version)}</p>
          <button type="button" class="action" data-version-check>检查更新</button>`)}
        ${disclosure('about','关于 App',`<strong>品向智行</strong><p>H5 体验版 ${escape(version)}</p>
          ${links([['联系与帮助','#service/help']])}`)}
        ${disclosure('messages','消息推送',`<p>选择在站内「消息通知」中显示的类别。待处理的保养提醒会保留。</p>
          <fieldset class="app-settings__choices" aria-label="站内消息类别">
            ${Object.entries(messageLabels).map(([id,label])=>`<label><span>${label}</span>
              <input type="checkbox" name="message" value="${id}"${preferences[id]!==false?' checked':''}></label>`).join('')}
          </fieldset><p class="member-state" data-message-status role="status"></p>`)}
      </section>
      <section class="app-settings__group" aria-label="显示和主题">
        ${disclosure('display','显示模式',choices('display','显示模式',modeLabels,mode),modeLabels[mode])}
        ${valueRow('语言设置','简体中文')}
        ${disclosure('theme','主题设置',choices('theme','主题设置',themeLabels,themeMode),themeLabels[themeMode])}
        ${valueRow('界面样式','新版')}
      </section>`);
    root.classList.add('app-settings');

    const account = root.querySelector('[data-settings-account]');
    root.querySelector('[data-setting=account]').addEventListener('toggle',event=>{
      if (!event.currentTarget.open || account.firstChild) return;
      loadMember(account,data=>{
        account.innerHTML = (data.account ? `<p>当前账号 ${escape(data.account)}</p>
          ${action('个人资料与账号','#profile/account')}` + logoutForm() : action('登录','#profile/login',true)) +
          links([['账号问题咨询','#service/customer-service']]);
        if (data.account) bindLogout(account);
      });
    });

    const versionButton = root.querySelector('[data-version-check]');
    const versionStatus = root.querySelector('[data-version-status]');
    async function checkH5Version() {
      versionButton.disabled = true;
      versionStatus.textContent = '正在检查版本…';
      try {
        const response = await fetch(new URL('./index.html',location.href),{cache:'no-store'});
        if (!response.ok) throw new Error('version request failed');
        const latest = new DOMParser().parseFromString(await response.text(),'text/html')
          .querySelector('meta[name="pxid-app-version"]')?.content;
        if (!latest) throw new Error('version marker missing');
        versionStatus.textContent = version === latest ? '当前已是最新 H5 体验版 ' + version : '发现新版 ' + latest + '，重新打开 App 即可更新。';
      } catch {
        versionStatus.textContent = '暂时无法检查版本，请重试';
      } finally { versionButton.disabled = false; }
    }
    versionButton.addEventListener('click',()=>{
      if (typeof window.PXIDAndroidUpdate?.postMessage === 'function') {
        window.PXIDAndroidUpdate.postMessage('check');
      } else {
        checkH5Version();
      }
    });
    root.querySelector('[data-setting=version]').addEventListener('toggle',event=>{
      if (event.currentTarget.open) checkH5Version();
    });

    const settingValue = key => root.querySelector('[data-setting="' + key + '"] [data-setting-value]');
    root.addEventListener('change',event=>{
      const input = event.target;
      if (input.name === 'display') {
        tabs.setStartupMode(input.value);
        settingValue('display').textContent = modeLabels[input.value];
      }
      if (input.name === 'theme') {
        const syncTheme = () => {
          const current = theme.isDark() ? 'dark' : 'light';
          root.querySelector(`input[name="theme"][value="${current}"]`).checked = true;
          settingValue('theme').textContent = themeLabels[current];
        };
        if (changeTheme) changeTheme(input.value,syncTheme);
        else {
          if ((input.value === 'dark') !== theme.isDark()) theme.toggle();
          syncTheme();
        }
      }
      if (input.name === 'message') {
        const status = root.querySelector('[data-message-status]');
        try {
          localStorage.setItem(messagePreferencesKey,JSON.stringify({...readMessagePreferences(),[input.value]:input.checked}));
          status.textContent = '';
        } catch {
          input.checked = !input.checked;
          status.textContent = '暂时无法保存消息设置';
        }
      }
    });
  }

  function shiftMonth(month, step) {
    const [year, number] = month.split('-').map(Number);
    return new Date(Date.UTC(year,number - 1 + step,1)).toISOString().slice(0,7);
  }

  function checkinCalendarRows(month, {today,days,welcomeGift}) {
    const [year, number] = month.split('-').map(Number);
    const leading = (new Date(Date.UTC(year,number - 1,1)).getUTCDay() + 6) % 7;
    const length = new Date(Date.UTC(year,number,0)).getUTCDate();
    const signed = new Set(days);
    const cells = Array.from({length:Math.ceil((leading + length) / 7) * 7}, (_, index)=>{
      const day = index - leading + 1;
      if (day < 1 || day > length) return '<td></td>';
      const date = month + '-' + String(day).padStart(2,'0');
      const state = signed.has(date) ? 'signed' : date === welcomeGift.makeupDay ? 'makeup' : date > today ? 'future' : '';
      const label = {signed:'已签到',makeup:'可补签',future:'未到'}[state] || '未签到';
      return `<td><time class="checkin-calendar__day" datetime="${date}" data-checkin-state="${state}"
        aria-label="${number}月${day}日，${label}"${date === today ? ' aria-current="date"' : ''}>${day}</time></td>`;
    });
    const rows = [];
    for (let index = 0; index < cells.length; index += 7) rows.push('<tr>' + cells.slice(index,index + 7).join('') + '</tr>');
    return rows.join('');
  }

  function mountCheckins(root, checkins, icon) {
    let data = checkins;
    let month = data.today.slice(0,7);
    let saving = false;
    root.classList.add('checkin-page');
    root.innerHTML = `
      <section class="member-card points-summary">
        <div><h2>当前积分</h2><strong data-checkin-points></strong><p>每日签到得 1 积分</p></div>
        <button type="button" class="action" data-daily-checkin>今日签到</button>
        <p class="member-state" data-checkin-status role="status"></p>
      </section>
      <section class="member-card checkin-calendar" aria-labelledby="checkin-calendar-title">
        <header class="checkin-calendar__header"><h2 id="checkin-calendar-title">签到日历</h2><span data-checkin-count></span></header>
        <div class="checkin-calendar__navigation">
          <button type="button" data-checkin-month-prev aria-label="上个月">${icon('back')}</button>
          <strong id="checkin-calendar-month" aria-live="polite"></strong>
          <button type="button" data-checkin-month-next aria-label="下个月">${icon('next')}</button>
        </div>
        <table class="checkin-calendar__table" aria-labelledby="checkin-calendar-month">
          <thead><tr>${[...'一二三四五六日'].map(day=>`<th scope="col" aria-label="星期${day}">${day}</th>`).join('')}</tr></thead>
          <tbody></tbody>
        </table>
        <div class="checkin-calendar__legend">
          <span><i data-checkin-state="signed" aria-hidden="true"></i>已签到</span>
          <span><i class="checkin-calendar__today" aria-hidden="true"></i>今天</span>
          <span data-checkin-makeup-key><i data-checkin-state="makeup" aria-hidden="true"></i>可补签</span>
        </div>
      </section>
      <section class="member-card checkin-cards">
        <h2>补签卡 <span data-checkin-cards></span></h2>
        <p data-checkin-rule></p>
        <button type="button" class="action" data-makeup-checkin>补签昨天</button>
        <p class="member-state" data-checkin-status role="status"></p>
      </section>`;
    const daily = root.querySelector('[data-daily-checkin]');
    const makeup = root.querySelector('[data-makeup-checkin]');
    const previous = root.querySelector('[data-checkin-month-prev]');
    const next = root.querySelector('[data-checkin-month-next]');
    const monthLabel = root.querySelector('#checkin-calendar-month');

    function renderCalendar() {
      const current = data.today.slice(0,7);
      const lastMonth = shiftMonth(current,-1);
      const firstRecorded = data.days[0]?.slice(0,7) || current;
      const [year, number] = month.split('-').map(Number);
      monthLabel.textContent = `${year} 年 ${number} 月`;
      root.querySelector('[data-checkin-count]').textContent = '已签 ' + data.days.filter(day=>day.startsWith(month)).length + ' 天';
      root.querySelector('.checkin-calendar tbody').innerHTML = checkinCalendarRows(month,data);
      root.querySelector('[data-checkin-makeup-key]').hidden = !data.welcomeGift.makeupDay?.startsWith(month);
      previous.disabled = month <= lastMonth && month <= firstRecorded;
      next.disabled = month >= current;
    }

    function renderActions() {
      const checkedIn = data.days.includes(data.today);
      const gift = data.welcomeGift;
      root.querySelector('[data-checkin-points]').textContent = String(data.points);
      daily.textContent = checkedIn ? '今日已签到' : '今日签到';
      daily.disabled = saving || checkedIn;
      root.querySelector('[data-checkin-cards]').textContent = gift.cards + ' 张';
      root.querySelector('[data-checkin-rule]').textContent = gift.claimed
        ? '每张可补签昨天一次，获得 1 积分。'
        : '首次绑车可领 2 张补签卡，补签仅限昨天。';
      makeup.hidden = !gift.cards;
      makeup.disabled = saving || !gift.makeupDay;
      makeup.textContent = gift.makeupDay ? '补签昨天' : '昨天已签到';
    }

    async function submit(kind, status) {
      if (saving) return;
      const isMakeup = kind === 'make-up';
      const day = isMakeup ? data.welcomeGift.makeupDay : data.today;
      saving = true;
      renderActions();
      status.textContent = isMakeup ? '正在补签…' : '正在签到…';
      try {
        const result = await api.submit(kind,isMakeup ? {day} : {});
        if (!root.isConnected) return;
        data = result.checkins;
        month = (isMakeup ? day : result.record.day).slice(0,7);
        renderCalendar();
        status.textContent = isMakeup ? '昨天补签成功' : '签到成功';
      } catch (error) {
        if (!root.isConnected) return;
        status.textContent = error.name === 'AbortError' ? '请求超时，请重试' : error.message;
        const latest = await api.checkins().catch(()=>null);
        if (latest && root.isConnected) {
          data = latest;
          renderCalendar();
        }
      } finally {
        saving = false;
        if (root.isConnected) renderActions();
      }
    }

    previous.onclick = () => { month = shiftMonth(month,-1); renderCalendar(); };
    next.onclick = () => { month = shiftMonth(month,1); renderCalendar(); };
    daily.onclick = () => submit('checkin',daily.nextElementSibling);
    makeup.onclick = () => submit('make-up',makeup.nextElementSibling);
    renderCalendar();
    renderActions();
  }

  function openPersonal(page, key, id, back, heading, icon) {
    const accountSection = key === 'account' && id === 'edit' ? 'edit' : key === 'account-security' ? 'security' : '';
    const title = key === 'messages' && id ? '消息详情' : personalTitles[key];
    const previous = key === 'messages' && id ? '#profile/messages' : back;
    const root = outer(page,title,previous,heading,'');
    if (key === 'points') return loadMember(root,data=>mountCheckins(root,data,icon),api.checkins);
    if (key === 'about') {
      root.innerHTML = '<div class="member-card"><h2>品向智行</h2><p>先行版 · H5 体验</p></div>' +
        links([['联系与帮助','#service/help'],['意见反馈','#service/feedback']]);
      return;
    }
    const nicknameForm = data => `<form class="member-form" data-profile-nickname><label>社区昵称<input name="nickname" value="${escape(data.nickname)}" maxlength="20" required></label>
      <p class="member-state" role="status"></p><button type="submit" class="action action-dark">保存昵称</button></form>`;
    function bindNickname() {
      const form = root.querySelector('[data-profile-nickname]');
      bindForm(form,'nickname',result=>{
        try { localStorage.setItem('pxid_nick',result.nickname); } catch {}
        form.querySelector('[role=status]').textContent = '昵称已保存';
        const name = root.querySelector('[data-profile-name]');
        if (name) name.textContent = result.nickname;
      });
    }
    function show(data) {
      if (key === 'messages') {
        const routes = { booking:'bookings',feedback:'feedback-log',repair:'work-orders',activity:'activities',vehicle:'vehicles' };
        const records = data.records.filter(record=>Object.hasOwn(routes,record.kind));
        const recordAddress = record => '#profile/' + routes[record.kind] + '/' + encodeURIComponent(record.id);
        const text = record => record.kind === 'vehicle'
          ? window.PXIDVehicleDashboard.nameOf(record.model) + ' · 车辆已绑定'
          : recordText(record) + ' · ' + definitions[record.kind].status;
        if (id) {
          const record = records.find(item=>item.id === id);
          if (record) location.replace(recordAddress(record));
          else root.innerHTML = '<p>找不到这条消息</p>' + action('返回消息通知','#profile/messages',true);
          return;
        }
        const preferences = readMessagePreferences();
        const visible = records.filter(record=>preferences[messageGroups[record.kind]] !== false);
        const vehicleUI = window.PXIDVehicleDashboard;
        const {title,reminder} = vehicleUI.maintenanceReading;
        const notices = data.account ? records.filter(record=>record.kind === 'vehicle').map(vehicleUI.maintenanceNotice).filter(Boolean) : [];
        root.innerHTML = notices.map((notice,index)=>`<article class="member-card maintenance-message" data-maintenance-message="${index}">
          <div class="maintenance-message__heading">${icon('bell-alert')}
            <div><h2>保养提醒</h2><p>${escape(notice.model)} · ${title}</p></div>
          </div>
          <p>${reminder}</p>
          <div class="maintenance-message__actions">
            ${action('预约保养',notice.booking,true)}
            ${vehicleUI.noticePreferences(notice).muted ? '<button type="button" class="action" data-maintenance-restore>恢复弹窗提醒</button>' : ''}
          </div>
          <p class="member-state" role="status"></p>
        </article>`).join('') + (visible.length ? links(visible.slice(0,16).map(record=>[
          escape(text(record)),recordAddress(record),
        ])) : notices.length ? '' : '<p>暂无服务消息</p>');
        for (const button of root.querySelectorAll('[data-maintenance-restore]')) {
          button.onclick = () => {
            const card = button.closest('[data-maintenance-message]');
            const status = card.querySelector('[role=status]');
            const restored = vehicleUI.setNoticeMuted(notices[Number(card.dataset.maintenanceMessage)],false);
            status.textContent = restored ? '已恢复本周期的保养弹窗。' : '暂时无法保存提醒设置，请重试。';
            if (restored) {
              button.hidden = true;
              card.querySelector('a').focus({preventScroll:true});
            }
          };
        }
        return;
      }
      if (data.account && (key === 'account' || accountSection)) {
        const pageTitle = personalTitles.account;
        const sectionHeading = page.querySelector('.page-heading h1');
        if (sectionHeading) sectionHeading.textContent = pageTitle;
        document.title = pageTitle + ' · 品向智行';
        const sections = [
          ['edit','编辑基本资料',nicknameForm(data)],
          ['garage','我的车库',vehicleList(data.records.filter(record=>record.kind === 'vehicle'),icon)],
          ['security','账号与安全',`<p>当前账号 ${escape(data.account)}</p>` + links([['账号问题咨询','#service/customer-service']])],
          ['settings','设置',links(profileSettings)],
        ];
        root.innerHTML = `<div class="member-card"><h2 data-profile-name>${escape(data.nickname || data.account)}</h2>
          <p>账号 ${escape(data.account)}</p></div>
          <div class="settings-list profile-account-sections">${sections.map(([id,label,content])=>`
            <details class="settings-disclosure" name="profile-settings"${id===accountSection?' open':''}>
              <summary><span>${label}</span>${icon('down')}</summary>
              <div class="settings-panel">${content}</div>
            </details>`).join('')}</div>` + logoutForm();
        bindGarage(root,data.records.filter(record=>record.kind === 'vehicle'));
        bindNickname();
        bindLogout(root);
        return;
      }
      root.innerHTML = key === 'account' ? action('登录','#profile/login',true) :
        links([['登录','#profile/login'],...(key === 'account-security'
          ? [['账号问题咨询','#service/customer-service']] : profileSettings)]);
    }
    loadMember(root,show);
  }

  function renewalChoices(plans, selected) {
    return `<fieldset aria-labelledby="renewal-plans-title">${Object.entries(plans).map(([id,plan])=>`
      <label class="renewal-plan">
        <input type="radio" name="plan" value="${id}"${id===selected?' checked':''}>
        <span class="renewal-plan__title">${plan.label}</span>
        ${plan.offer ? `<span class="renewal-plan__offer">${plan.offer}</span>` : ''}
        <span class="renewal-plan__price"><strong data-renewal-price="${id}">¥${plan.price ?? 0}</strong><small> / ${plan.unit}</small></span>
        <span class="renewal-plan__summary">${plan.description}</span>
      </label>`).join('')}</fieldset>`;
  }

  function focusRenewal(root, step, selector) {
    if (step !== 'renew' && step !== 'result') return;
    requestAnimationFrame(()=>{
      const title = root.querySelector(selector);
      if (!title.isConnected) return;
      title.focus({preventScroll:true});
      window.scrollBy(0,title.getBoundingClientRect().top-12);
    });
  }

  function careOptions(state, icon) {
    return `<form class="renewal-form care-form" data-care-form>
      <section class="care-benefits" aria-labelledby="care-plan-title">
        <header><h2 id="care-plan-title" tabindex="-1">Care 权益</h2><span>按需勾选</span></header>
        <fieldset class="care-options" aria-labelledby="care-plan-title">
          ${renewals.benefits.map(feature=>`<label class="care-benefit care-option" data-care-feature="${feature.id}">
            <span class="care-benefit__top">${icon(feature.icon)}<input type="checkbox" name="benefit" value="${feature.id}"
              aria-label="${feature.name}"${state.selection.includes(feature.id)?' checked':''}></span>
            <strong>${feature.name}</strong><small>${feature.description}</small>
            <span class="care-option__terms"><b data-care-price></b><small data-care-expiry></small></span>
          </label>`).join('')}
        </fieldset>
      </section>
      <section class="renewal-plans" aria-labelledby="renewal-plans-title">
        <header><h2 id="renewal-plans-title">Care 续订套餐</h2><span>演示价格</span></header>
        ${renewalChoices(renewals.carePlans,state.plan)}
        <div class="renewal-total" aria-live="polite" aria-atomic="true">
          <div><strong>合计</strong><small data-care-selection></small></div>
          <strong data-care-total></strong>
        </div>
        <button type="submit" class="action action-dark">确认演示续订</button>
        <p class="member-state" role="status"></p>
      </section>
    </form>`;
  }

  function bindCareOptions(root, state) {
    const form = root.querySelector('[data-care-form]');
    const submit = form.querySelector('[type=submit]');
    const status = form.querySelector('[role=status]');
    const features = renewals.benefits.map(feature=>{
      const card = form.querySelector('[data-care-feature="' + feature.id + '"]');
      return {...feature, input:card.querySelector('input'), price:card.querySelector('[data-care-price]'),
        expiry:card.querySelector('[data-care-expiry]')};
    });

    function showValidity(record) {
      const summary = renewals.careSummary(record);
      const remaining = !summary.count ? '<p>在下方选择需要的权益</p>' : summary.days === 0 ? '<p>今天到期</p>' :
        summary.days <= 7 ? `<p class="care-hero__count"><strong>${summary.days}</strong> 天后到期</p>` :
        `<p>${summary.count} 项权益有效 · ${benefitDate.format(renewals.date(summary.expiresOn))}到期</p>`;
      root.querySelector('.care-hero').dataset.active = String(summary.days > 7);
      root.querySelector('[data-care-status]').innerHTML = '<h2>' + summary.title + '</h2>' + remaining;
      const today = renewals.today();
      for (const feature of features) {
        const day = record.expiry[feature.id];
        feature.expiry.textContent = !Number.isSafeInteger(day) ? '未开通' : day < today ? '已到期' :
          '至 ' + benefitDate.format(renewals.date(day));
      }
    }

    function showQuote() {
      const id = form.elements.plan.value;
      const plan = renewals.carePlans[id];
      const selected = features.filter(feature=>feature.input.checked);
      const monthly = selected.reduce((amount,feature)=>amount + feature.monthly,0);
      const total = monthly * plan.chargedMonths;
      for (const feature of features) feature.price.textContent = `¥${feature.monthly * plan.chargedMonths} / ${plan.unit}`;
      for (const price of form.querySelectorAll('[data-renewal-price]')) {
        price.textContent = '¥' + monthly * renewals.carePlans[price.dataset.renewalPrice].chargedMonths;
      }
      form.querySelector('.renewal-plan__offer').hidden = !selected.length;
      form.querySelector('[data-care-selection]').textContent = `已选 ${selected.length} 项 · ${plan.label}`;
      form.querySelector('[data-care-total]').textContent = '¥' + total;
      submit.disabled = selected.length === 0;
      return {id,plan,selected,total};
    }

    showValidity(state);
    showQuote();
    form.addEventListener('change',()=>{
      status.textContent = '';
      showQuote();
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if (submit.disabled) return;
      const {id,plan,selected,total} = showQuote();
      if (!selected.length) return;
      try {
        const record = renewals.renewCare(id,selected.map(feature=>feature.id));
        showValidity(record);
        status.textContent = `已续订 ${selected.length} 项演示权益 · ${plan.label} · ¥${total}`;
        submit.disabled = true;
      } catch {
        status.textContent = '演示权益未保存，请重试';
      }
    });
  }

  function openCare(page, step, origin, back, heading, icon) {
    const boundId = /^CL-[0-9A-F]{14}$/i.test(origin) ? origin : '';
    const model = Object.hasOwn(window.PXIDCatalog.models,origin) ? origin : 'P5';
    const context = boundId || (model === origin ? model : '');
    const vehicleUI = window.PXIDVehicleDashboard;
    const vehicle = boundId ? '#profile/vehicles/' + boundId : vehicleUI.address(model);
    const state = renewals.readCare();
    const forward = label => `<a class="action care-owner" href="${vehicle}" data-care-vehicle>${label}${icon('next')}</a>`;

    function syncVehicleLinks(root) {
      if (context) return;
      api.read().then(data=>{
        const car = data.records.find(record=>record.kind === 'vehicle');
        if (!car || !root.isConnected) return;
        const bound = vehicleUI.address(car.model,car);
        for (const link of root.querySelectorAll('[data-care-vehicle]')) link.href = bound + link.dataset.careVehicle;
      }).catch(()=>{});
    }

    const benefit = (label, glyph, copy, route = '') => `<a class="care-benefit" href="${vehicle + route}" data-care-vehicle="${route}">
      <span class="care-benefit__top">${icon(glyph)}${icon('next','care-benefit__arrow')}</span>
      <strong>${label}</strong><small>${copy}</small>
    </a>`;
    const root = outer(page,'品向 Care',context ? vehicle : back,heading,`
      <section class="care-hero">
        <img src="./media/p5-riding-wide.webp" alt="" decoding="async">
        <div class="care-hero__copy">
          <span class="care-hero__status">权益提醒 · 演示</span>
          <div data-care-status></div>
        </div>
      </section>
      <section class="care-benefits" aria-labelledby="care-basic-title">
        <header><h2 id="care-basic-title">基础权益</h2><span>永久免费</span></header>
        <div class="care-benefits__grid">
          ${benefit('GPS 定位','pin','查看车辆位置','/position')}
          ${benefit('寻车','sound','在爱车页寻车')}
        </div>
      </section>
      ${careOptions(state,icon)}
      <section class="member-card care-renew-note">
        <h2>到期与续订</h2>
        <p>有效权益从原到期日顺延，新开通或已到期的权益从今天起算。</p>
        <a href="#service/customer-service">联系与帮助${icon('next')}</a>
      </section>
      ${forward('前往爱车')}`);
    bindCareOptions(root,state);
    focusRenewal(root,step,'#care-plan-title');
    syncVehicleLinks(root);
  }

  function openDataRenewal(page, step, back, heading) {
    const plans = renewals.dataPlans;
    const current = renewals.readData();
    const root = outer(page,'流量卡续费',back,heading,`
      <dl class="renewal-current">
        <div><dt>当前套餐 · 演示</dt><dd data-data-plan></dd></div>
        <div><dt>套餐到期时间</dt><dd><time data-data-deadline></time></dd></div>
      </dl>
      <section class="renewal-plans" aria-labelledby="renewal-plans-title">
        <header><h2 id="renewal-plans-title" tabindex="-1">车机流量套餐</h2><span>演示价格</span></header>
        <form class="renewal-form">
          ${renewalChoices(plans,current.plan)}
          <button type="submit" class="action action-dark">确认演示续费</button>
          <p class="member-state" role="status"></p>
        </form>
      </section>${links([['联系客服','#service/customer-service']])}`);
    const form = root.querySelector('form');
    const submit = form.querySelector('[type=submit]');
    const status = form.querySelector('[role=status]');
    function show(record) {
      const plan = plans[record.plan];
      root.querySelector('[data-data-plan]').textContent = plan.label + (record.expiresOn < renewals.today() ? ' · 已到期' : '');
      const time = root.querySelector('[data-data-deadline]');
      const deadline = renewals.date(record.expiresOn);
      time.dateTime = deadline.toISOString().slice(0,10);
      time.textContent = planDate.format(deadline);
      status.textContent = record.renewed ? `演示流量已续费 · ${plan.label} · ¥${plan.price}` : '';
    }
    show(current);
    form.addEventListener('change',()=>{
      status.textContent = '';
      submit.disabled = false;
    });
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const plan = form.elements.plan.value;
      if (submit.disabled || !Object.hasOwn(plans,plan)) return;
      try {
        show(renewals.renewData(plan));
        submit.disabled = true;
      } catch {
        status.textContent = '演示续费未保存，请重试';
      }
    });
    focusRenewal(root,step,'#renewal-plans-title');
  }

  function bindAction(form, run, done, pending = '正在保存…') {
    const submit = form.querySelector('[type=submit]');
    const state = form.querySelector('[role=status]');
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if (submit.disabled) return;
      const inputs = Array.from(form.elements).filter(input=>!input.disabled);
      const fields = Object.fromEntries(new FormData(form));
      inputs.forEach(input=>{ input.disabled = true; });
      state.textContent = pending;
      try {
        const result = await run(fields);
        if (form.isConnected) done(result,state);
      } catch (error) {
        if (form.isConnected) state.textContent = error.name === 'AbortError' ? '操作超时，请重试' : error.message;
      } finally {
        if (form.isConnected) inputs.forEach(input=>{ input.disabled = false; });
      }
    });
  }

  const vehicleDraftKey = 'pxid-demo-bind-vehicle';
  let pendingVehicle;
  function setVehicleDraft(draft) {
    pendingVehicle = draft;
    try {
      if (draft) sessionStorage.setItem(vehicleDraftKey,JSON.stringify(draft));
      else sessionStorage.removeItem(vehicleDraftKey);
    } catch {}
  }

  function demoVehicleId(model) {
    return 'DEMO-PXID-' + model;
  }

  function vehicleDraft() {
    if (pendingVehicle) return pendingVehicle;
    try {
      const draft = JSON.parse(sessionStorage.getItem(vehicleDraftKey));
      if (draft && ['models','profile'].includes(draft.source) && models.includes(draft.model) &&
        draft.vin === demoVehicleId(draft.model)) return draft;
    } catch {}
    return null;
  }

  function vehicleBindEntry(draft) {
    return draft.source === 'models' ? '#service/bind/' + draft.model : '#profile/bind';
  }

  function vehicleConfirmation(draft) {
    return draft.source === 'models' ? '#service/bind-confirm' : '#profile/bind-confirm';
  }

  function openVehicleBinding(page, view, chosenModel, back, heading, icon) {
    const source = view === 'profile' ? 'profile' : 'models';
    const model = models.includes(chosenModel) ? chosenModel : 'P5';
    const pending = vehicleDraft();
    const previous = pending?.source === source && (source === 'profile' || pending.model === model) ? pending : null;
    const root = outer(page,'绑定车辆',source === 'models' ? '#models/' + model : back,heading,'');
    loadMember(root,data=>{
      const gift = data.welcomeGift;
      root.innerHTML = `<div class="member-card"><h2>添加车辆</h2><p>模拟扫描车身二维码，或手动输入演示车辆识别码。</p>
        <button class="action" type="button" data-demo-vin>模拟扫码识别</button></div>
        <form class="member-form">
          <label>车辆识别码<input name="vin" placeholder="输入车辆识别码" maxlength="36" required
            spellcheck="false" autocomplete="off" autocapitalize="characters" value="${escape(previous?.vin)}"></label>
          <p class="member-state" role="status">演示识别码 ${demoVehicleId(model)}</p>
          <button class="action action-dark" type="submit">${data.account ? '下一步 · 确认车辆' : '登录并继续'}</button>
        </form>
        ${gift && !gift.claimed ? `<button type="button" class="welcome-gift-entry" data-gift-open><img src="${welcomeGiftImage}" width="48" height="38" alt="">
          <span><strong>绑车欢迎礼</strong><small>${gift.canClaim ? '领取首次绑车奖励' : '首次绑车成功后可领取'}</small></span>${icon('next')}</button>` : ''}`;
      const field = root.querySelector('[name=vin]');
      const scan = root.querySelector('[data-demo-vin]');
      const giftEntry = root.querySelector('[data-gift-open]');
      giftEntry?.addEventListener('click',()=>openWelcomeGift(root,icon,{
        canClaim:gift.canClaim, onBind:()=>scan.focus(), entry:giftEntry,
      }));
      scan.onclick = () => {
        field.value = demoVehicleId(model);
        root.querySelector('[role=status]').textContent = '已识别演示车辆';
      };
      root.querySelector('form').addEventListener('submit',event=>{
        event.preventDefault();
        const vin = field.value.trim().toUpperCase();
        const matched = models.find(id => demoVehicleId(id) === vin);
        if (!matched) {
          root.querySelector('[role=status]').textContent = '请使用演示编号 ' + demoVehicleId(model) + '。实体车辆核验服务待接入。';
          field.focus();
          return;
        }
        const draft = { source, model:matched, vin };
        setVehicleDraft(draft);
        location.hash = data.account ? vehicleConfirmation(draft) : '#profile/login/bind';
      });
    });
  }

  function openVehicleConfirmation(page, heading, icon) {
    const draft = vehicleDraft();
    if (!draft) {
      location.replace('#profile/bind');
      return;
    }
    const root = outer(page,'确认车辆',vehicleBindEntry(draft),heading,'');
    loadMember(root,data=>{
      if (!data.account) {
        location.replace('#profile/login/bind');
        return;
      }
      const firstVehicle = !data.records.some(record=>record.kind === 'vehicle');
      if (firstVehicle) new Image().src = welcomeGiftImage;
      root.innerHTML = `<div class="member-card"><h2>确认绑定 ${draft.model}</h2><p>请核对演示车辆信息。</p>
        <dl class="member-record"><div><dt>车型</dt><dd>${draft.model}</dd></div>
        <div><dt>车辆识别码</dt><dd>${draft.vin}</dd></div></dl></div>
        <form class="member-form"><p class="member-state" role="status"></p><button class="action action-dark" type="submit">确认绑定</button>
        ${action('重新输入',vehicleBindEntry(draft))}</form>`;
      bindForm(root.querySelector('form'),'vehicle',result=>{
        setVehicleDraft(null);
        const next = '#profile/vehicles/' + encodeURIComponent(result.record.id);
        if (!firstVehicle || data.welcomeGift?.claimed) {
          location.replace(next);
          return;
        }
        page.querySelector('.page-heading h1').textContent = '绑定成功';
        document.title = '绑定成功 · 品向智行';
        root.innerHTML = `<section class="member-card"><h2>${escape(window.PXIDVehicleDashboard.nameOf(draft.model))}</h2>
          <p>车辆已绑定，可在爱车页查看。</p></section>${action('前往爱车',next,true)}`;
        openWelcomeGift(root,icon,{onDismiss:()=>location.replace(next)});
      },()=>({model:draft.model,vin:draft.vin}));
    });
  }

  function vehicleList(vehicles, icon) {
    const { cutout, nameOf, photo, connectionOf } = window.PXIDVehicleDashboard;
    const connectionText = {online:'在线', offline:'离线', unknown:'待同步'};
    const cards = vehicles.map(car=>{
      const connection = connectionOf?.(car);
      return `
      <li><details class="vehicle-garage-item" name="garage-vehicles">
        <summary class="vehicle-garage-card">
          <span class="vehicle-garage-card__media">
            <img src="${escape(cutout(car.model) || photo(car.model))}" data-garage-fallback="${escape(photo(car.model))}"
              alt="" loading="lazy" decoding="async">
            ${connection ? `<span class="vehicle-garage-card__status" data-connection="${connection.state}"
              title="${connection.label}">${connectionText[connection.state]}</span>` : ''}
            ${car.vehicleConfiguration?.customOptions?.length ? '<small class="vehicle-garage-card__reference">车型示意</small>' : ''}
          </span>
          <span class="vehicle-garage-card__name"><strong>${escape(nameOf(car.model))}</strong>
            <small class="vehicle-identity-code">车辆识别码 <b>${escape(car.vin || '待同步')}</b></small></span>
          ${icon('next','vehicle-garage-card__arrow')}
        </summary>
        <div class="vehicle-garage-details" data-garage-details></div>
      </details></li>`;
    }).join('');
    return (cards ? `<ul class="vehicle-garage-list" aria-label="已绑定车辆">${cards}</ul>`
      : '<p>当前没有已绑定车辆。</p>') + action('添加车辆','./configurator/?from=garage#config-models',true);
  }

  function bindGarage(root,vehicles) {
    for (const image of root.querySelectorAll('[data-garage-fallback]')) {
      image.addEventListener('error',()=>{
        if (image.getAttribute('src') !== image.dataset.garageFallback) image.src = image.dataset.garageFallback;
      },{once:true});
    }
    const entries = root.querySelectorAll('.vehicle-garage-item');
    const vehicleUI = window.PXIDVehicleDashboard;
    entries.forEach((entry,index)=>{
      const car = vehicles[index];
      const details = entry.querySelector('[data-garage-details]');
      entry.addEventListener('toggle',()=>{
        if (!entry.open) return;
        entries.forEach(other=>{ if (other !== entry) other.open = false; });
        if (details.childElementCount) return;
        vehicleUI.mountVehicleDetails(details,car.model,car,{embedded:true});
      });
    });
  }

  function mountBoundDashboard(root, car, icon, gift) {
    window.PXIDVehicleDashboard.mount(root,{ model:car.model, car, icon });
    if (!gift?.canClaim) return;
    const entry = giftShortcut(root,icon);
    entry.className = 'vehicle-gift-entry';
    root.querySelector('.vehicle-connection').after(entry);
  }

  function openVehicles(page, id, heading, icon, key) {
    const vehicleUI = window.PXIDVehicleDashboard;
    const title = id && vehicleUI.titleOf(key);
    const back = title && key !== 'details' ? '#profile/vehicles/' + encodeURIComponent(id)
      : id ? '#profile/vehicles' : '#profile';
    const root = outer(page,title || (id ? '爱车' : '我的车库'),back,heading,'');
    loadMember(root,data=>{
      const vehicles = data.records.filter(record=>record.kind === 'vehicle');
      if (id) {
        const car = vehicles.find(vehicle=>vehicle.id === id);
        if (!car) {
          root.innerHTML = '<p>找不到该车辆。</p>' + action('返回我的车库','#profile/vehicles',true);
          return;
        }
        if (title) vehicleUI.mountAuxiliary(root,key,car.model,car,icon);
        else mountBoundDashboard(root,car,icon,data.welcomeGift);
        return;
      }
      root.innerHTML = vehicleList(vehicles,icon);
      bindGarage(root,vehicles);
    });
  }

  const accountProviderMarks = {
    Google: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.3 2.9-7.5z"/><path fill="#34A853" d="M12 22c2.7 0 4.9-.9 6.7-2.3l-3.3-2.6c-.9.6-2 1-3.4 1a6 6 0 0 1-5.6-4.1H3v2.7A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.4H3a10 10 0 0 0 0 9.2z"/><path fill="#EA4335" d="M12 6a5.3 5.3 0 0 1 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.4l3.4 2.7A6 6 0 0 1 12 6z"/></svg>',
    Apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.3 1.8c.1 1.1-.3 2.3-1 3.1-.7.8-1.7 1.5-2.8 1.4-.1-1.1.4-2.3 1.1-3.1.7-.8 1.8-1.4 2.7-1.4zm4.6 15.8c-.5 1.1-.8 1.6-1.4 2.5-.8 1.1-1.8 2.1-2.9 2.3-1.1 0-1.4-.7-3-.7s-2.1.7-3.2.7c-1.2 0-2.4-1.2-3.2-2.3-2-2.8-2.5-6.7-1.2-8.8 1-1.6 2.5-2.5 4-2.5 1.2 0 2.3.8 3 .8.8 0 1.8-.9 3.3-.9 1.3 0 2.6.7 3.5 1.9-3.1 1.8-2.6 5.8 1.1 7z"/></svg>',
  };
  const extraAccountProviders = [
    ['Instagram','专业账号授权','Instagram 授权面向专业账号，当前 H5 暂未接入。'],
    ['X','暂未开通','X 快捷登录暂未开通，请使用账号密码。'],
    ['WhatsApp','验证码 · 暂未开通','WhatsApp 验证码暂未开通，请使用账号密码。'],
  ];

  function quickSignIn() {
    return `<div class="account-quick" role="group" aria-label="快捷登录">
      ${Object.entries(accountProviderMarks).map(([name,mark])=>`
        <button type="button" aria-label="${name} 快捷登录" data-provider="${name}">${mark}<span>${name}</span></button>`).join('')}
      <button type="button" data-more-providers aria-haspopup="dialog" aria-label="更多登录方式"><span aria-hidden="true">···</span><span>更多</span></button>
    </div>
    <p class="account-quick-status" data-quick-status role="status"></p>
    <dialog class="account-provider-dialog" aria-labelledby="account-provider-title">
      <header><h2 id="account-provider-title">更多登录方式</h2><button type="button" class="action" data-close-providers>关闭</button></header>
      <div class="account-provider-list">${extraAccountProviders.map(([name,state])=>`
        <button type="button" data-provider="${name}"><strong>${name}</strong><small>${state}</small></button>`).join('')}</div>
      <p class="account-quick-status" data-quick-status role="status"></p>
    </dialog>`;
  }

  function bindQuickSignIn(root) {
    const dialog = root.querySelector('.account-provider-dialog');
    root.querySelector('[data-more-providers]').onclick = () => {
      dialog.querySelector('[data-quick-status]').textContent = '';
      dialog.showModal();
    };
    dialog.querySelector('[data-close-providers]').onclick = () => dialog.close();
    for (const button of root.querySelectorAll('[data-provider]')) {
      button.onclick = () => {
        const name = button.dataset.provider;
        const status = (button.closest('dialog') || root).querySelector('[data-quick-status]');
        status.textContent = extraAccountProviders.find(([key])=>key===name)?.[2] ||
          `${name} 快捷登录暂未开通，请使用账号密码。`;
      };
    }
  }

  function mountOwnerTab(page, heading, icon, onSession) {
    const root = outer(page,'爱车','',heading,'');
    loadMember(root,data => {
      if (!data.account) return onSession(false);
      const car = data.records.find(record => record.kind === 'vehicle');
      onSession(true,car?.id);
      if (car) mountBoundDashboard(root,car,icon,data.welcomeGift);
      else root.innerHTML = `<section class="member-card"><h2>还没有绑定车辆</h2>
        <p>绑定后可查看车辆状态和骑行记录。</p></section>
        ${action('绑定车辆','#profile/bind',true)}${action('查看车型','#models/P5')}`;
    });
  }

  function startWelcomeVideo(welcome) {
    const video = welcome.querySelector('video');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const lifecycle = new AbortController();
    const options = {signal:lifecycle.signal};
    video.muted = true;

    function syncPlayback() {
      const automatic = !reduced.matches && !navigator.connection?.saveData;
      if (!window.PXIDAppTabs.foreground() || !automatic || video.error) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = './media/login-ride-loop.mp4';
      video.play().catch(()=>{});
    }

    video.addEventListener('playing',()=>{
      welcome.dataset.videoReady = '';
    },options);
    video.addEventListener('error',()=>{
      delete welcome.dataset.videoReady;
    },options);
    document.addEventListener('visibilitychange',syncPlayback,options);
    window.addEventListener('pxid-tab-visibility',syncPlayback,options);
    window.addEventListener('pageshow',syncPlayback,options);
    window.addEventListener('pagehide',()=>video.pause(),options);
    reduced.addEventListener('change',syncPlayback,options);
    const observer = new MutationObserver(()=>{
      if (welcome.isConnected) return;
      observer.disconnect();
      lifecycle.abort();
      video.pause();
    });
    observer.observe(welcome.parentElement,{childList:true});
    syncPlayback();
  }

  function showAccountWelcome(page, { back, onBrowse, onLogin }) {
    const tabs = window.PXIDAppTabs;
    document.title = '欢迎来到品向智行';
    const methods = [['sms','手机短信'],['email','邮箱'],['password','账号密码']];
    page.innerHTML = `<section class="account-welcome" aria-labelledby="account-welcome-title">
      <img class="account-welcome__photo" src="./media/login-ride-poster.webp" alt="" fetchpriority="high">
      <video class="account-welcome__film" aria-hidden="true" muted playsinline loop preload="none" disablepictureinpicture disableremoteplayback></video>
      <header class="account-welcome__header">
        <img src="./media/logo-white.svg" alt="PXID" width="76" height="19">
        <a href="${back}" class="account-welcome__back">返回</a>
      </header>
      <div class="account-welcome__entry">
        <div class="account-welcome__intro"><h1 id="account-welcome-title" tabindex="-1">欢迎来到品向智行</h1>
          <p>登录后查看车辆、预约及订单。</p></div>
        <section class="account-login__entry" aria-label="登录和注册">
          <div class="account-login__methods" role="tablist" aria-label="登录方式">${methods.map(([id,text])=>`
            <button type="button" id="login-tab-${id}" role="tab" data-login-method="${id}" aria-controls="login-panel-${id}">${text}</button>`).join('')}</div>
          <section id="login-panel-sms" role="tabpanel" aria-labelledby="login-tab-sms" hidden>
            <p class="account-login__note">短信验证码暂未开通，请使用账号密码。</p>
          </section>
          <section id="login-panel-email" role="tabpanel" aria-labelledby="login-tab-email" hidden>
            <p class="account-login__note">邮箱验证码暂未开通，请使用账号密码。</p>
          </section>
          <section id="login-panel-password" role="tabpanel" aria-labelledby="login-tab-password" hidden>
            <form class="member-form" data-password-form>
              <fieldset class="account-login__intent" aria-label="账号操作">
                <label><input type="radio" name="accountAction" value="login" checked><span>已有账号</span></label>
                <label><input type="radio" name="accountAction" value="register"><span>新用户注册</span></label>
              </fieldset>
              <div class="account-login__fields">
                <label><span>账号</span><input name="username" type="text" autocomplete="username"
                  autocapitalize="none" spellcheck="false" minlength="4" maxlength="24" required></label>
                <label><span>密码</span><input name="password" type="password" autocomplete="current-password"
                  maxlength="72" required></label>
              </div>
              <p class="account-login__note" id="account-registration-hint" hidden>账号至少 4 位，可用英文字母、数字及 . _ -。密码至少 8 位。</p>
              <p class="member-state" role="status"></p>
              <button class="action account-login__submit" type="submit">登录</button>
            </form>
          </section>
        </section>
        ${quickSignIn()}
        <button type="button" class="account-welcome__browse">先看看车型</button>
      </div>
    </section>`;
    const welcome = page.querySelector('.account-welcome');
    const formPanel = welcome.querySelector('.account-login__entry');
    const buttons = [...formPanel.querySelectorAll('[data-login-method]')];
    function select(id, focus = false) {
      for (const button of buttons) {
        const current = button.dataset.loginMethod === id;
        button.setAttribute('aria-selected',String(current));
        button.tabIndex = current ? 0 : -1;
        formPanel.querySelector('#' + button.getAttribute('aria-controls')).hidden = !current;
        if (current && focus) button.focus();
      }
    }
    buttons.forEach((button,index)=>{
      button.onclick = () => select(button.dataset.loginMethod);
      button.onkeydown = event => {
        const movement = {ArrowLeft:-1,ArrowRight:1};
        if (!Object.hasOwn(movement,event.key)) return;
        event.preventDefault();
        select(buttons[(index+buttons.length+movement[event.key])%buttons.length].dataset.loginMethod,true);
      };
    });
    select('password');
    const form = formPanel.querySelector('[data-password-form]');
    const { username, password } = form.elements;
    const submit = form.querySelector('[type=submit]');
    const status = form.querySelector('[role=status]');
    const hint = form.querySelector('#account-registration-hint');
    form.querySelector('.account-login__intent').onchange = () => {
      const registering = form.elements.accountAction.value === 'register';
      password.value = '';
      password.autocomplete = registering ? 'new-password' : 'current-password';
      password.minLength = registering ? 8 : 1;
      username.autocomplete = registering ? 'section-signup username' : 'username';
      hint.hidden = !registering;
      for (const field of [username,password]) {
        if (registering) field.setAttribute('aria-describedby',hint.id);
        else field.removeAttribute('aria-describedby');
      }
      submit.textContent = registering ? '注册并登录' : '登录';
      status.textContent = '';
    };
    bindAction(form,async ({accountAction,username,password})=>{
      await window.PXIDCart.read();
      return window.PXIDAccount.submit(accountAction,{username,password});
    },onLogin,'正在验证账号…');
    bindQuickSignIn(welcome);
    welcome.querySelector('.account-welcome__back').onclick = event => {
      if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (history.state?.pxidAppBack && (back === '#profile' || history.state?.pxidStartupForm)) {
        event.preventDefault();
        history.back();
      } else if (back === '#profile' && tabs.returnToShell?.()) event.preventDefault();
    };
    welcome.querySelector('.account-welcome__browse').onclick = () => {
      onBrowse();
      if (!tabs.finishStartupLogin('browse')) location.assign(tabs.href('models/P5'));
    };
    startWelcomeVideo(welcome);
    welcome.querySelector('h1').focus({preventScroll:true});
  }

  function logoutForm() {
    return `<form class="member-form" data-profile-logout>
      <p class="member-state" role="status"></p><button class="action" type="submit">退出登录</button>
    </form>`;
  }

  function bindLogout(root) {
    bindAction(root.querySelector('[data-profile-logout]'),()=>window.PXIDAccount.submit('logout'),()=>{
      try { localStorage.removeItem('pxid_nick'); } catch {}
      window.PXIDAppTabs?.ownerChanged?.(false);
      location.replace('#profile');
    },'正在退出…');
  }

  function openAccount(page, heading, next) {
    const draft = next === 'bind' ? vehicleDraft() : null;
    const query = new URLSearchParams(location.search);
    const configurationId = Number(query.get('configuration'));
    const model = query.get('model');
    let checkout;
    if (next === 'purchase' && Number.isSafeInteger(configurationId) && configurationId > 0 &&
        Object.hasOwn(window.PXIDCatalog.models,model)) {
      checkout = new URL('../shop-detail.html',location.href);
      checkout.searchParams.set('id','model-' + model.toLowerCase());
      checkout.searchParams.set('configuration',String(configurationId));
    }
    const back = checkout ? './configurator/?from=profile#config-done' : draft ? vehicleBindEntry(draft) : '#profile';
    page.innerHTML = '<section class="detail-body member-content"></section>';
    function resumeAction() {
      if (checkout) location.replace(checkout.href);
      else if (draft) location.replace(vehicleConfirmation(draft));
      else return false;
      return true;
    }
    function render(data) {
      if (data.account) {
        if (resumeAction() || window.PXIDAppTabs?.finishStartupLogin?.()) return;
        const root = outer(page,'账号管理',back,heading,'');
        root.innerHTML = `<div class="member-card"><h2>${escape(data.account)}</h2><p>已登录品向智行 H5</p></div>` + logoutForm();
        bindLogout(root);
        return;
      }
      showAccountWelcome(page,{
        back,
        onBrowse:()=>{ if (next === 'bind') setVehicleDraft(null); },
        onLogin:()=>{
          try { localStorage.removeItem('pxid_nick'); } catch {}
          if (!resumeAction() && !window.PXIDAppTabs?.finishStartupLogin?.()) location.hash = 'profile';
        },
      });
    }
    loadMember(page.querySelector('.member-content'),render);
  }

  function openAddress(page, heading) {
    const root = outer(page,'收货地址','#profile',heading,'');
    async function load() {
      showState(root,'正在读取收货地址…');
      try {
        const data = await window.PXIDCommerce.address();
        if (!root.isConnected) return;
        const address = data || {};
        root.innerHTML = `<form class="member-form"><label>收货人<input name="recipient" autocomplete="shipping name"
          value="${escape(address.recipient)}" maxlength="32" required></label>
          <label>联系电话<input name="phone" type="tel" autocomplete="shipping tel"
          value="${escape(address.phone)}" maxlength="25" required></label>
          <label>详细地址<textarea name="street" autocomplete="shipping street-address" maxlength="200" required>${escape(address.street)}</textarea></label>
          <p class="member-state" role="status"></p><button class="action action-dark" type="submit">保存收货地址</button></form>
          <form class="member-form" data-remove-address ${data ? '' : 'hidden'}><p class="member-state" role="status"></p>
          <button class="action" type="submit">清除默认地址</button></form>`;
        const removeForm = root.querySelector('[data-remove-address]');
        bindAction(root.querySelector('form'),fields=>window.PXIDCommerce.address({address:fields}),(_,state)=>{
          state.textContent = '默认收货地址已保存';
          removeForm.hidden = false;
        });
        bindAction(removeForm,()=>window.PXIDCommerce.address({action:'remove'}),load);
      } catch {
        if (!root.isConnected) return;
        showState(root,'暂时无法读取收货地址');
        const retry = Object.assign(document.createElement('button'),{ type:'button', className:'action', textContent:'重试' });
        retry.onclick = load;
        root.append(retry);
      }
    }
    load();
  }

  function openFavorites(page, heading) {
    const root = outer(page,'我的收藏','#profile',heading,'');
    const paths = { post:'post-detail', article:'article-detail', product:'shop-detail' };
    async function load() {
      showState(root,'正在读取收藏…');
      try {
        const entries = await api.favorites();
        if (!root.isConnected) return;
        root.innerHTML = entries.length ? links(entries.map(item=>[
          escape(item.title), '../' + paths[item.kind] + '.html?id=' + encodeURIComponent(item.target),
        ])) : '<p>还没有收藏</p>' + links([['浏览发现','../recommend.html'],['逛逛精选商城','../featured.html']]);
      } catch {
        if (!root.isConnected) return;
        showState(root,'暂时无法读取收藏');
        const retry = Object.assign(document.createElement('button'),{ type:'button', className:'action', textContent:'重试' });
        retry.onclick = load;
        root.append(retry);
      }
    }
    load();
  }

  function openRide(page, id, back, heading) {
    const rides = window.PXIDDemoRides;
    const selected = id === 'demo' ? rides[0] : window.PXIDRideData.find(id);
    if (selected) {
      return outer(page,'骑行详情','#profile/ride',heading,
        `<pxid-ride-replay data-ride-id="${selected.id}"></pxid-ride-replay>`);
    }
    const card = ride => {
      const date = `${Number(ride.day.slice(5, 7))} 月 ${Number(ride.day.slice(8))} 日`;
      return `<li class="ride-history-card">
        <pxid-ride-preview data-ride-id="${ride.id}" aria-hidden="true"></pxid-ride-preview>
        <div class="ride-history-card__copy">
          <div class="ride-history-card__heading">
            <a href="#profile/ride/${ride.id}" title="${escape(ride.title)}">${escape(ride.title)}</a>
            <time datetime="${ride.day}T${ride.time}:00+08:00">${date} ${ride.time}</time>
          </div>
          <dl class="ride-history-card__metrics">
            <div class="ride-history-card__distance"><dt>里程</dt><dd>${ride.km.toFixed(1)} <small>km</small></dd></div>
            <div><dt>用时</dt><dd>${ride.minutes} <small>分钟</small></dd></div>
            <div><dt>均速</dt><dd>${ride.average.toFixed(1)} <small>km/h</small></dd></div>
            <div><dt>耗电</dt><dd>${ride.wh} <small>Wh</small></dd></div>
          </dl>
        </div>
        <span class="ride-history-card__arrow" aria-hidden="true">›</span>
      </li>`;
    };
    const root = outer(page,'骑行记录',back,heading,`
      <pxid-ride-stats></pxid-ride-stats>
      <div class="ride-history-wrap">
        <ul class="ride-history" aria-label="骑行记录列表"></ul>
        <p class="ride-history-credit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></p>
      </div>
      <p class="ride-history__empty" hidden>这段时间没有骑行记录</p>
      <pxid-ride-achievements></pxid-ride-achievements>`);
    const stats = root.querySelector('pxid-ride-stats');
    const historyList = root.querySelector('.ride-history-wrap');
    const list = historyList.querySelector('.ride-history');
    const empty = root.querySelector('.ride-history__empty');
    function showPeriod() {
      const {periodStart,periodEnd} = stats.dataset;
      const visible = rides.filter(ride=>periodStart <= ride.day && ride.day < periodEnd);
      list.innerHTML = visible.map(card).join('');
      historyList.hidden = !visible.length;
      empty.hidden = Boolean(visible.length);
    }
    stats.addEventListener('pxid-ride-period',showPeriod);
    showPeriod();
  }

  function openVirtual(page, model, heading, icon, key) {
    const vehicleUI = window.PXIDVehicleDashboard;
    const title = vehicleUI.titleOf(key);
    const back = title ? vehicleUI.address(model) : '#models/' + model;
    const root = outer(page,title || '虚拟体验',back,heading,'');
    if (title) vehicleUI.mountAuxiliary(root,key,model,null,icon);
    else vehicleUI.mount(root,{ model, icon });
  }

  function vehicleSubpage(key) {
    if (key !== 'inspect') return key;
    history.replaceState(history.state,'',location.hash+'/result');
    return 'inspect/result';
  }

  function mount(page, view, key, id, model, heading, icon, extra, changeTheme) {
    const back = view === 'profile' ? '#profile' : '#service';
    if (view === 'virtual') return openVirtual(page,model,heading,icon,vehicleSubpage([id,...extra].join('/')));
    if (Object.hasOwn(labels,key)) return openRecords(page,key,id,back,heading);
    if (key === 'login') return openAccount(page,heading,id);
    if (key === 'bind') return openVehicleBinding(page,view,id,back,heading,icon);
    if (key === 'bind-confirm') return openVehicleConfirmation(page,heading,icon);
    if (key === 'activity-scan') {
      return outer(page,'扫码参加活动','#profile/scan',heading,`<p>识别活动码后可查看活动详情。</p>` +
        action('识别演示活动码','../activity-detail.html?id=' + encodeURIComponent(activities[0].id),true));
    }
    if (key === 'vehicles') return openVehicles(page,id,heading,icon,id ? vehicleSubpage(extra.join('/')) : '');
    if (key === 'address') return openAddress(page,heading);
    if (key === 'favorites') return openFavorites(page,heading);
    if (key === 'ride') return openRide(page,id,back,heading);
    if (key === 'settings') return openSettings(page,heading,icon,changeTheme);
    if (Object.hasOwn(personalTitles,key)) return openPersonal(page,key,id,back,heading,icon);
    if (key === 'care') {
      const step = id === 'renew' || id === 'result' ? id : '';
      return openCare(page,step,step ? extra[0] : id,back,heading,icon);
    }
    if (key === 'data') return openDataRenewal(page,id,back,heading);
    if (key === 'rescue') return openRescue(page,heading,icon);
    if (key === 'position') {
      const root = outer(page,'车辆位置','#service/rescue',heading,'');
      return window.PXIDVehicleDashboard.mountPosition(root,icon);
    }
    if (key === 'inspect') {
      const root = outer(page,'检测结果',back,heading,'');
      return window.PXIDVehicleDashboard.mountAuxiliary(root,'inspect/result',model,null,icon);
    }
    if (['booking','nearby-stores','store'].includes(key)) return openStoreBooking(page,key,id,model,extra,heading,icon);
    if (['trial','feedback','repair'].includes(key)) return openForm(page,key,id,model,back,heading);
    if (Object.hasOwn(staticPages,key)) {
      const [title,copy,items] = staticPages[key];
      return outer(page,title,back,heading,(copy ? `<p>${copy}</p>` : '') + links(items));
    }
  }

  window.PXIDMemberPages = {
    has: key => Object.hasOwn(staticPages,key) || Object.hasOwn(labels,key) || Object.hasOwn(personalTitles,key) ||
      ['login','bind','bind-confirm','activity-scan','vehicles','address','favorites','ride','care','data','rescue','position','inspect',
        'booking','trial','feedback','repair','nearby-stores','store'].includes(key),
    mount, mountOwnerTab, mountModelGift,
  };
})();
