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
  const cycleStatus = remainingKm <= 0 ? '里程到期' : remainingDays <= 0 ? '时间到期' : '未到期';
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
  const address = (model,car) => car ? '#profile/vehicles/' + encodeURIComponent(car.id) : '#virtual/' + model;
  const stateKey = (model,car) => 'pxid-h5-demo-control:' + (car?.id || model);
  const number = value => value.toLocaleString('zh-CN');
  const remaining = (value,unit) => value === 0 ? '已到期' : `${value > 0 ? '剩余' : '超出'} ${number(Math.abs(value))} ${unit}`;
  const maintenanceReading = {
    status: `<span class="vehicle-cycle-status" data-due="${remainingKm <= 0 || remainingDays <= 0}">${cycleStatus}</span>`,
    timing: `<dl class="vehicle-cycle-metrics">
      <div><dt>里程周期</dt><dd>${remaining(remainingKm,'km')}</dd></div>
      <div><dt>时间周期</dt><dd>${remaining(remainingDays,'天')}</dd></div>
    </dl>`,
    cycle: `示例周期为 ${number(cycle.km)} km 或 ${cycle.days} 天，以先到为准。`,
    reminder: remainingKm <= 0 || remainingDays <= 0 ? `本期${cycleStatus}，可预约门店。` : '按当前里程和时间查看下次保养。',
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

  function maintenanceCycle(model,car) {
    const appointment = `#service/booking/${encodeURIComponent(model)}/${encodeURIComponent(car.id)}`;
    return `<section class="vehicle-tool-section vehicle-maintenance" id="owner-vehicle-data" aria-labelledby="owner-maintenance-title">
      <div class="vehicle-section-heading"><h2 id="owner-maintenance-title" tabindex="-1">保养周期</h2>
        ${maintenanceReading.status}</div>
      ${maintenanceReading.timing}
      <p>${maintenanceReading.cycle}</p>
      ${vehicleLink(appointment,'预约保养',true)}
    </section>`;
  }

  function modelStage(model, name, settings, icon) {
    const viewer = modeled.has(model) ? `
      <div class="vehicle-model-slot" data-vehicle-model="${model}" data-model-kind="owner" data-model-options="{}">
        <span class="vehicle-model-hint">拖动旋转 · 双指缩放</span>
        <div class="vehicle-model-controls" role="group" aria-label="模型视图">
          <button type="button" data-model-zoom="out" aria-label="缩小模型">−</button>
          <button type="button" data-model-zoom="in" aria-label="放大模型">+</button>
          <button type="button" data-model-reset aria-label="重置视角">重置</button>
        </div>
      </div>` : '';
    return `<div class="vehicle-stage">
      <img src="${cutout(model) || photo(model)}" alt="${escape(name)} 整车" decoding="async"${cutout(model) ? ' data-cutout' : ''}>
      ${viewer}
      <a class="vehicle-settings-link" href="${settings}" aria-label="车辆设置" title="车辆设置">${icon('settings')}</a>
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
    let care = '权益即将到期';
    try { if (sessionStorage.getItem('pxid-demo-renewed:care') === '1') care = '权益生效中'; } catch {}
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
          <a href="#profile/messages" aria-label="消息通知">${icon('bell')}</a>
        </div>` : ''}
      </header>
      ${modelStage(model,name,base+'/vehicle-settings',icon)}
      <div class="vehicle-panel">
        <dl class="vehicle-readings">
          <div><dt>预计续航</dt><dd>${demo.range}<small>km</small></dd></div>
          <div><dt>剩余电量</dt><dd>${demo.charge}<small>%</small></dd></div>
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
          <button type="button" aria-controls="owner-vehicle-data">${cycleStatus === '未到期' ? '保养周期' : cycleStatus}${icon('down')}</button>
        </div>` : `<a class="vehicle-detail-link" href="${base}/details">
          ${icon('info')}<span><strong>车辆详情</strong><small>查看里程、锁车状态和电量</small></span>${next}
        </a>`}
      </div>
      <section class="vehicle-tool-section">
        <div class="vehicle-section-heading"><h2>用车工具</h2><a href="${base}/settings" aria-label="更多用车工具">更多${next}</a></div>
        <div class="vehicle-tools">${preferredTools().map(id=>{
          const [label,glyph,copy,link] = tools[id];
          const caption = id === 'fence' ? (active.fence ? '已开启' : '未开启') : id === 'care' && car ? care : copy;
          const target = toolLinks[id] || link || base + '/' + id;
          return `<a href="${target}">${icon(glyph)}<strong>${label}</strong><small>${caption}</small></a>`;
        }).join('')}</div>
      </section>
      ${car ? maintenanceCycle(model,car) + `<section class="vehicle-tool-section vehicle-records">
        <div class="vehicle-section-heading"><h2>车辆资料</h2><a href="${base}/details">完整资料${next}</a></div>
        ${readings([['车辆识别码',car.vin],['品向 Care',care]])}
      </section>` : ''}
      <section class="vehicle-tool-section">
        <h2>车辆养护</h2>
        <ul class="item-list">
          <li><a class="item-row" href="${maintenancePage}"><span>用车保养</span>${next}</a></li>
          <li><a class="item-row" href="${manualPage}"><span>车辆说明书</span>${next}</a></li>
          <li><a class="item-row" href="${base}/novice"><span>新手保护</span>${next}</a></li>
          <li><a class="item-row" href="${carePage}"><span>品向 Care</span>${next}</a></li>
        </ul>
      </section>
      <a class="action vehicle-exit" href="${car ? '#profile/vehicles' : '#models/' + model}">${car ? '我的车库' : '退出虚拟体验'}</a>
      <p class="vehicle-toast" role="status"></p>`;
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
    const feedback = root.querySelector('[role=status]');
    const stateLabel = () => active.locked ? '已锁车' : '已解锁';

    function showFeedback(message) {
      clearTimeout(feedbackTimer);
      feedback.textContent = message;
      feedbackTimer = setTimeout(() => { feedback.textContent = ''; }, 2300);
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

    root.querySelector('[data-vehicle-find]').onclick = () => showFeedback('已触发演示寻车');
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

    if (modeled.has(model)) {
      import('./configurator/viewer/review-bridge.js?v=4').catch(() => {
        // The catalog photo remains visible when the 3D viewer is unavailable.
      });
    }
  }

  const vehicleLink = (href,label,primary=false) => `<a class="action vehicle-action${primary ? ' action-dark' : ''}" href="${href}">${label}</a>`;
  const readings = items => `<dl class="member-record">${items.map(([name,value])=>`<div><dt>${name}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>`;
  const demoLocation = '淮安 · 洪泽区';
  const vehicleMap = (icon, fence = false) => `<figure class="vehicle-map${fence ? ' vehicle-fence-map' : ''}"${fence ? ' data-fence-active="false"' : ''}>
    <img src="./media/hongze-fence-basemap.svg" width="640" height="400" alt="淮安市洪泽区真实路网">
    ${fence ? '<svg class="vehicle-fence-map__overlay" viewBox="0 0 640 400" aria-hidden="true"><circle cx="320" cy="200" r="116.28"/></svg>' : ''}
    <div class="vehicle-map__pin">${icon('pin')}<span>演示车位</span></div>
    <figcaption><span class="vehicle-map__scale">500 米</span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a></figcaption>
  </figure>`;

  const inspectionParts = [
    {key:'motor', name:'电机', state:'normal', art:'./configurator/media/part-p5-motor.webp'},
    {key:'battery', name:'电池', state:'normal', art:'./configurator/media/part-p5-battery.webp'},
    {key:'headlamp', name:'大灯', state:'normal', art:'./media/inspect-headlamp.webp'},
    {key:'brake', name:'刹车', state:'normal', art:'./media/inspect-brake.webp'},
    {key:'taillight', name:'尾灯', state:'fault', art:'./media/inspect-taillight.webp'},
    {key:'display', name:'仪表', state:'review', art:'./media/inspect-display.webp'},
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

  function mountInspection(root, model) {
    const diagramModel = Object.hasOwn(inspectionLayouts,model) ? model : 'P5';
    const layout = inspectionLayouts[diagramModel];
    const imageLabel = diagramModel === model ? '示例检测' : 'P5 示例检测';
    const [width,height] = layout.size;
    const items = inspectionParts.map(part=>{
      const [x,y] = layout[part.key];
      return {...part,x,y};
    }).sort((first,second)=>first.x-second.x || first.y-second.y);
    const total = items.length;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const counts = Object.entries(inspectionStates).map(([state,{label}])=>
      `${items.filter(item=>item.state===state).length} 项${label}`);
    const summary = counts.join(' · ');
    const summaryMarkup = [imageLabel,...counts].map(label=>`<span>${label}</span>`).join(' ');
    root.innerHTML = `<section class="member-card vehicle-inspection" aria-labelledby="inspection-title">
      <header class="vehicle-inspection__header">
        <h2 id="inspection-title" tabindex="-1">正在自检</h2>
        <span class="vehicle-inspection__number" aria-hidden="true"><b>0</b><span>%</span></span>
      </header>
      <p class="vehicle-inspection__note" data-inspection-note>${imageLabel}</p>
      <div class="vehicle-inspection__stage">
        <div class="vehicle-inspection__diagram" style="--vehicle-max:${Math.round(184*width/height)}px">
          <img class="vehicle-inspection__vehicle" width="${width}" height="${height}" src="${cutout(diagramModel)}" alt="${escape(nameOf(diagramModel))} 整车">
          <div class="vehicle-inspection__sweep" aria-hidden="true" hidden></div>
          ${items.map(({name,state,x,y,key})=>`<span class="vehicle-inspection__pin" data-part="${key}" data-status="${state}"
            style="--part-x:${x}%;--part-y:${y}%" title="${name} · ${inspectionStates[state].label}" aria-hidden="true" hidden>${inspectionMark(state)}</span>`).join('')}
        </div>
      </div>
      <div class="vehicle-inspection__track" role="progressbar" aria-label="车辆自检进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="0"><span></span></div>
      <dl class="vehicle-inspection__items" aria-label="检测项目">
        ${items.map(({name,art,state,key})=>`<div data-part="${key}" data-status="${state}" hidden>
          <dt><img src="${art}" alt="" width="42" height="42" decoding="async">${name}</dt>
          <dd>${inspectionStates[state].label}<span class="vehicle-inspection__mark">${inspectionMark(state)}</span></dd></div>`).join('')}
      </dl>
    </section>
    <div class="vehicle-inspection__actions" hidden>
      ${vehicleLink('#service/repair','登记车辆问题',true)}
      <button class="action vehicle-action" type="button">重新检测</button>
    </div>
    <p class="vehicle-inspection__announcement" role="status"></p>`;
    const title = root.querySelector('#inspection-title');
    const note = root.querySelector('[data-inspection-note]');
    const percentage = root.querySelector('.vehicle-inspection__number b');
    const diagram = root.querySelector('.vehicle-inspection__diagram');
    const sweep = root.querySelector('.vehicle-inspection__sweep');
    const track = root.querySelector('.vehicle-inspection__track');
    const pins = [...root.querySelectorAll('.vehicle-inspection__pin')];
    const rows = [...root.querySelector('.vehicle-inspection__items').children];
    const actions = root.querySelector('.vehicle-inspection__actions');
    const announcement = root.querySelector('[role=status]');

    // Let the beam pause at each part before continuing the horizontal sweep.
    let previousX = 0;
    let depart = 0;
    const legs = [...items,{x:100}].map(({x})=>{
      const leg = {from:previousX,to:x,depart,arrive:depart+165+(x-previousX)*12};
      previousX = x;
      depart = leg.arrive+115;
      return leg;
    });
    const duration = legs[total].arrive;

    function start() {
      if (!root.isConnected) return;
      title.textContent = '正在自检';
      note.textContent = imageLabel + ' · ' + items[0].name;
      announcement.textContent = '';
      actions.hidden = true;
      sweep.hidden = reduced.matches;
      rows.forEach(row=>{ row.hidden = true; });
      pins.forEach(pin=>{ pin.hidden = true; });
      let completed = 0;
      const started = performance.now();

      function draw(now) {
        if (!root.isConnected) return;
        const elapsed = reduced.matches ? duration : Math.min(duration,now-started);
        const previousCount = completed;
        while (completed < total && elapsed >= legs[completed].arrive) {
          rows[completed].hidden = false;
          pins[completed].hidden = false;
          completed++;
        }
        if (completed !== previousCount || elapsed === 0) {
          note.textContent = completed < total ? imageLabel + ' · ' + items[completed].name : imageLabel;
          track.setAttribute('aria-valuenow',String(completed));
          track.setAttribute('aria-valuetext',`${completed} / ${total} 项`);
        }
        const leg = legs[completed];
        const fraction = Math.max(0,Math.min(1,(elapsed-leg.depart)/(leg.arrive-leg.depart)));
        diagram.style.setProperty('--inspection-sweep',`${leg.from+(leg.to-leg.from)*fraction}%`);
        track.style.setProperty('--inspection-progress',elapsed/duration);
        const progress = String(Math.floor(elapsed/duration*100));
        if (percentage.textContent !== progress) percentage.textContent = progress;
        if (elapsed < duration) {
          requestAnimationFrame(draw);
          return;
        }
        title.textContent = '自检已完成';
        note.innerHTML = summaryMarkup;
        announcement.textContent = '自检已完成。' + summary;
        sweep.hidden = true;
        actions.hidden = false;
      }

      draw(started);
    }

    actions.querySelector('button').onclick = () => {
      start();
      title.focus({preventScroll:true});
    };
    diagram.querySelector('img').decode().then(start,start);
  }

  function mountPosition(root, icon, fenceLink) {
    root.innerHTML = vehicleMap(icon) + `<div class="member-card"><h2>${demoLocation}</h2><p>演示车辆位置</p></div>` +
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

    root.classList.add('vehicle-settings');
    root.innerHTML = `
      <header class="vehicle-settings-overview">${icon('settings')}
        <div><h2>${escape(nameOf(model))}</h2><p>演示设置 · 更改保存在本机</p></div>
      </header>
      ${groups.map(([title,items])=>`<section class="vehicle-settings-group"><h2>${title}</h2>
        <div class="settings-list">${items.map(([id,label,description,content])=>`
          <details class="settings-disclosure" name="vehicle-settings" data-setting-section="${id}"${id===initialSection?' open':''}>
            <summary><span>${label}</span><small data-setting-value="${id}"></small>${icon('down')}</summary>
            <div class="settings-panel"><p>${description}</p>${content}</div>
          </details>`).join('')}</div></section>`).join('')}
      <p class="member-state" role="status" data-settings-status></p>`;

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
    const active = stateFor(model,car);
    const name = nameOf(model);
    root.classList.add('vehicle-auxiliary');
    if (key === 'details') {
      root.innerHTML = `<section class="member-card"><h2>${escape(name)}</h2><p>${car ? '已绑定演示车辆' : '虚拟车辆 · 演示数据'}</p>${readings([
        ...(car ? [['车辆识别码',car.vin]] : []), ['总里程',car ? number(demo.odometer) + ' km' : '待同步'], ['锁车状态',active.locked ? '已锁车' : '已解锁'],
        ['预计续航',demo.range + ' km'], ['剩余电量',demo.charge + '%'],
      ])}</section>
      ${car ? maintenanceCycle(model,car) : `<section class="member-card"><h2>保养周期</h2><p>绑定车辆资料同步后可查看里程与时间提醒。</p>${vehicleLink('#service/booking','预约保养',true)}</section>`}
      ${vehicleLink(base+'/inspect/result','车辆检测')}${vehicleLink(base+'/position','车辆位置')}
      ${Object.hasOwn(models,model) ? vehicleLink('#model/'+model,'查看车型介绍') : ''}${vehicleLink('#service/manual/'+encodeURIComponent(model),'车辆说明书')}`;
      return;
    }
    if (key === 'position') {
      return mountPosition(root,icon,base+'/fence');
    }
    if (key === 'fence') {
      root.innerHTML = vehicleMap(icon,true) + `<div class="member-card"><h2>车辆电子围栏</h2><p>${demoLocation}，围栏半径 500 米</p><p role="status"></p></div>` +
        '<button type="button" class="action action-dark vehicle-action"></button>';
      const button = root.querySelector('button');
      const status = root.querySelector('[role=status]');
      const preview = root.querySelector('.vehicle-fence-map');
      function sync() {
        preview.dataset.fenceActive = String(active.fence);
        status.textContent = active.fence ? '演示围栏已开启' : '演示围栏未开启';
        button.textContent = active.fence ? '关闭演示围栏' : '启用演示围栏';
      }
      button.onclick = () => {
        active.fence = !active.fence;
        write(sessionStorage,stateKey(model,car),active);
        sync();
      };
      sync();
      return;
    }
    if (key === 'inspect/result') {
      return mountInspection(root,model);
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

  window.PXIDVehicleDashboard = { mount, mountAuxiliary, mountPosition, photo, cutout, nameOf, titleOf, address, resetVirtual, maintenanceReading };
})();
