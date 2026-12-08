(() => {
  'use strict';

  const { models } = window.PXIDCatalog;
  const productPhotos = {
    P1: './configurator/media/p1-chooser-wide.webp',
    P5: './configurator/media/legacy-35.jpg',
    G1: './configurator/media/g1-chooser-wide.webp',
    P2: './configurator/media/legacy-19.jpg',
    P3: './configurator/media/legacy-22.jpg',
    P4: './configurator/media/legacy-32.jpg',
    P9: './configurator/media/legacy-40.jpg',
    P6: '../assets/v2/model-p6.jpg',
  };
  const modeled = new Set(['P2','P4','P5','P9']);
  const demo = { range:58, charge:76, odometer:2912, lastServiceOdometer:1840, daysSinceService:58 };
  const cycle = { km:1000, days:90 };
  const remainingKm = cycle.km - (demo.odometer - demo.lastServiceOdometer);
  const remainingDays = cycle.days - demo.daysSinceService;
  const isDue = remainingKm <= 0 || remainingDays <= 0;
  const isOverdue = remainingKm < 0 || remainingDays < 0;
  const cycleStatus = remainingKm < 0 ? '里程超期' : remainingDays < 0 ? '时间超期' :
    remainingKm === 0 ? '里程到期' : remainingDays === 0 ? '时间到期' : '未到期';
  const defaultTools = ['position','ride','inspect','fence'];
  const toolsKey = 'pxid-h5-owner-tools';
  const lockKey = 'pxid-h5-owner-lock-style';
  const styles = { slide:'滑动确认', hold:'长按操作', tap:'点击确认' };
  const auxiliaryTitles = {
    details:'车辆详情', position:'车辆位置', 'inspect/result':'检测结果',
    fence:'电子围栏', settings:'用车工具设置', 'lock-style':'用车工具设置',
    'vehicle-settings':'车辆设置', 'vehicle-settings/share':'车辆设置', novice:'车辆设置',
  };
  const tools = {
    position:['车辆位置','pin','查看示例位置'], ride:['我的骑行','route','查看统计与回放','#profile/ride'],
    inspect:['车辆检测','shield','开始自检并查看结果'], fence:['电子围栏','pin','管理演示围栏'],
    novice:['新手保护','shield','了解新手用车限制'], maintenance:['用车保养','wrench','查看保养与预约'],
    manual:['车辆说明书','book','查找车型说明书'], care:['品向 Care','shield','查看车辆权益'],
    data:['流量卡','file','查看流量状态','#service/data'],
    'customer-service':['在线客服','headset','查找帮助与反馈','#service/customer-service'],
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
  }[char]));
  const photo = model => Object.hasOwn(productPhotos,model) ? productPhotos[model] : './media/p2-white.jpg';
  const cutout = model => {
    if (model === 'P2') return './media/p2-profile-dark.webp';
    return Object.hasOwn(productPhotos,model) ? './media/' + model.toLowerCase() + '-garage-cutout.webp' : '';
  };
  const nameOf = model => models[model]?.name || (model === 'P6' ? 'Mantis P6' : model);
  const titleOf = key => Object.hasOwn(auxiliaryTitles,key) ? auxiliaryTitles[key] : '';
  const configurationOf = car => car?.configuration?.model === car?.model && Array.isArray(car?.configuration?.lines)
    ? car.configuration : null;
  const address = (model,car) => car ? '#profile/vehicles/' + encodeURIComponent(car.id) : '#virtual/' + model;
  const stateKey = (model,car) => 'pxid-h5-demo-control:' + (car?.id || model);
  const number = value => value.toLocaleString('zh-CN');
  const remaining = (value,unit) => value === 0 ? '已到期' : `${value > 0 ? '剩余' : '超出'} ${number(Math.abs(value))} ${unit}`;
  const dueReasons = [
    remainingKm < 0 ? `已超过保养里程 ${number(Math.abs(remainingKm))} km` : remainingKm === 0 ? '已达到保养里程' : '',
    remainingDays < 0 ? `已超过保养周期 ${number(Math.abs(remainingDays))} 天` : remainingDays === 0 ? '已达到时间周期' : '',
  ].filter(Boolean);
  const maintenanceReading = {
    due:isDue,
    title:isOverdue ? '保养已超期' : '保养已到期',
    status: `<span class="vehicle-cycle-status" data-due="${isDue}">${cycleStatus}</span>`,
    timing: `<dl class="vehicle-cycle-metrics">
      <div><dt>里程周期</dt><dd data-due="${remainingKm <= 0}">${remaining(remainingKm,'km')}</dd></div>
      <div><dt>时间周期</dt><dd data-due="${remainingDays <= 0}">${remaining(remainingDays,'天')}</dd></div>
    </dl>`,
    cycle: `示例周期为 ${number(cycle.km)} km 或 ${cycle.days} 天，以先到为准。`,
    reminder: isDue ? dueReasons.join('，') + '，请尽快预约保养。' : '按当前里程和时间查看下次保养。',
  };

  function read(storage, key, fallback) {
    try { return JSON.parse(storage.getItem(key)) ?? fallback; } catch { return fallback; }
  }

  function write(storage, key, value) {
    try {
      storage.setItem(key,JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  function stateFor(model,car) {
    return { locked:true, fence:false, ...read(sessionStorage,stateKey(model,car),{}) };
  }

  function preferredTools() {
    const saved = read(localStorage,toolsKey,[]);
    return Array.isArray(saved) && saved.length === 4 && new Set(saved).size === 4 && saved.every(id=>Object.hasOwn(tools,id))
      ? saved : [...defaultTools];
  }

  function preferredLock() {
    const saved = read(localStorage,lockKey,'slide');
    return Object.hasOwn(styles,saved) ? saved : 'slide';
  }

  const bookingAddress = (model,car) => `#service/booking/${encodeURIComponent(model)}/${encodeURIComponent(car.id)}`;
  const maintenanceNotice = car => isDue ? {
    key:`pxid-h5-maintenance-notice:${car.id}:${demo.lastServiceOdometer}`,
    booking:bookingAddress(car.model,car),
    model:car.model,
  } : null;
  const noticePreferences = notice => read(localStorage,notice.key,{});
  const shownMaintenance = new Set();
  const oneDay = 86_400_000;

  function setNoticeMuted(notice,muted) {
    if (!write(localStorage,notice.key,{muted})) return false;
    if (!muted) shownMaintenance.delete(notice.key);
    return true;
  }

  function maintenanceCycle(model,car,icon) {
    return `<section class="vehicle-tool-section vehicle-maintenance" data-due="${isDue}"
      id="owner-vehicle-data" aria-labelledby="owner-maintenance-title">
      <div class="vehicle-section-heading"><h2 id="owner-maintenance-title" tabindex="-1">保养周期</h2>
        ${maintenanceReading.status}</div>
      ${isDue ? `<div class="vehicle-maintenance__warning">${icon('warning')}<div><strong>${maintenanceReading.title}</strong>
        <p>${maintenanceReading.reminder}</p></div></div>` : ''}
      ${maintenanceReading.timing}
      <p>${maintenanceReading.cycle}</p>
      ${vehicleLink(bookingAddress(model,car),'预约保养',true)}
    </section>`;
  }

  function maintenanceDialog(notice,icon) {
    return `<dialog class="vehicle-maintenance-dialog" aria-labelledby="vehicle-maintenance-dialog-title">
      <div class="vehicle-maintenance-dialog__icon">${icon('bell-alert')}</div>
      <h2 id="vehicle-maintenance-dialog-title">${maintenanceReading.title}</h2>
      <div class="vehicle-maintenance-dialog__content" data-maintenance-summary>
        <p>${escape(notice.model)} · ${maintenanceReading.reminder}</p>
        ${vehicleLink(notice.booking,'预约保养',true)}
        <div class="vehicle-maintenance-dialog__actions">
          <button type="button" class="action" data-maintenance-snooze>稍后提醒</button>
          <button type="button" class="action" data-maintenance-mute>不再提醒</button>
        </div>
      </div>
      <div class="vehicle-maintenance-dialog__content" data-maintenance-confirm hidden>
        <p>因未按随车说明书要求保养造成的相关部件损坏，可能不在质保范围内。具体以随车三包凭证及适用规定为准。</p>
        <p class="vehicle-maintenance-dialog__hint">确认后关闭本周期的保养弹窗。保养提醒可在消息通知中查看。</p>
        <div class="vehicle-maintenance-dialog__actions">
          <button type="button" class="action" data-maintenance-cancel>返回</button>
          <button type="button" class="action action-dark" data-maintenance-apply>确认不再提醒</button>
        </div>
        <p class="member-state" role="status"></p>
      </div>
    </dialog>`;
  }

  function bindMaintenanceDialog(root,notice) {
    const dialog = root.querySelector('.vehicle-maintenance-dialog');
    const title = dialog.querySelector('h2');
    const summary = dialog.querySelector('[data-maintenance-summary]');
    const confirm = dialog.querySelector('[data-maintenance-confirm]');
    const notification = confirm.querySelector('[role=status]');
    const mute = summary.querySelector('[data-maintenance-mute]');
    const cancel = confirm.querySelector('[data-maintenance-cancel]');
    function show() {
      const {muted,until} = noticePreferences(notice);
      if (!root.isConnected || muted || until > Date.now() || shownMaintenance.has(notice.key) ||
          !window.PXIDAppTabs.foreground() || document.querySelector('dialog[open]')) return;
      dialog.showModal();
      shownMaintenance.add(notice.key);
    }
    function snooze() {
      write(localStorage,notice.key,{muted:false,until:Date.now()+oneDay});
    }
    function showConfirmation(confirming) {
      summary.hidden = confirming;
      confirm.hidden = !confirming;
      title.textContent = confirming ? '关闭本周期的保养弹窗？' : maintenanceReading.title;
      (confirming ? cancel : mute).focus();
    }
    dialog.addEventListener('cancel',event=>{
      if (confirm.hidden) snooze();
      else { event.preventDefault(); showConfirmation(false); }
    });
    dialog.querySelector('[data-maintenance-snooze]').onclick = () => { snooze(); dialog.close(); };
    dialog.querySelector('a').onclick = () => { snooze(); dialog.close(); };
    mute.onclick = () => showConfirmation(true);
    cancel.onclick = () => showConfirmation(false);
    confirm.querySelector('[data-maintenance-apply]').onclick = () => {
      if (setNoticeMuted(notice,true)) dialog.close();
      else notification.textContent = '暂时无法保存提醒设置，请重试。';
    };
    root.addEventListener('pxid-vehicle-visible',show);
    show();
  }

  function modelStage(model, name, settings, icon) {
    const viewer = modeled.has(model) ? `
      <div class="vehicle-model-slot" data-vehicle-model="${model}" data-model-kind="owner" data-model-options="{}">
        <span class="vehicle-model-hint">拖动旋转 · 双指缩放</span>
      </div>` : '';
    return `<div class="vehicle-stage">
      <img src="${cutout(model) || photo(model)}" alt="${escape(name)} 整车" decoding="async"${cutout(model) ? ' data-cutout' : ''}>
      ${viewer}
      <a class="vehicle-settings-link" href="${settings}" aria-label="车辆设置" title="车辆设置">${icon('gear')}</a>
    </div>`;
  }

  function mount(root, { model, car, icon }) {
    const name = nameOf(model);
    const active = stateFor(model,car);
    const base = address(model,car);
    const inspection = base + '/inspect/result';
    const carePage = '#service/care/' + encodeURIComponent(car?.id || model);
    const maintenancePage = `#service/maintenance/${encodeURIComponent(model)}${car ? '/' + encodeURIComponent(car.id) : ''}`;
    const manualPage = '#service/manual/' + encodeURIComponent(model);
    const toolLinks = { inspect:inspection, care:carePage, maintenance:maintenancePage, manual:manualPage };
    const style = preferredLock();
    const next = icon('next');
    const care = car ? (window.PXIDDemoRenewals?.careSummary().title ?? '权益即将到期') : '';
    const notice = car && maintenanceNotice(car);
    const fence = window.PXIDVehicleFence.read(model,car,active.fence);
    let feedbackTimer;
    let holdTimer;
    root.classList.add('vehicle-dashboard');
    root.innerHTML = `
      <header class="vehicle-headline">
        <div>
          <h2${car ? ` aria-label="${escape(name)}"` : ''}>${car ? `<a href="#profile/vehicles" aria-label="${escape(name)}，选择车辆">${escape(model)}${icon('down')}</a>` : escape(name)}</h2>
          <span class="vehicle-connection">${car ? '车辆在线 · 演示' : '虚拟车辆 · 演示数据'}</span>
        </div>
        ${car ? `<div class="vehicle-headline__actions">
          <a href="${inspection}" aria-label="开始自检" title="开始自检">${icon('diagnostics')}</a>
          <a href="#profile/scan" aria-label="扫码">${icon('scan')}</a>
          <a href="#profile/messages" aria-label="消息通知${notice ? '，有保养提醒' : ''}"${notice ? ' data-maintenance-bell' : ''}>
            ${icon(notice ? 'bell-alert' : 'bell')}</a>
        </div>` : ''}
      </header>
      ${modelStage(model,name,base+'/vehicle-settings',icon)}
      <div class="vehicle-panel">
        <dl class="vehicle-readings">
          <div><dt>预计续航</dt><dd>${demo.range}<small>km</small></dd></div>
          <div><dt>剩余电量</dt><dd class="vehicle-charge">
            <span>${demo.charge}<small>%</small></span>
            <span class="vehicle-battery" aria-hidden="true"><i style="width:${demo.charge}%"></i></span>
          </dd></div>
        </dl>
        <div class="vehicle-controls">
          <button type="button" data-vehicle-find>${icon('sound')}<span>寻车</span></button>
          <div class="vehicle-lock" data-locked="true">
            <span class="vehicle-lock__thumb" aria-hidden="true"></span>
            <div class="vehicle-lock__copy" aria-hidden="true"><strong></strong><small></small></div>
            <span class="vehicle-lock__end" aria-hidden="true"></span>
            <input type="range" min="0" max="100" value="0">
          </div>
          <div class="vehicle-lock-options" hidden>
            <span class="vehicle-lock-state"></span><button type="button" class="vehicle-lock-button"></button>
          </div>
        </div>
        ${car ? `<div class="vehicle-mileage">
          <span>总里程 <strong>${number(demo.odometer)} km</strong></span>
          <button type="button" aria-controls="owner-vehicle-data" data-due="${isDue}">${isDue ? cycleStatus : '保养周期'}${icon('down')}</button>
        </div>` : `<a class="vehicle-detail-link" href="${base}/details">
          ${icon('info')}<span><strong>车辆详情</strong><small>查看里程、锁车状态和电量</small></span>${next}
        </a>`}
      </div>
      <section class="vehicle-tool-section">
        <div class="vehicle-section-heading"><h2>用车工具</h2><a href="${base}/settings" aria-label="更多用车工具">更多${next}</a></div>
        <div class="vehicle-tools">${preferredTools().map(id=>{
          const [label,glyph,copy,link] = tools[id];
          const caption = id === 'fence' ? (fence.enabled ? '已开启' : '未开启') : id === 'care' && car ? care : copy;
          const target = toolLinks[id] || link || base + '/' + id;
          return `<a href="${target}">${icon(glyph)}<strong>${label}</strong><small>${caption}</small></a>`;
        }).join('')}</div>
      </section>
      ${car ? maintenanceCycle(model,car,icon) : `<section class="vehicle-tool-section">
        <h2>车辆养护</h2>
        <ul class="item-list">
          <li><a class="item-row" href="${maintenancePage}"><span>用车保养</span>${next}</a></li>
          <li><a class="item-row" href="${manualPage}"><span>车辆说明书</span>${next}</a></li>
          <li><a class="item-row" href="${base}/novice"><span>新手保护</span>${next}</a></li>
          <li><a class="item-row" href="${carePage}"><span>品向 Care</span>${next}</a></li>
        </ul>
      </section>
      <a class="action vehicle-exit" href="#models/${model}">退出虚拟体验</a>`}
      <p class="vehicle-toast" role="status"></p>
      ${notice ? maintenanceDialog(notice,icon) : ''}`;
    const art = root.querySelector('.vehicle-stage img');
    art.addEventListener('error',()=>{
      art.removeAttribute('data-cutout');
      art.src = photo(model);
    },{once:true});

    const slider = root.querySelector('.vehicle-lock');
    const range = slider.querySelector('input');
    const title = slider.querySelector('strong');
    const instruction = slider.querySelector('small');
    const thumb = slider.querySelector('.vehicle-lock__thumb');
    const trackEnd = slider.querySelector('.vehicle-lock__end');
    const lockOptions = root.querySelector('.vehicle-lock-options');
    const lockStatus = root.querySelector('.vehicle-lock-state');
    const alternate = root.querySelector('.vehicle-lock-button');
    const find = root.querySelector('[data-vehicle-find]');
    const feedback = root.querySelector('[role=status]');
    const stateLabel = () => active.locked ? '已锁车' : '已解锁';

    function showFeedback(message, finding = false) {
      clearTimeout(feedbackTimer);
      find.toggleAttribute('data-finding',finding);
      feedback.textContent = message;
      feedbackTimer = setTimeout(() => {
        find.removeAttribute('data-finding');
        feedback.textContent = '';
      },2300);
    }

    function syncSlider() {
      slider.dataset.locked = String(active.locked);
      range.value = active.locked ? '0' : '100';
      thumb.innerHTML = icon(active.locked ? 'lock' : 'unlock');
      trackEnd.innerHTML = icon(active.locked ? 'unlock' : 'lock');
      title.textContent = stateLabel();
      instruction.textContent = active.locked ? '向右滑动解锁' : '向左滑动锁车';
      range.setAttribute('aria-label',`${stateLabel()}，${instruction.textContent}`);
      slider.style.setProperty('--lock-progress',range.value + '%');
      lockOptions.dataset.locked = String(active.locked);
      lockStatus.innerHTML = icon(active.locked ? 'lock' : 'unlock') + `<span>${stateLabel()}</span>`;
      const prefix = style === 'hold' ? '长按' : car ? '' : '点击';
      alternate.innerHTML = icon(active.locked ? 'unlock' : 'lock') + `<span>${prefix}${active.locked ? '解锁' : '锁车'}</span>`;
    }

    function toggleLock() {
      active.locked = !active.locked;
      write(sessionStorage,stateKey(model,car),active);
      syncSlider();
      showFeedback(`演示车辆${stateLabel()}`);
    }

    find.onclick = () => showFeedback('已触发演示寻车',true);
    if (car) {
      const maintenance = root.querySelector('#owner-vehicle-data');
      root.querySelector('.vehicle-mileage button').onclick = () => {
        maintenance.querySelector('h2').focus({preventScroll:true});
        maintenance.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
      };
    }
    range.addEventListener('input', () => slider.style.setProperty('--lock-progress',range.value + '%'));
    range.addEventListener('change', () => {
      const reached = active.locked ? Number(range.value) >= 67 : Number(range.value) <= 33;
      if (reached) toggleLock();
      else syncSlider();
    });
    range.addEventListener('pointercancel',syncSlider);
    range.addEventListener('keydown', event => {
      const actions = active.locked ? ['ArrowRight','ArrowUp','End'] : ['ArrowLeft','ArrowDown','Home'];
      if (!actions.includes(event.key) && event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat) toggleLock();
    });
    slider.hidden = style !== 'slide';
    lockOptions.hidden = style === 'slide';
    if (style === 'tap') alternate.onclick = toggleLock;
    if (style === 'hold') {
      alternate.addEventListener('pointerdown',event=>{
        if (event.button !== 0) return;
        alternate.setPointerCapture(event.pointerId);
        alternate.classList.add('is-holding');
        holdTimer = setTimeout(()=>{
          alternate.classList.remove('is-holding');
          if (alternate.isConnected) toggleLock();
        },900);
      });
      for (const event of ['pointerup','pointercancel','lostpointercapture']) alternate.addEventListener(event,()=>{
        clearTimeout(holdTimer);
        alternate.classList.remove('is-holding');
      });
      alternate.onclick = event=>{ if (event.detail === 0) toggleLock(); };
    }
    syncSlider();
    if (notice) bindMaintenanceDialog(root,notice);

    if (modeled.has(model)) {
      import('./configurator/viewer/review-bridge.js?v=5').catch(() => {
        // The catalog photo remains visible when the 3D viewer is unavailable.
      });
    }
  }

  const vehicleLink = (href,label,primary=false) => `<a class="action vehicle-action${primary ? ' action-dark' : ''}" href="${href}">${label}</a>`;
  const readings = items => `<dl class="member-record">${items.map(([name,value])=>`<div><dt>${escape(name)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
  const configurationDate = new Intl.DateTimeFormat('zh-CN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Shanghai'});

  function mountVehicleConfiguration(section,model,car,status,onChange) {
    const configuration = configurationOf(car);
    const specs = models[model]?.specs ?? [];
    section.innerHTML = `
      <div class="vehicle-detail__section-head">
        <h2 tabindex="-1">${configuration ? '定制配置' : '车辆配置'}</h2>
        ${configuration ? '<span class="vehicle-detail__custom">已关联方案</span>' : specs.length ? '<span>车型参考规格</span>' : ''}
      </div>
      ${configuration ? readings(configuration.lines) : specs.length ? readings(specs) : '<p>暂无配置资料</p>'}
      ${car && Object.hasOwn(models,model) ? `<details class="vehicle-detail__configuration-picker">
        <summary>${configuration ? '更换定制方案' : '关联定制方案'}<span aria-hidden="true">⌄</span></summary>
        <div data-vehicle-plan-picker></div>
      </details>` : ''}`;
    const picker = section.querySelector('details');
    if (!picker) return;
    const area = picker.querySelector('[data-vehicle-plan-picker]');
    async function loadPlans() {
      area.innerHTML = '<p class="member-state" role="status">正在读取定制方案…</p>';
      try {
        const plans = (await window.PXIDConfigurations.list(model))
          .filter(plan=>plan.model===model && Number.isSafeInteger(plan.id) && plan.id!==configuration?.id && Array.isArray(plan.lines));
        if (!section.isConnected) return;
        if (!plans.length) {
          area.innerHTML = '<p>暂无可关联的同车型方案。</p>';
          return;
        }
        area.innerHTML = `<form class="member-form">
          <label>选择已保存的方案<select name="configuration">${plans.map(plan=>
            `<option value="${plan.id}">${escape(configurationDate.format(plan.savedAt))} · ${escape(plan.lines[0]?.[1] || nameOf(model))}</option>`).join('')}</select></label>
          <div data-vehicle-plan-preview></div>
          <p class="member-state" role="status"></p>
          <button type="submit" class="action action-dark">关联到这辆车</button>
        </form>`;
        const form = area.querySelector('form');
        const select = form.elements.configuration;
        const button = form.querySelector('button');
        const pending = form.querySelector('[role=status]');
        const selected = () => plans.find(plan=>plan.id===Number(select.value));
        const preview = () => { form.querySelector('[data-vehicle-plan-preview]').innerHTML = readings(selected().lines); };
        select.onchange = preview;
        preview();
        form.onsubmit = async event => {
          event.preventDefault();
          if (button.disabled) return;
          button.disabled = select.disabled = true;
          pending.textContent = '正在关联…';
          try {
            const result = await window.PXIDMember.submit('vehicle-configuration',{
              vehicleId:car.id,configurationId:selected().id,previousConfigurationId:configuration?.id ?? null,
            });
            if (!section.isConnected) return;
            mountVehicleConfiguration(section,model,result.record,status,onChange);
            onChange?.(result.record);
            section.querySelector('h2').focus({preventScroll:true});
            status.textContent = '定制方案已关联到这辆车';
          } catch (error) {
            button.disabled = select.disabled = false;
            pending.textContent = error.message || '暂时无法关联，请重试';
          }
        };
      } catch {
        if (!section.isConnected) return;
        area.innerHTML = '<p class="member-state" role="status">暂时无法读取定制方案</p><button class="action" type="button">重试</button>';
        area.querySelector('button').onclick = loadPlans;
      }
    }
    picker.addEventListener('toggle',function openPicker() {
      if (!picker.open) return;
      picker.removeEventListener('toggle',openPicker);
      loadPlans();
    });
  }

  function mountVehicleDetails(root,model,car,icon,{embedded=false,onChange}={}) {
    const base = address(model,car);
    const active = stateFor(model,car);
    const catalogModel = models[model];
    const art = cutout(model);
    const links = [
      ['diagnostics','车辆检测',base+'/inspect/result'],
      ['pin','车辆位置',base+'/position'],
      ['book','车辆说明书','#service/manual/'+encodeURIComponent(model)],
    ];
    if (catalogModel) links.push(['info','车型介绍','#model/'+encodeURIComponent(model)]);
    root.classList.add('vehicle-detail');
    root.innerHTML = `
      <section class="vehicle-detail__overview" aria-label="车辆详情">
        ${embedded ? '<h2>车辆详情</h2>' : `<div class="vehicle-detail__intro">
          <div><h2 id="vehicle-detail-name">${escape(nameOf(model))}</h2>
            <p>${[catalogModel?.category, car ? '已绑定演示车辆' : '虚拟车辆'].filter(Boolean).map(escape).join(' · ')}</p></div>
          ${car ? `<a href="${base}" class="action vehicle-detail__open">进入爱车${icon('next')}</a>` : ''}
        </div>
        <figure class="vehicle-detail__image">
          <img src="${escape(art || photo(model))}" alt="${escape(nameOf(model))}" decoding="async">
          <figcaption>车型示意</figcaption>
        </figure>`}
        <dl class="vehicle-detail__stats" aria-label="演示用车数据">
          <div><dt>预计续航</dt><dd>${demo.range}<small>km</small></dd></div>
          <div><dt>剩余电量</dt><dd>${demo.charge}<small>%</small></dd></div>
          <div><dt>总里程</dt><dd>${car ? number(demo.odometer)+'<small>km</small>' : '待同步'}</dd></div>
          <div><dt>车锁状态</dt><dd>${active.locked ? '已锁车' : '已解锁'}</dd></div>
        </dl>
      </section>
      <section class="vehicle-detail__section" data-vehicle-configuration></section>
      <p class="vehicle-detail__notice member-state" data-vehicle-configuration-status role="status"></p>
      ${car ? `<section class="vehicle-detail__section"><h2>车辆资料</h2>
        ${readings([['车辆识别码',car.vin || '待同步']])}</section>` : ''}
      ${embedded ? `<section class="vehicle-detail__section" data-due="${isDue}">
        <div class="vehicle-detail__section-head"><h2>保养周期</h2>${maintenanceReading.status}</div>
        ${maintenanceReading.timing}</section>` : `<section class="vehicle-detail__section"><h2>用车与服务</h2>
        <ul class="vehicle-detail__links">${links.map(([glyph,title,href])=>`<li><a href="${href}">
          ${icon(glyph)}<span>${title}</span>${icon('next')}</a></li>`).join('')}</ul>
      </section>
      ${car ? maintenanceCycle(model,car,icon) : `<section class="vehicle-detail__section"><h2>保养周期</h2>
        <p>绑定车辆资料后可查看里程与时间提醒。</p>${vehicleLink('#service/booking','预约保养',true)}</section>`}`}`;
    if (art && !embedded) root.querySelector('.vehicle-detail__image img').addEventListener('error',event=>{
      event.target.src = photo(model);
    },{once:true});
    mountVehicleConfiguration(root.querySelector('[data-vehicle-configuration]'),model,car,
      root.querySelector('[data-vehicle-configuration-status]'),onChange);
  }
  const {basemap} = window.PXIDVehicleFence;
  const vehicleMap = icon => `<figure class="vehicle-map">
    <img src="${basemap.src}" width="${basemap.width}" height="${basemap.height}" alt="${basemap.location}的真实路网">
    <div class="vehicle-map__pin">${icon('pin')}<span>演示车位</span></div>
    <figcaption><span class="vehicle-map__scale">500 米</span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></figcaption>
  </figure>`;

  const inspectionParts = [
    {key:'motor', name:'电机', state:'normal',
      lines:'<path d="M12 5h8l2 3 4 2v3l3 2v5l-3 2v3l-5 2-1 2h-8l-1-2-5-2v-3l-3-2v-5l3-2v-3l4-2z"/><circle cx="16" cy="17" r="8"/><circle cx="16" cy="17" r="3.3"/><path d="M13 17H9m14 0h-4m-3 3.3V24m0-14v3.7m9-7 4-2"/>',
      readings:[['驱动响应','正常'],['控制器通信','正常'],['故障码','无']]},
    {key:'battery', name:'电池', state:'normal',
      lines:'<path d="M8 8h13l4 4v13l-4 4H8l-3-3V11zM10 8V5h9v3m2 0v21M8 12h10M8 25h10"/><path d="m14 14-4 6h4l-1 3 4-6h-4z"/>',
      readings:[['剩余电量',demo.charge + '%'],['电池管理系统通信','正常'],['充电状态','未充电']]},
    {key:'display', name:'仪表', state:'review',
      lines:'<rect x="7" y="3.5" width="18" height="22" rx="3"/><rect x="9.8" y="7" width="12.4" height="13" rx="1"/><path d="M12 25.5v3h8v-3m-7-11 3-3 3 3m-4 8h2"/>',
      readings:[['仪表通信','间歇中断'],['显示状态','需检查连接'],['处理建议','预约门店检查']]},
    {key:'brake', name:'刹车', state:'normal',
      lines:'<path d="M11 5a4 4 0 0 1 10 0 4 4 0 0 1 6 6 4 4 0 0 1 0 10 4 4 0 0 1-6 6 4 4 0 0 1-10 0 4 4 0 0 1-6-6 4 4 0 0 1 0-10 4 4 0 0 1 6-6Z"/><circle cx="16" cy="16" r="7"/><circle cx="16" cy="16" r="2.5"/><path d="M16 6v3m0 14v3M6 16h3m14 0h3m-17-7 2 2m10 10 2 2m0-14-2 2m-10 10-2 2"/>'
    },
    {key:'headlamp', name:'大灯', state:'normal',
      lines:'<rect x="3.5" y="6" width="17" height="16" rx="4"/><rect x="6.5" y="9" width="11" height="10" rx="2"/><path d="M9 22v5h6v-5m6-11 7-3m-7 6h8m-8 3 7 3"/>'
    },
    {key:'taillight', name:'尾灯', state:'fault',
      lines:'<path d="M6 9h20l-1.6 8a3.5 3.5 0 0 1-3.4 3H11a3.5 3.5 0 0 1-3.4-3zM6 12h20m-14 3h8m-9 5-2 4h14l-2-4m-16-3-2 2m24-2 2 2"/>'
    },
  ];
  const inspectionStates = {
    normal:{label:'正常',mark:'<path d="m6 12 4 4 8-8"/>'},
    review:{label:'需检查',mark:'<path d="M12 6.5v5.75m0 4.5h.01"/>'},
    fault:{label:'异常',mark:'<path d="m7.5 7.5 9 9m-9 0 9-9"/>'},
  };
  // Coordinates use each source image's full canvas, including transparent pixels.
  const inspectionLayouts = {
    P1:{size:[640,624], motor:[18,89], battery:[70,75], headlamp:[77,21], brake:[84,89], taillight:[10,81], display:[70,8]},
    P2:{size:[440,340], motor:[70,62], battery:[45,45], headlamp:[30,41], brake:[28,62], taillight:[62,31], display:[36,13]},
    P3:{size:[622,640], motor:[86,87], battery:[52,87], headlamp:[30,20], brake:[12,88], taillight:[95,79], display:[35,7]},
    P4:{size:[640,427], motor:[82,75], battery:[44,61], headlamp:[21,46], brake:[19,75], taillight:[94,60], display:[29,8]},
    P5:{size:[640,367], motor:[79,70], battery:[43,45], headlamp:[28,16], brake:[18,69], taillight:[67,24], display:[33,5]},
    P6:{size:[640,608], motor:[82,78], battery:[42,46], headlamp:[27,26], brake:[17,58], taillight:[92,51], display:[34,10]},
    P9:{size:[640,473], motor:[62,60], battery:[56,42], headlamp:[33,26], brake:[28,76], taillight:[82,31], display:[46,12]},
  };

  function inspectionMark(state) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inspectionStates[state].mark}</svg>`;
  }

  function inspectionPartRow({name,lines,state,key,readings:details},icon) {
    const row = `<span class="vehicle-inspection__part">
      <span class="vehicle-inspection__part-symbol">
        <svg class="vehicle-inspection__part-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor"
          stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${lines}</svg>
      </span>
      <span class="vehicle-inspection__part-name"><strong>${name}</strong>
        ${details ? `<small data-part-caption>${escape(details[0].join(' · '))}</small>` : ''}
      </span>
    </span>
    <span class="vehicle-inspection__outcome">
      <span class="vehicle-inspection__waiting" data-part-waiting>待检测</span>
      <span class="vehicle-inspection__badge" data-part-result>${inspectionMark(state)}${inspectionStates[state].label}</span>
      ${details ? icon('down','vehicle-inspection__expand') : ''}
    </span>`;
    const attrs = `data-part="${key}" data-status="pending"`;
    return details ? `<details ${attrs}><summary class="vehicle-inspection__item" aria-disabled="true">${row}</summary>
      ${readings(details)}</details>` : `<div ${attrs}><div class="vehicle-inspection__item" tabindex="-1">${row}</div></div>`;
  }

  function mountInspection(root, model, icon) {
    root.classList.add('vehicle-inspection-scroll');
    const diagramModel = Object.hasOwn(inspectionLayouts,model) ? model : 'P5';
    const layout = inspectionLayouts[diagramModel];
    const [width,height] = layout.size;
    const items = inspectionParts.map(part=>{
      const [x,y] = layout[part.key];
      return {...part,x,y};
    });
    const sweepOrder = items.map(({key,name,state,x,y})=>({
      key,name,state, angle:(Math.atan2((x-50)*width,(50-y)*height)*180/Math.PI + 360)%360,
    })).sort((first,second)=>first.angle-second.angle);
    const total = items.length;
    const duration = 3100;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const states = Object.entries(inspectionStates);
    const finishedSummary = states.map(([state,{label}])=>`${items.filter(item=>item.state===state).length} 项${label}`).join(' · ');
    root.innerHTML = `<section class="vehicle-inspection" aria-labelledby="inspection-title" data-scanning="true">
      <div class="vehicle-inspection__hero">
        <header class="vehicle-inspection__header">
          <div>
            <p class="vehicle-inspection__model">${escape(diagramModel)} <span>演示自检</span></p>
            <h2 id="inspection-title" tabindex="-1">正在自检</h2>
          </div>
          <span class="vehicle-inspection__number" aria-hidden="true"><b>0</b><span>%</span></span>
        </header>
        <div class="vehicle-inspection__stage">
          <div class="vehicle-inspection__radar" aria-hidden="true"></div>
          <div class="vehicle-inspection__diagram" style="--vehicle-max:${Math.round(192*width/height)}px">
            <img class="vehicle-inspection__vehicle" width="${width}" height="${height}" src="${cutout(diagramModel)}" alt="${escape(nameOf(diagramModel))} 整车">
            ${items.map(({name,state,x,y,key})=>`<span class="vehicle-inspection__pin" data-part="${key}" data-status="${state}"
              style="--part-x:${x}%;--part-y:${y}%" title="${name} · ${inspectionStates[state].label}" aria-hidden="true" hidden>${inspectionMark(state)}</span>`).join('')}
          </div>
        </div>
        <div class="vehicle-inspection__progress">
          <p class="vehicle-inspection__note" data-inspection-note>正在扫描整车</p>
          <div class="vehicle-inspection__track" role="progressbar" aria-label="车辆自检进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0"><span></span></div>
        </div>
      </div>
      <div class="vehicle-inspection__totals" role="group" aria-label="结果概览">
        ${states.map(([state,{label}])=>{
          const canInspect = state !== 'normal' && items.some(item=>item.state === state);
          const content = `<span class="vehicle-inspection__total-label">${inspectionMark(state)}${label}</span>
            <b data-inspection-count="${state}">0</b>${canInspect ? icon('next','vehicle-inspection__jump') : ''}`;
          const attrs = `class="vehicle-inspection__total" data-status="${state}"`;
          return canInspect ? `<button ${attrs} type="button" aria-label="查看${label}项目" disabled>${content}</button>`
            : `<div ${attrs}>${content}</div>`;
        }).join('')}
      </div>
      <section class="vehicle-inspection__results">
        <h3>检测项目</h3>
        <div class="vehicle-inspection__items" role="group" aria-label="检测项目">
          ${[true,false].map(core=>`<div class="vehicle-inspection__list" data-core="${core}">
            ${items.filter(part=>Boolean(part.readings)===core).map(part=>inspectionPartRow(part,icon)).join('')}
          </div>`).join('')}
        </div>
      </section>
      <div class="vehicle-inspection__actions" hidden>
        ${vehicleLink('#service/repair','登记车辆问题',true)}
        <button class="action vehicle-action" type="button">重新检测</button>
      </div>
      <p class="vehicle-inspection__announcement" role="status"></p>
    </section>`;
    const title = root.querySelector('#inspection-title');
    const note = root.querySelector('[data-inspection-note]');
    const percentage = root.querySelector('.vehicle-inspection__number b');
    const diagram = root.querySelector('.vehicle-inspection__diagram');
    const radar = root.querySelector('.vehicle-inspection__radar');
    const inspection = root.querySelector('.vehicle-inspection');
    const track = root.querySelector('.vehicle-inspection__track');
    const pins = new Map([...diagram.querySelectorAll('[data-part]')].map(pin=>[pin.dataset.part,pin]));
    const rows = new Map([...root.querySelectorAll('.vehicle-inspection__items [data-part]')].map(row=>[row.dataset.part,row]));
    const counts = new Map([...root.querySelectorAll('[data-inspection-count]')].map(count=>[count.dataset.inspectionCount,count]));
    const jumps = [...root.querySelectorAll('button.vehicle-inspection__total')];
    const actions = root.querySelector('.vehicle-inspection__actions');
    const announcement = root.querySelector('[role=status]');

    for (const row of rows.values()) {
      row.querySelector('summary')?.addEventListener('click',event=>{
        if (row.dataset.status === 'pending') event.preventDefault();
      });
    }

    for (const jump of jumps) {
      jump.onclick = () => {
        const row = rows.get(items.find(item=>item.state === jump.dataset.status).key);
        const item = row.querySelector('.vehicle-inspection__item');
        if (row.matches('details')) row.open = true;
        item.focus({preventScroll:true});
        item.scrollIntoView({block:'nearest',behavior:reduced.matches ? 'instant' : 'smooth'});
      };
    }

    function start() {
      if (!root.isConnected) return;
      title.textContent = '正在自检';
      note.textContent = '正在扫描整车';
      announcement.textContent = '';
      actions.hidden = true;
      inspection.dataset.scanning = String(!reduced.matches);
      track.setAttribute('aria-valuenow','0');
      track.setAttribute('aria-valuetext',`0 / ${total} 项`);
      rows.forEach(row=>{
        row.dataset.status = 'pending';
        row.removeAttribute('open');
        row.querySelector('summary')?.setAttribute('aria-disabled','true');
      });
      pins.forEach(pin=>{ pin.hidden = true; });
      counts.forEach(count=>{ count.textContent = '0'; });
      jumps.forEach(button=>{ button.disabled = true; });
      let completed = 0;
      const started = performance.now();

      function draw(now) {
        if (!root.isConnected) return;
        const elapsed = reduced.matches ? duration : Math.min(duration,now-started);
        const progress = elapsed/duration;
        const angle = progress*360;
        const previousCount = completed;
        while (completed < total && angle >= sweepOrder[completed].angle) {
          const { key, state } = sweepOrder[completed];
          const row = rows.get(key);
          const count = counts.get(state);
          count.textContent = String(Number(count.textContent)+1);
          row.dataset.status = state;
          row.querySelector('summary')?.removeAttribute('aria-disabled');
          pins.get(key).hidden = false;
          completed++;
        }
        if (completed !== previousCount) {
          note.textContent = `${completed} / ${total} 项 · ${completed < total ? '正在扫描' + sweepOrder[completed].name : '扫描结束'}`;
          track.setAttribute('aria-valuenow',String(completed));
          track.setAttribute('aria-valuetext',`${completed} / ${total} 项`);
        }
        radar.style.setProperty('--inspection-angle',angle + 'deg');
        track.style.setProperty('--inspection-progress',progress);
        const percent = String(Math.floor(progress*100));
        if (percentage.textContent !== percent) percentage.textContent = percent;
        if (elapsed < duration) {
          requestAnimationFrame(draw);
          return;
        }
        title.textContent = '自检已完成';
        note.textContent = `已检测 ${total} 项`;
        announcement.textContent = '自检已完成。' + finishedSummary;
        inspection.dataset.scanning = 'false';
        jumps.forEach(button=>{ button.disabled = false; });
        actions.hidden = false;
      }

      draw(started);
    }

    actions.querySelector('button').onclick = () => {
      start();
      title.focus({preventScroll:true});
      title.scrollIntoView({block:'nearest',behavior:reduced.matches ? 'instant' : 'smooth'});
    };
    diagram.querySelector('img').decode().then(start,start);
  }

  function mountPosition(root, icon, fenceLink) {
    root.innerHTML = vehicleMap(icon) + `<div class="member-card"><h2>${basemap.location}</h2><p>演示车辆位置</p></div>` +
      (fenceLink ? vehicleLink(fenceLink,'电子围栏') : '');
  }

  function mountToolSettings(root, base, icon, openLock = false) {
    const lockStyle = preferredLock();
    root.classList.add('vehicle-tool-settings');
    root.innerHTML = `
      <section>
        <div class="vehicle-tool-settings__heading">
          <h2>爱车上显示的工具</h2>
          <button type="button" class="action vehicle-tool-reset">恢复默认</button>
        </div>
        <ul class="vehicle-tool-pinned" aria-label="当前显示的四个工具"></ul>
      </section>
      <section>
        <h2>控车</h2>
        <div class="settings-list">
          <details class="settings-disclosure"${openLock?' open':''}>
            <summary><span>锁车样式</span><small data-lock-style-summary>${styles[lockStyle]}</small>${icon('down')}</summary>
            <div class="settings-panel"><fieldset class="vehicle-preferences" aria-label="锁车样式">
              ${Object.entries(styles).map(([id,label])=>`
                <label class="item-row"><span>${label}</span><input type="radio" name="lock-style" value="${id}"${id===lockStyle?' checked':''}></label>
              `).join('')}
            </fieldset></div>
          </details>
        </div>
        <ul class="item-list">
          <li><a class="item-row" href="${base}/vehicle-settings/share">${icon('info')}<span>车辆分享</span>${icon('next')}</a></li>
        </ul>
      </section>
      <section>
        <h2>可更换工具</h2>
        <p>选一个工具，再选要替换的位置。</p>
        <ul class="item-list vehicle-tool-choices"></ul>
      </section>
      <dialog class="vehicle-tool-sheet" aria-labelledby="vehicle-tool-sheet-title">
        <header class="vehicle-tool-settings__heading">
          <h2 id="vehicle-tool-sheet-title"></h2>
          <button type="button" class="action" data-tool-cancel>取消</button>
        </header>
        <div class="vehicle-tool-sheet__slots"></div>
      </dialog>
      <p class="vehicle-toast" role="status"></p>`;
    const pinned = root.querySelector('.vehicle-tool-pinned');
    const choices = root.querySelector('.vehicle-tool-choices');
    const reset = root.querySelector('.vehicle-tool-reset');
    const dialog = root.querySelector('dialog');
    const sheetTitle = dialog.querySelector('h2');
    const slots = dialog.querySelector('.vehicle-tool-sheet__slots');
    const notice = root.querySelector('[role="status"]');
    let pending;
    let noticeTimer;

    function render() {
      const current = preferredTools();
      reset.disabled = current.every((id,index) => id === defaultTools[index]);
      pinned.innerHTML = current.map(id => {
        const [label,glyph] = tools[id];
        return `<li tabindex="-1">${icon(glyph)}<span>${label}</span></li>`;
      }).join('');
      choices.innerHTML = Object.entries(tools).filter(([id]) => !current.includes(id)).map(([id,[label,glyph]]) =>
        `<li><button type="button" class="item-row vehicle-tool-choice" data-tool-choice="${id}" aria-label="加入${label}">
          ${icon(glyph)}<span>${label}</span>${icon('plus')}</button></li>`
      ).join('');
    }

    function announce(message) {
      window.clearTimeout(noticeTimer);
      notice.textContent = message;
      noticeTimer = window.setTimeout(() => { notice.textContent = ''; }, 2500);
    }

    choices.addEventListener('click',event => {
      const button = event.target.closest('[data-tool-choice]');
      if (!button || dialog.open) return;
      const id = button.dataset.toolChoice;
      const current = preferredTools();
      if (current.includes(id)) {
        render();
        return;
      }
      pending = { id, current };
      sheetTitle.textContent = '加入「' + tools[id][0] + '」';
      slots.innerHTML = current.map((slot,index) => {
        const [label,glyph] = tools[slot];
        return `<button type="button" class="action" data-tool-slot="${index}">
          ${icon(glyph)}<span>替换「${label}」</span></button>`;
      }).join('');
      dialog.showModal();
    });

    slots.addEventListener('click',event => {
      const button = event.target.closest('[data-tool-slot]');
      if (!button || !dialog.open || !pending) return;
      const slot = Number(button.dataset.toolSlot);
      const { id, current } = pending;
      const saved = preferredTools();
      dialog.close();
      if (!saved.every((value,index) => value === current[index])) {
        render();
        announce('工具已更新，请重新选择');
        return;
      }
      saved[slot] = id;
      write(localStorage,toolsKey,saved);
      render();
      pinned.children[slot].focus({preventScroll:true});
      announce('已加入「' + tools[id][0] + '」');
    });

    dialog.querySelector('[data-tool-cancel]').addEventListener('click',() => dialog.close());
    reset.addEventListener('click',() => {
      write(localStorage,toolsKey,defaultTools);
      render();
      pinned.firstElementChild.focus({preventScroll:true});
      announce('已恢复默认工具');
    });
    root.querySelector('.vehicle-preferences').addEventListener('change',event=>{
      const style = event.target.value;
      if (!Object.hasOwn(styles,style)) return;
      if (write(localStorage,lockKey,style)) root.querySelector('[data-lock-style-summary]').textContent = styles[style];
      else announce('当前设备无法保存锁车样式');
    });
    render();
  }

  function mountVehicleSettings(root, model, car, icon, initialSection) {
    const base = address(model,car);
    const key = 'pxid-h5-vehicle-settings:' + (car ? 'bound:' + car.id : 'virtual:' + model);
    const defaults = {
      proximity:false, recovery:'low', rideMode:'normal', alarm:true, sensitivity:'medium', sound:true,
      batteryAlert:true, batteryLimit:'20', parking:false, novice:false, shutoff:false, shutdownDelay:'5',
      nfc:false, pin:false, bluetooth:false, shares:[],
    };
    const recovery = { off:'关闭', low:'低', medium:'中', high:'高' };
    const rideModes = { eco:'节能', normal:'标准', sport:'运动' };
    const sensitivity = { low:'低', medium:'中', high:'高' };
    const batteryLimits = { '10':'10%', '20':'20%', '30':'30%' };
    const shutdownDelays = { '1':'1 分钟', '5':'5 分钟', '10':'10 分钟' };
    const scopes = { view:'仅查看车辆', use:'查看及控车' };
    let preferences = { ...defaults, ...read(localStorage,key,{}) };

    const toggle = (id,label) => `<label class="vehicle-setting-toggle">
      <span>${label}</span><input type="checkbox" role="switch" data-vehicle-setting="${id}">
    </label>`;
    const choices = (id,label,options,depends = '') => `<fieldset class="vehicle-setting-choices"${depends ? ` data-enabled-by="${depends}"` : ''}>
      <legend>${label}</legend>
      <div>${Object.entries(options).map(([value,text])=>`
        <label><input type="radio" name="${id}" value="${value}" data-vehicle-setting="${id}"><span>${text}</span></label>
      `).join('')}</div>
    </fieldset>`;
    const groups = [
      ['骑行与车辆',[
        ['proximity','感应解锁','设置靠近车辆时的感应解锁。开启后需要蓝牙连接。',
          toggle('proximity','开启感应解锁') + '<button type="button" class="action" data-open-setting="bluetooth">查看蓝牙连接</button>'],
        ['recovery','动能回收','选择演示车辆在减速时的能量回收强度。',
          choices('recovery','回收强度',recovery)],
        ['rideMode','骑行设置','选择骑行模式。开启新手保护后，演示中使用节能模式。',
          choices('rideMode','骑行模式',rideModes)],
        ['alarm','震动防盗报警','锁车后检测异常震动。可根据停车环境调整灵敏度。',
          toggle('alarm','开启震动防盗报警') + choices('sensitivity','报警灵敏度',sensitivity,'alarm')],
        ['sound','车辆音效控制','调整开机和锁车等操作的提示音。',
          toggle('sound','开启操作提示音')],
        ['batteryAlert','低电量提醒','电量低于所选阈值时提醒充电。',
          toggle('batteryAlert','开启低电量提醒') + choices('batteryLimit','提醒阈值',batteryLimits,'batteryAlert')],
        ['parking','自动驻车','预览车辆停稳后的自动驻车设置。',
          toggle('parking','开启自动驻车')],
        ['novice','新手保护','为刚上手的骑手提供较平缓的助力响应。',
          toggle('novice','开启新手保护') + vehicleLink('#service/manual/'+encodeURIComponent(model),'查看车辆说明书')],
      ]],
      ['安全与隐私',[
        ['shutoff','离车关机','离开已停稳的车辆后，按选定延时关机。',
          toggle('shutoff','开启离车关机') + choices('shutdownDelay','关机延时',shutdownDelays,'shutoff')],
        ['share','车辆分享','预览分享权限。已添加的演示对象可随时撤销。',
          `<ul class="vehicle-shares" aria-label="演示分享对象"></ul>
          <p data-share-empty>暂无分享对象</p>
          <form class="member-form" data-vehicle-share>
            <label>对方昵称<input name="recipient" maxlength="24" required autocomplete="off"></label>
            <label>分享权限<select name="scope">${Object.entries(scopes).map(([value,text])=>
              `<option value="${value}">${text}</option>`).join('')}</select></label>
            <button type="submit" class="action">添加演示分享</button>
          </form>`],
        ['troubleshoot','故障排查','先确认车辆电量和蓝牙连接，再运行自检。若报警反复出现，可登记车辆问题。',
          `<button type="button" class="action" data-open-setting="bluetooth">检查蓝牙连接</button>
          ${vehicleLink(base+'/inspect/result','开始车辆检测',true)}
          ${vehicleLink('#service/repair/'+encodeURIComponent(model),'登记车辆问题')}`],
        ['keyAccess','NFC 和密码设置','预览 NFC 钥匙和车机密码的启用状态。实际钥匙和密码在支持的车机上设置。',
          toggle('nfc','启用演示 NFC 钥匙') + toggle('pin','启用演示密码')],
        ['bluetooth','蓝牙连接','实际配对时，打开手机蓝牙并靠近已开机的车辆。',
          '<button type="button" class="action" data-demo-bluetooth></button>'],
      ]],
    ];

    const artwork = cutout(model);
    root.classList.add('vehicle-settings');
    root.innerHTML = `
      <header class="vehicle-settings-overview">
        <div>
          <h2>${escape(nameOf(model))}</h2>
          <p><span>演示</span>设置保存在本机</p>
        </div>
        <img src="${artwork || photo(model)}" alt="" width="90" height="48" decoding="async">
      </header>
      ${groups.map(([title,items])=>`<section class="vehicle-settings-group"><h2>${title}</h2>
        <div class="settings-list">${items.map(([id,label,description,content])=>`
          <details class="settings-disclosure" name="vehicle-settings" data-setting-section="${id}"${id===initialSection?' open':''}>
            <summary><span>${label}</span><small data-setting-value="${id}"></small>${icon('down')}</summary>
            <div class="settings-panel"><p>${description}</p>${content}</div>
          </details>`).join('')}</div></section>`).join('')}
      <p class="member-state" role="status" data-settings-status></p>`;

    if (artwork) {
      const thumbnail = root.querySelector('.vehicle-settings-overview img');
      thumbnail.addEventListener('error',()=>{ thumbnail.src = photo(model); },{once:true});
    }
    const controls = [...root.querySelectorAll('[data-vehicle-setting]')];
    const shareForm = root.querySelector('[data-vehicle-share]');
    const shareList = root.querySelector('.vehicle-shares');
    const bluetooth = root.querySelector('[data-demo-bluetooth]');
    const notice = root.querySelector('[data-settings-status]');
    const labels = Object.fromEntries([...root.querySelectorAll('[data-setting-value]')].map(node=>[node.dataset.settingValue,node]));
    const switchLabel = value => value ? '开启' : '关闭';

    function sync() {
      const currentMode = preferences.novice ? 'eco' : preferences.rideMode;
      for (const control of controls) {
        const id = control.dataset.vehicleSetting;
        if (id === 'rideMode') {
          control.checked = control.value === currentMode;
          control.disabled = preferences.novice;
        } else {
          control.checked = control.type === 'checkbox' ? preferences[id] : control.value === preferences[id];
        }
      }
      for (const fieldset of root.querySelectorAll('[data-enabled-by]')) {
        fieldset.hidden = !preferences[fieldset.dataset.enabledBy];
        fieldset.disabled = fieldset.hidden;
      }
      for (const id of ['alarm','sound','batteryAlert','parking','novice','shutoff']) {
        labels[id].textContent = switchLabel(preferences[id]);
      }
      labels.proximity.textContent = preferences.proximity && !preferences.bluetooth ? '待连接' : switchLabel(preferences.proximity);
      labels.recovery.textContent = recovery[preferences.recovery];
      labels.rideMode.textContent = rideModes[currentMode];
      labels.keyAccess.textContent = preferences.nfc || preferences.pin ? '已启用' : '未启用';
      labels.bluetooth.textContent = preferences.bluetooth ? '演示已连接' : '未连接';
      labels.share.textContent = preferences.shares.length ? preferences.shares.length + ' 人' : '未分享';
      bluetooth.textContent = preferences.bluetooth ? '断开演示蓝牙' : '模拟蓝牙连接';
    }

    function renderShares() {
      shareList.innerHTML = preferences.shares.map(({ recipient,scope })=>`
        <li><span><strong>${escape(recipient)}</strong><small>${scopes[scope]}</small></span>
          <button type="button" class="action" data-remove-share="${escape(recipient)}" aria-label="撤销 ${escape(recipient)} 的分享">撤销</button>
        </li>`).join('');
      root.querySelector('[data-share-empty]').hidden = preferences.shares.length > 0;
    }

    function save(change) {
      preferences = { ...preferences,...read(localStorage,key,{}),...change };
      notice.textContent = write(localStorage,key,preferences) ? '' : '当前设备无法保存演示设置';
      sync();
    }

    function openSection(id) {
      const details = root.querySelector(`[data-setting-section="${id}"]`);
      const summary = details.querySelector('summary');
      details.open = true;
      requestAnimationFrame(()=>{
        if (!details.isConnected) return;
        summary.focus({preventScroll:true});
        const top = summary.getBoundingClientRect().top + window.scrollY;
        const heading = document.querySelector('.page-heading');
        window.scrollTo(0,top - (heading?.offsetHeight ?? 0) - 12);
      });
    }

    root.addEventListener('change',event=>{
      const setting = event.target.dataset.vehicleSetting;
      if (!setting) return;
      save({[setting]:event.target.type === 'checkbox' ? event.target.checked : event.target.value});
    });
    root.addEventListener('click',event=>{
      const shortcut = event.target.closest('[data-open-setting]');
      if (shortcut) openSection(shortcut.dataset.openSetting);
    });
    bluetooth.onclick = () => save({bluetooth:!preferences.bluetooth});

    const shareStatus = document.createElement('p');
    shareStatus.className = 'member-state';
    shareStatus.setAttribute('role','status');
    shareForm.after(shareStatus);
    shareForm.addEventListener('submit',event=>{
      event.preventDefault();
      const recipient = shareForm.elements.recipient.value.trim();
      const shares = read(localStorage,key,preferences).shares ?? [];
      if (!recipient || shares.some(item=>item.recipient === recipient)) {
        shareStatus.textContent = recipient ? '该昵称已有分享记录' : '请输入对方昵称';
        return;
      }
      save({shares:[...shares,{recipient,scope:shareForm.elements.scope.value}]});
      shareForm.reset();
      renderShares();
      shareStatus.textContent = notice.textContent || '已添加演示分享';
    });
    shareList.addEventListener('click',event=>{
      const button = event.target.closest('[data-remove-share]');
      if (!button) return;
      const shares = read(localStorage,key,preferences).shares ?? [];
      save({shares:shares.filter(item=>item.recipient !== button.dataset.removeShare)});
      renderShares();
      shareForm.elements.recipient.focus({preventScroll:true});
      shareStatus.textContent = notice.textContent || '已撤销演示分享';
    });

    sync();
    renderShares();
    if (initialSection) openSection(initialSection);
  }

  function mountAuxiliary(root, key, model, car, icon) {
    const base = address(model,car);
    root.classList.add('vehicle-auxiliary');
    if (key === 'details') {
      return mountVehicleDetails(root,model,car,icon);
    }
    if (key === 'position') {
      return mountPosition(root,icon,base+'/fence');
    }
    if (key === 'fence') {
      return window.PXIDVehicleFence.mount(root,model,car,icon,stateFor(model,car).fence);
    }
    if (key === 'inspect/result') {
      return mountInspection(root,model,icon);
    }
    if (key === 'vehicle-settings' || key === 'vehicle-settings/share' || key === 'novice') {
      const section = key === 'novice' ? 'novice' : key.endsWith('/share') ? 'share' : '';
      return mountVehicleSettings(root,model,car,icon,section);
    }
    if (key === 'settings' || key === 'lock-style') mountToolSettings(root,base,icon,key === 'lock-style');
  }

  function resetVirtual(model) {
    write(sessionStorage,stateKey(model),{ locked:true, fence:false });
  }

  window.PXIDVehicleDashboard = {
    mount, mountAuxiliary, mountPosition, mountVehicleDetails, photo, cutout, nameOf, titleOf, address, resetVirtual, configurationOf,
    maintenanceReading, maintenanceNotice, noticePreferences, setNoticeMuted,
  };
})();
