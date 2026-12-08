(() => {
  'use strict';

  // The self-hosted OpenStreetMap SVG uses these bounds and this local scale.
  const mapWidth = 640;
  const mapHeight = 400;
  const metersPerUnit = 4.3;
  const vehiclePoint = {x:320,y:200};
  const basemap = {
    src:'./media/shenzhen-east-road-basemap.svg',
    location:'淮安市清江浦区深圳东路18号附近',
    width:mapWidth,height:mapHeight,
  };
  const clamp = (value,min,max) => Math.min(max,Math.max(min,value));
  const distance = (a,b) => Math.hypot(a.x - b.x,a.y - b.y);
  const midpoint = (a,b) => ({x:(a.x + b.x)/2,y:(a.y + b.y)/2});
  const keyFor = (model,car) => 'pxid-h5-fence:' + (car?.id || model);

  function read(model,car,legacy = false) {
    try {
      const state = JSON.parse((car ? localStorage : sessionStorage).getItem(keyFor(model,car)));
      if (state && Array.isArray(state.points) && state.points.every(point=>
        Number.isFinite(point?.x) && point.x >= 0 && point.x <= mapWidth &&
        Number.isFinite(point?.y) && point.y >= 0 && point.y <= mapHeight)) {
        return {...state,enabled:state.enabled === true,legacy:state.legacy === true};
      }
    } catch {}
    return {points:[],enabled:legacy,legacy};
  }

  function store(model,car,state) {
    try {
      (car ? localStorage : sessionStorage).setItem(keyFor(model,car),JSON.stringify(state));
      return true;
    } catch { return false; }
  }

  const turn = (a,b,c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const between = (value,a,b) => value >= Math.min(a,b) && value <= Math.max(a,b);
  const onEdge = (a,b,p) => between(p.x,a.x,b.x) && between(p.y,a.y,b.y);

  function intersects(a,b,c,d) {
    const abC = turn(a,b,c);
    const abD = turn(a,b,d);
    const cdA = turn(c,d,a);
    const cdB = turn(c,d,b);
    const epsilon = 0.000001;
    if (Math.abs(abC) < epsilon && onEdge(a,b,c) || Math.abs(abD) < epsilon && onEdge(a,b,d) ||
        Math.abs(cdA) < epsilon && onEdge(c,d,a) || Math.abs(cdB) < epsilon && onEdge(c,d,b)) return true;
    return abC * abD < 0 && cdA * cdB < 0;
  }

  function regionError(points) {
    const count = points.length;
    if (count < 3) return '请在地图上至少添加 3 个图钉。';
    let area = 0;
    for (let i=0;i<count;i++) {
      const a = points[i];
      const b = points[(i+1)%count];
      area += a.x*b.y - b.x*a.y;
      for (let j=i+2;j<count;j++) {
        if (i === 0 && j === count-1) continue;
        if (intersects(a,b,points[j],points[(j+1)%count])) return '围栏边界交叉，请撤销后重新选点。';
      }
    }
    return Math.abs(area) < 8 ? '这几个点围成的区域太小，请重新选点。' : '';
  }

  function mount(root,model,car,icon,legacy) {
    let saved = read(model,car,legacy);
    let points = [...saved.points];
    let editing = !saved.legacy && !saved.points.length;
    let zoom = 1;
    let view;
    let center = {...vehiclePoint};
    let moved = false;
    const pointers = new Map();
    root.innerHTML = `
      <div class="vehicle-fence-inline">
        <div class="vehicle-fence-workspace">
          <figure class="vehicle-map vehicle-fence-map">
            <svg class="vehicle-fence-map__viewport" tabindex="0" aria-label="${basemap.location}的电子围栏地图" aria-describedby="fence-map-guide">
              <image href="${basemap.src}" width="${mapWidth}" height="${mapHeight}"/>
              <circle class="vehicle-fence-map__region" data-fence-legacy cx="${vehiclePoint.x}" cy="${vehiclePoint.y}" r="${500/metersPerUnit}" hidden/>
              <polygon class="vehicle-fence-map__region" data-fence-zone hidden/>
              <polyline class="vehicle-fence-map__line" data-fence-line hidden/>
              <defs><g id="fence-pin-shape"><path d="M0 0c-3-4-9-9-9-15a9 9 0 1 1 18 0c0 6-6 11-9 15Z"/><circle cx="0" cy="-15" r="2.7"/></g></defs>
              <g class="vehicle-fence-map__position" data-fence-location>
                <circle r="8"/><circle r="3" class="vehicle-fence-map__location-core"/><text x="12" y="4">演示车位</text>
              </g>
              <g class="vehicle-fence-map__pins" data-fence-pins></g>
            </svg>
            <div class="vehicle-fence-map__controls" role="group" aria-label="地图视图">
              <button type="button" data-map-zoom="in" aria-label="放大地图">${icon('plus')}</button>
              <button type="button" data-map-zoom="out" aria-label="缩小地图"><span aria-hidden="true">−</span></button>
              <button type="button" data-map-reset aria-label="回到演示车位">${icon('pin')}</button>
              <button type="button" data-map-expand aria-haspopup="dialog" aria-controls="vehicle-fence-fullscreen">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
                  stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>全屏
              </button>
            </div>
            <figcaption><span class="vehicle-map__scale"></span><a href="https://www.openstreetmap.org/copyright"
              target="_blank" rel="noopener">© OpenStreetMap</a></figcaption>
          </figure>
          <section class="member-card vehicle-fence-panel">
            <header><h2>车辆电子围栏</h2><span data-fence-state></span></header>
            <p class="vehicle-fence-panel__hint" data-fence-address>${basemap.location}</p>
            <p id="fence-map-guide">点击地图添加红色图钉。拖动平移，双指缩放。
              <span class="vehicle-map__keyboard">键盘可用方向键移动地图、回车添加图钉。</span></p>
            <p class="vehicle-fence-panel__hint" data-fence-hint aria-live="polite"></p>
            <div class="vehicle-fence-panel__tools" data-fence-tools>
              <button type="button" class="action" data-fence-undo>撤销一处</button>
              <button type="button" class="action" data-fence-clear>清空图钉</button>
              <button type="button" class="action" data-fence-cancel>取消编辑</button>
            </div>
            <div class="vehicle-fence-panel__actions">
              <button type="button" class="action" data-fence-edit>编辑围栏</button>
              <button type="button" class="action action-dark" data-fence-submit></button>
            </div>
            <p class="member-state" data-fence-feedback role="status"></p>
          </section>
        </div>
      </div>
      <dialog id="vehicle-fence-fullscreen" class="vehicle-fence-fullscreen" aria-label="全屏电子围栏地图">
        <button type="button" class="vehicle-fence-map__exit" data-map-exit autofocus>${icon('back')}退出全屏</button>
      </dialog>`;
    const inline = root.querySelector('.vehicle-fence-inline');
    const workspace = inline.firstElementChild;
    const fullscreen = root.querySelector('.vehicle-fence-fullscreen');
    const expand = workspace.querySelector('[data-map-expand]');
    const map = root.querySelector('.vehicle-fence-map');
    const viewport = map.querySelector('.vehicle-fence-map__viewport');
    const pinLayer = map.querySelector('[data-fence-pins]');
    const zone = map.querySelector('[data-fence-zone]');
    const line = map.querySelector('[data-fence-line]');
    const scale = map.querySelector('.vehicle-map__scale');
    const zoomIn = map.querySelector('[data-map-zoom="in"]');
    const zoomOut = map.querySelector('[data-map-zoom="out"]');
    const edit = root.querySelector('[data-fence-edit]');
    const submit = root.querySelector('[data-fence-submit]');
    const undo = root.querySelector('[data-fence-undo]');
    const clear = root.querySelector('[data-fence-clear]');
    const cancel = root.querySelector('[data-fence-cancel]');
    const feedback = root.querySelector('[data-fence-feedback]');

    function viewSize(rect) {
      const ratio = rect.width && rect.height ? rect.width/rect.height : 4/3;
      const width = Math.min(mapWidth,mapHeight*ratio)/zoom;
      return {width,height:width/ratio};
    }

    function renderView() {
      const rect = viewport.getBoundingClientRect();
      const {width,height} = viewSize(rect);
      const x = clamp(center.x,width/2,mapWidth-width/2);
      const y = clamp(center.y,height/2,mapHeight-height/2);
      view = {left:x-width/2,top:y-height/2,width,height};
      viewport.setAttribute('viewBox',`${view.left} ${view.top} ${width} ${height}`);
      const unitsPerPixel = width / (rect.width || 320);
      const metersPerPixel = unitsPerPixel * metersPerUnit;
      const scaleMeters = [25,50,100,200,500,1000].findLast(meters=>meters/metersPerPixel <= 82) || 25;
      scale.textContent = scaleMeters + ' 米';
      scale.style.width = scaleMeters/metersPerPixel + 'px';
      map.querySelector('[data-fence-location]').setAttribute('transform',
        `translate(${vehiclePoint.x} ${vehiclePoint.y}) scale(${unitsPerPixel})`);
      pinLayer.innerHTML = points.map(({x,y})=>`<use href="#fence-pin-shape"
        transform="translate(${x} ${y}) scale(${unitsPerPixel})"/>`).join('');
      zoomIn.disabled = zoom >= 4;
      zoomOut.disabled = zoom <= 1;
    }

    expand.onclick = () => {
      inline.style.minHeight = inline.getBoundingClientRect().height + 'px';
      fullscreen.append(workspace);
      fullscreen.showModal();
      renderView();
    };
    fullscreen.querySelector('[data-map-exit]').onclick = () => fullscreen.close();
    fullscreen.addEventListener('close',()=>{
      if (!root.isConnected) return;
      inline.append(workspace);
      inline.style.removeProperty('min-height');
      renderView();
      expand.focus({preventScroll:true});
    });

    function sync() {
      const coordinates = points.map(({x,y})=>`${x},${y}`).join(' ');
      zone.toggleAttribute('hidden',points.length < 3);
      line.toggleAttribute('hidden',points.length !== 2);
      zone.setAttribute('points',coordinates);
      line.setAttribute('points',coordinates);
      map.querySelector('[data-fence-legacy]').toggleAttribute('hidden',editing || !saved.legacy);
      map.dataset.fenceActive = String(saved.enabled && !editing);
      map.dataset.fenceEditing = String(editing);
      root.querySelector('[data-fence-state]').textContent = editing ? '编辑中' : saved.enabled ? '已开启' : '未开启';
      root.querySelector('[data-fence-hint]').textContent = editing
        ? `已选 ${points.length} 个点 · ${points.length >= 3 ? '点首枚图钉闭合，或点下方按钮' : '至少需要 3 个点'}`
        : saved.legacy ? '演示车位周边 500 米 · 可编辑为自定义区域' : `自定义围栏 · ${points.length} 个边界点`;
      root.querySelector('[data-fence-tools]').hidden = !editing;
      edit.hidden = editing;
      cancel.hidden = !saved.legacy && !saved.points.length;
      undo.disabled = clear.disabled = !points.length;
      submit.disabled = editing && points.length < 3;
      submit.textContent = editing ? '保存并启用围栏' : saved.enabled ? '关闭围栏' : '启用围栏';
      renderView();
    }

    function save() {
      if (editing) {
        feedback.textContent = regionError(points);
        if (feedback.textContent) return;
      }
      const next = editing ? {points:[...points],enabled:true,legacy:false} : {...saved,enabled:!saved.enabled};
      if (!store(model,car,next)) {
        feedback.textContent = '围栏暂时无法保存，请重试。';
        return;
      }
      saved = next;
      editing = false;
      sync();
      feedback.textContent = saved.enabled ? '演示围栏已开启。' : '演示围栏已关闭。';
      submit.focus({preventScroll:true});
    }

    const position = event => ({x:event.clientX,y:event.clientY});
    function pointAt(point,rect = viewport.getBoundingClientRect()) {
      return {x:view.left+(point.x-rect.left)*view.width/rect.width,y:view.top+(point.y-rect.top)*view.height/rect.height};
    }

    function move(factor,before,after = before) {
      const rect = viewport.getBoundingClientRect();
      const anchor = pointAt(before,rect);
      zoom = clamp(zoom*factor,1,4);
      const {width,height} = viewSize(rect);
      center = {
        x:anchor.x - ((after.x-rect.left)/rect.width-.5)*width,
        y:anchor.y - ((after.y-rect.top)/rect.height-.5)*height,
      };
      renderView();
    }

    function addPoint(screen) {
      if (!editing) return;
      const point = pointAt(screen);
      const units = view.width / viewport.clientWidth;
      const hit = pin => distance(point,pin) < 11*units ||
        distance(point,{x:pin.x,y:pin.y-14*units}) < 10*units;
      if (points.length >= 3 && hit(points[0])) {
        save();
        return;
      }
      if (points.some(hit)) return;
      points.push({x:clamp(Math.round(point.x*10)/10,0,mapWidth),y:clamp(Math.round(point.y*10)/10,0,mapHeight)});
      feedback.textContent = '';
      sync();
    }

    const centerScreen = () => {
      const rect = viewport.getBoundingClientRect();
      return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
    };
    zoomIn.onclick = () => move(1.4,centerScreen());
    zoomOut.onclick = () => move(1/1.4,centerScreen());
    map.querySelector('[data-map-reset]').onclick = () => { zoom=1; center={...vehiclePoint}; renderView(); };
    undo.onclick = () => { points.pop(); feedback.textContent=''; sync(); };
    clear.onclick = () => { points=[]; feedback.textContent=''; sync(); };
    edit.onclick = () => {
      editing = true;
      feedback.textContent = '';
      sync();
      viewport.focus({preventScroll:true});
    };
    cancel.onclick = () => {
      points = [...saved.points];
      editing = false;
      feedback.textContent = '';
      sync();
      edit.focus();
    };
    submit.onclick = save;

    viewport.addEventListener('pointerdown',event=>{
      if (event.button !== 0) return;
      if (!pointers.size) moved = false;
      else moved = true;
      const point = position(event);
      pointers.set(event.pointerId,{...point,start:point});
      viewport.setPointerCapture(event.pointerId);
    });
    viewport.addEventListener('pointermove',event=>{
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const after = position(event);
      pointers.set(event.pointerId,{...after,start:before.start});
      const second = [...pointers].find(([id])=>id !== event.pointerId)?.[1];
      if (second) {
        move(distance(after,second)/Math.max(1,distance(before,second)),midpoint(before,second),midpoint(after,second));
      } else if (moved || distance(before.start,after) > 5) {
        move(1,moved ? before : before.start,after);
        moved = true;
      }
    });
    viewport.addEventListener('pointerup',event=>{
      const contact = pointers.get(event.pointerId);
      if (!contact) return;
      pointers.delete(event.pointerId);
      if (!moved && !pointers.size && distance(contact.start,position(event)) <= 5) addPoint(position(event));
    });
    viewport.addEventListener('lostpointercapture',event=>pointers.delete(event.pointerId));
    viewport.addEventListener('wheel',event=>{
      event.preventDefault();
      move(event.deltaY < 0 ? 1.22 : 1/1.22,position(event));
    },{passive:false});
    viewport.addEventListener('keydown',event=>{
      const offsets = {ArrowLeft:[36,0],ArrowRight:[-36,0],ArrowUp:[0,36],ArrowDown:[0,-36]};
      const screen = centerScreen();
      if (Object.hasOwn(offsets,event.key)) {
        event.preventDefault();
        const [x,y] = offsets[event.key];
        move(1,screen,{x:screen.x+x,y:screen.y+y});
      } else if (event.key === 'Enter' && editing) {
        event.preventDefault();
        addPoint(screen);
      }
    });
    const resize = new ResizeObserver(()=>{
      if (viewport.isConnected) renderView();
      else resize.disconnect();
    });
    resize.observe(viewport);
    sync();
  }

  window.PXIDVehicleFence = { basemap, mount, read };
})();
