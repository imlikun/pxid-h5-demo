// Keep one renderer active as the user moves between vehicle and configuration pages.
const screen = document.querySelector('#screen, #page');
const ownerPage = screen.id === 'page';
const partNames = {rear:'rear-carrier',bag:'side-bag',front:'front-carrier',mirror:'mirror-set',phone:'phone-mount'};
const colors = {brown:'walnut',graphite:'black'};
let slot;
let session;

function p5Options(options,normalize) {
  const selection = options.selections || {};
  return normalize({
    color:colors[selection.finish] || selection.finish,
    battery:selection.battery,
    motor:selection.motor,
    wheels:selection.rim==='gunmetal'?'graphite':selection.rim,
    material:selection.material==='matte'?'paint':selection.material,
    trim:selection.trim==='caramel'?'brown':selection.trim,
    selected:(selection.parts || []).map(part=>partNames[part]).filter(Boolean),
    bagSide:options.bagSide
  });
}

function p5Angle(viewer,options,kind) {
  if (kind==='owner') viewer.overview(false);
  else if (options.view==='p5-scene') viewer.showSide(-1);
  else if (['p5-battery','part-p5-battery'].includes(options.view)) viewer.focusBattery();
  else if (options.view==='part-p5-motor') viewer.focusMotor();
  else if (options.view?.startsWith('part-p5-finish')) viewer.focusBounds(viewer.nodeBounds.get(25));
  else if (options.view?.startsWith('part-p5-trim')) viewer.focusTrim();
  else if (options.view==='p5-drive') viewer.focusDetails();
  else if (options.category==='wheel') viewer.focusWheels();
  else viewer.overview(false);
}

function updateViewer(current) {
  if (!slot || !current.ready) return;
  current.viewer.paused = document.hidden;
  slot.dataset.modelReady = 'true';
  const options = JSON.parse(slot.dataset.modelOptions);
  const kind = slot.dataset.modelKind;
  const view = kind+'/'+(options.category || '')+'/'+(options.view || '');
  current.viewer.resize();
  if (current.model==='P5') {
    const config = p5Options(options,current.normalize);
    const key = JSON.stringify(config);
    if (key!==current.config) current.viewer.setConfig(config);
    current.config = key;
    if (view!==current.angle) p5Angle(current.viewer,options,kind);
    if (kind==='config') {
      for (const caption of screen.querySelectorAll('.v2-option[data-group="finish"] small')) {
        if (caption.textContent==='暂无对应整车图') caption.textContent='3D 配色预览';
      }
    }
  } else {
    current.viewer.setFinish(options.selections?.finish);
    if (view!==current.angle) current.viewer.overview(options.view?.includes('side')?-1:1);
  }
  current.angle = view;
}

async function loadViewer(current) {
  try {
    if (current.model==='P5') {
      const [{P5Viewer},catalog] = await Promise.all([
        import('./p5-viewer.js?v=6'),import('./business-catalog.js?v=6')
      ]);
      current.normalize = catalog.normalize;
      current.viewer = new P5Viewer(current.host,()=>{});
      await current.viewer.init(catalog.defaults(),()=>{});
      current.viewer.renderer.setClearColor(0x000000,0);
    } else {
      const {VehicleViewer} = await import('./vehicle-viewer.js?v=3');
      current.viewer = new VehicleViewer(current.host,current.model);
      await current.viewer.init();
    }
    if (current!==session) {
      current.viewer.dispose();
      return;
    }
    const canvas = current.viewer.renderer.domElement;
    current.viewer.controls.enableZoom = true;
    canvas.setAttribute('aria-label',`${current.model} 三维车模，可拖动旋转和缩放`);
    canvas.style.touchAction = 'none';
    current.ready = true;
    current.viewer.paused = !slot;
    updateViewer(current);
  } catch (error) {
    current.viewer?.dispose();
    console.warn('Vehicle preview unavailable:',current.model,error.message);
  }
}

function attachModel() {
  const next = ownerPage || document.body.dataset.mode==='app' ? screen.querySelector('.vehicle-model-slot') : null;
  if (next===slot) return;
  slot = next;
  if (!slot) {
    session?.host.remove();
    if (session?.viewer) session.viewer.paused = true;
    if (session) session.angle = '';
    return;
  }
  const model = slot.dataset.vehicleModel;
  const changed = session?.model!==model;
  if (changed) {
    if (session?.ready) session.viewer.dispose();
    session?.host.remove();
    const host = document.createElement('div');
    host.className = 'vehicle-model-host';
    session = {model,host};
  }
  slot.prepend(session.host);
  slot.querySelector('[data-model-reset]')?.addEventListener('click',()=>session?.viewer?.overview());
  for (const button of slot.querySelectorAll('[data-model-zoom]')) {
    button.addEventListener('click',()=>zoomModel(button.dataset.modelZoom==='in'? .80 : 1.25));
  }
  if (changed) loadViewer(session);
  else updateViewer(session);
}

function zoomModel(factor) {
  const viewer = session?.viewer;
  if (!viewer) return;
  if (viewer.zoom) {
    viewer.zoom(factor);
    return;
  }
  const {camera,controls} = viewer;
  const offset = camera.position.clone().sub(controls.target);
  const distance = Math.min(controls.maxDistance,Math.max(controls.minDistance,offset.length()*factor));
  camera.position.copy(controls.target).add(offset.setLength(distance));
  controls.update();
}

const displayObserver = new MutationObserver(attachModel);
displayObserver.observe(screen,{childList:true,subtree:ownerPage});
if (!ownerPage) displayObserver.observe(document.body,{attributes:true,attributeFilter:['data-mode']});
document.addEventListener('visibilitychange',() => {
  if (session?.viewer) session.viewer.paused = !slot || document.hidden;
});
attachModel();
