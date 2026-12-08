(() => {
  'use strict';

  const vehicleLocation = {lat:33.6035,lng:119.10545};
  const metersPerUnit = 4.3;
  const latitudeUnits = 110900 / metersPerUnit;
  const longitudeUnits = 111320 * Math.cos(vehicleLocation.lat * Math.PI / 180) / metersPerUnit;
  const latitudeLimit = 85.05112878;
  const world = [[-latitudeLimit,-180],[latitudeLimit,180]];
  const firstZoom = 16;
  const scaleMarks = [1,2,5,10,20,50,100,200,500,1000,2000,5000,10000,20000,50000,100000,200000,500000,1000000,2000000];
  const leafletDirectory = new URL('./vendor/leaflet/',document.currentScript.src);
  const localBasemap = './media/shenzhen-east-road-geofence.svg';
  const basemap = {
    src:'./media/shenzhen-east-road-basemap.svg',
    location:'淮安市清江浦区深圳东路18号附近',
    width:640,height:400,
  };
  let mapEngine;

  // Preserve the projection used by the earlier road map and its saved pins.
  const latLng = ({x,y})=>({
    lat:vehicleLocation.lat - (y-200) / latitudeUnits,
    lng:vehicleLocation.lng + (x-320) / longitudeUnits,
  });
  const pointFrom = ({lat,lng})=>({
    x:Math.round((320 + (lng-vehicleLocation.lng) * longitudeUnits) * 100) / 100,
    y:Math.round((200 - (lat-vehicleLocation.lat) * latitudeUnits) * 100) / 100,
  });
  const keyFor = (model,car) => 'pxid-h5-fence:' + (car?.id || model);
  const between = (value,a,b) => value >= Math.min(a,b) && value <= Math.max(a,b);

  function loadMapEngine() {
    if (mapEngine) return mapEngine;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('leaflet.css',leafletDirectory);
    const script = document.createElement('script');
    script.src = new URL('leaflet.js',leafletDirectory);
    mapEngine = Promise.all([stylesheet,script].map(element=>new Promise((resolve,reject)=>{
      element.onload = resolve;
      element.onerror = reject;
      document.head.append(element);
    }))).then(()=>window.L).catch(error=>{
      stylesheet.remove();
      script.remove();
      mapEngine = undefined;
      throw error;
    });
    return mapEngine;
  }

  function read(model,car,legacy = false) {
    try {
      const state = JSON.parse((car ? localStorage : sessionStorage).getItem(keyFor(model,car)));
      if (state && Array.isArray(state.points) && state.points.every(point=>{
        if (!Number.isFinite(point?.x) || !Number.isFinite(point?.y)) return false;
        const {lat,lng} = latLng(point);
        return Math.abs(lat) <= latitudeLimit && Math.abs(lng) <= 180;
      })) {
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

  async function mount(root,model,car,icon,legacy) {
    let saved = read(model,car,legacy);
    let points = [...saved.points];
    let editing = !saved.legacy && !saved.points.length;
    root.innerHTML = `
      <div class="vehicle-fence-inline">
        <div class="vehicle-fence-workspace">
          <figure class="vehicle-map vehicle-fence-map">
            <div class="vehicle-fence-map__viewport" role="region" aria-label="${basemap.location}的电子围栏地图"
              aria-describedby="fence-map-guide"></div>
            <p class="vehicle-fence-map__state" data-map-state role="status">正在加载地图</p>
            <div class="vehicle-fence-map__controls" role="group" aria-label="地图视图">
              <button type="button" data-map-zoom="in" aria-label="放大地图" disabled>${icon('plus')}</button>
              <button type="button" data-map-zoom="out" aria-label="缩小地图" disabled><span aria-hidden="true">−</span></button>
              <button type="button" data-map-reset aria-label="回到演示车位" disabled>${icon('pin')}</button>
              <button type="button" data-map-expand aria-haspopup="dialog" aria-controls="vehicle-fence-fullscreen" disabled>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
                  stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/></svg>全屏
              </button>
            </div>
            <figcaption><span class="vehicle-map__scale" hidden></span><a href="https://www.openstreetmap.org/copyright"
              target="_blank" rel="noopener">© OpenStreetMap</a></figcaption>
          </figure>
          <section class="member-card vehicle-fence-panel">
            <header><h2>车辆电子围栏</h2><span data-fence-state></span></header>
            <p class="vehicle-fence-panel__hint" data-fence-address>${basemap.location}</p>
            <p id="fence-map-guide">点击地图添加红色图钉。拖动平移，双指缩放。
              <span class="vehicle-map__keyboard">键盘可用方向键移动地图、回车添加图钉。</span></p>
            <p class="vehicle-fence-panel__hint" data-fence-hint aria-live="polite"></p>
            <div class="vehicle-fence-panel__tools" data-fence-tools hidden>
              <button type="button" class="action" data-fence-undo>撤销一处</button>
              <button type="button" class="action" data-fence-clear>清空图钉</button>
              <button type="button" class="action" data-fence-cancel>取消编辑</button>
            </div>
            <div class="vehicle-fence-panel__actions">
              <button type="button" class="action" data-fence-edit disabled>编辑围栏</button>
              <button type="button" class="action action-dark" data-fence-submit disabled>保存并启用围栏</button>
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
    const map = workspace.querySelector('.vehicle-fence-map');
    const viewport = map.querySelector('.vehicle-fence-map__viewport');
    const mapState = map.querySelector('[data-map-state]');
    const scale = map.querySelector('.vehicle-map__scale');
    const zoomIn = map.querySelector('[data-map-zoom="in"]');
    const zoomOut = map.querySelector('[data-map-zoom="out"]');
    const recenter = map.querySelector('[data-map-reset]');
    const expand = map.querySelector('[data-map-expand]');
    const edit = workspace.querySelector('[data-fence-edit]');
    const submit = workspace.querySelector('[data-fence-submit]');
    const undo = workspace.querySelector('[data-fence-undo]');
    const clear = workspace.querySelector('[data-fence-clear]');
    const cancel = workspace.querySelector('[data-fence-cancel]');
    const feedback = workspace.querySelector('[data-fence-feedback]');
    const L = await loadMapEngine().catch(()=>null);
    if (!viewport.isConnected) return;
    if (!L) {
      mapState.textContent = '地图暂时无法加载，请返回重试。';
      return;
    }

    const live = L.map(viewport,{
      zoomControl:false,attributionControl:false,doubleClickZoom:false,minZoom:4,maxZoom:20,zoomSnap:.5,
      maxBounds:world,maxBoundsViscosity:1,trackResize:false,
    }).setView(vehicleLocation,firstZoom);
    const fallbackPane = live.createPane('fence-fallback');
    fallbackPane.style.zIndex = '190';
    const fallbackBounds = [latLng({x:-780,y:1300}),latLng({x:1420,y:-900})];
    L.imageOverlay(localBasemap,fallbackBounds,{pane:'fence-fallback',alt:''}).addTo(live);

    let receivedTile = false;
    let failedTile = false;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxNativeZoom:19,maxZoom:20,noWrap:true,keepBuffer:1,
      updateWhenIdle:true,updateWhenZooming:false,referrerPolicy:'strict-origin-when-cross-origin',
    }).on('loading',()=>{ receivedTile = false; failedTile = false; })
      .on('tileload',()=>{ receivedTile = true; mapState.hidden = true; })
      .on('tileerror',()=>{ failedTile = true; })
      .on('load',()=>{
        mapState.textContent = '在线地图暂未加载';
        mapState.hidden = receivedTile || !failedTile;
      }).addTo(live);

    const carIcon = L.divIcon({className:'vehicle-fence-map__position',iconSize:[16,16]});
    L.marker(vehicleLocation,{icon:carIcon,interactive:false,keyboard:false})
      .bindTooltip('演示车位',{className:'vehicle-fence-map__car-label',permanent:true,direction:'right',offset:[9,0],opacity:1})
      .addTo(live);
    const pinIcon = L.divIcon({
      className:'vehicle-fence-map__pin',iconSize:[22,27],iconAnchor:[11,27],
      html:'<svg viewBox="-11 -27 22 27" aria-hidden="true"><path d="M0-1c-3-4-9-9-9-15a9 9 0 1 1 18 0c0 6-6 11-9 15Z"/><circle cx="0" cy="-16" r="2.7"/></svg>',
    });
    const geometry = L.layerGroup().addTo(live);
    const pinLayer = L.layerGroup().addTo(live);
    if (points.length) live.fitBounds(points.map(latLng),{padding:[26,26],maxZoom:firstZoom,animate:false});

    function syncView() {
      const size = live.getSize();
      if (!size.x) return;
      const scaleWidth = Math.min(size.x/3,104);
      const center = size.divideBy(2);
      const offset = L.point(scaleWidth/2,0);
      const meters = live.distance(live.containerPointToLatLng(center.subtract(offset)),
        live.containerPointToLatLng(center.add(offset)));
      const mark = scaleMarks.findLast(value=>value<=meters) || scaleMarks[0];
      scale.textContent = mark >= 1000 ? mark/1000 + ' 公里' : mark + ' 米';
      scale.style.width = mark/meters * scaleWidth + 'px';
      scale.hidden = false;
      zoomIn.disabled = live.getZoom() >= live.getMaxZoom();
      zoomOut.disabled = live.getZoom() <= live.getMinZoom();
    }

    function sync() {
      const coordinates = points.map(latLng);
      const active = saved.enabled && !editing;
      const style = {
        className:'vehicle-fence-map__region',weight:2,fillOpacity:active ? .20 : .11,
        dashArray:active ? null : '5 4',interactive:false,
      };
      geometry.clearLayers();
      if (coordinates.length >= 3) L.polygon(coordinates,style).addTo(geometry);
      if (coordinates.length === 2) L.polyline(coordinates,style).addTo(geometry);
      if (saved.legacy && !editing) L.circle(vehicleLocation,{...style,radius:500}).addTo(geometry);
      pinLayer.clearLayers();
      for (const point of coordinates) L.marker(point,{icon:pinIcon,interactive:false,keyboard:false}).addTo(pinLayer);
      map.dataset.fenceEditing = String(editing);
      workspace.querySelector('[data-fence-state]').textContent = editing ? '编辑中' : active ? '已开启' : '未开启';
      workspace.querySelector('[data-fence-hint]').textContent = editing
        ? `已选 ${points.length} 个点 · ${points.length >= 3 ? '点首枚图钉闭合，或点下方按钮' : '至少需要 3 个点'}`
        : saved.legacy ? '演示车位周边 500 米 · 可编辑为自定义区域' : `自定义围栏 · ${points.length} 个边界点`;
      workspace.querySelector('[data-fence-tools]').hidden = !editing;
      edit.hidden = editing;
      cancel.hidden = !saved.legacy && !saved.points.length;
      undo.disabled = clear.disabled = !points.length;
      submit.disabled = editing && points.length < 3;
      submit.textContent = editing ? '保存并启用围栏' : active ? '关闭围栏' : '启用围栏';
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

    function addPoint(location) {
      if (!editing || !L.latLngBounds(world).contains(location)) return;
      const cursor = live.latLngToContainerPoint(location);
      const hit = point => {
        const tip = live.latLngToContainerPoint(latLng(point));
        return cursor.distanceTo(tip) < 11 || cursor.distanceTo(tip.subtract([0,15])) < 10;
      };
      if (points.length >= 3 && hit(points[0])) {
        save();
        return;
      }
      if (points.some(hit)) return;
      points.push(pointFrom(location));
      feedback.textContent = '';
      sync();
    }

    const resizeMap = ()=>live.invalidateSize({animate:false,debounceMoveend:true});
    expand.disabled = recenter.disabled = edit.disabled = false;
    zoomIn.onclick = () => live.zoomIn(1,{animate:false});
    zoomOut.onclick = () => live.zoomOut(1,{animate:false});
    recenter.onclick = () => live.setView(vehicleLocation,firstZoom,{animate:false});
    expand.onclick = () => {
      inline.style.minHeight = inline.getBoundingClientRect().height + 'px';
      fullscreen.append(workspace);
      fullscreen.showModal();
      resizeMap();
      syncView();
    };
    fullscreen.querySelector('[data-map-exit]').onclick = () => fullscreen.close();
    fullscreen.addEventListener('close',()=>{
      if (!viewport.isConnected) return;
      inline.append(workspace);
      inline.style.removeProperty('min-height');
      resizeMap();
      syncView();
      expand.focus({preventScroll:true});
    });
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
    live.on('click',event=>addPoint(event.latlng));
    live.on('move zoomend',syncView);
    viewport.addEventListener('keydown',event=>{
      if (event.key === 'Enter' && editing) {
        event.preventDefault();
        addPoint(live.getCenter());
      }
    });
    const resize = new ResizeObserver(()=>{
      if (viewport.isConnected) {
        resizeMap();
        syncView();
      } else {
        resize.disconnect();
        live.remove();
      }
    });
    resize.observe(viewport);
    sync();
    syncView();
  }

  window.PXIDVehicleFence = { basemap, mount, read };
})();
