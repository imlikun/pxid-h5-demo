/* 品向智行 V3 原版定制界面与交互，保存和读取由 H5 接口提供。 */
(() => {
  'use strict';

  const {models:V2_MODELS, modelOrder:models, labels:V2_LABELS, introductions:modelIntroductions, assets} =
    window.PXIDConfigurationCatalog;
  const api = window.PXIDConfigurations;
  const shop = window.PRODUCTS;
  const screen = document.querySelector('#screen');
  const dialog = document.querySelector('#sheet');
  const device = document.querySelector('#device');
  const toast = document.querySelector('#toast');
  const routeTitles = { 'config-models':'选择车型', config:'定制爱车', 'config-done':'我的定制' };
  const entry = new URLSearchParams(location.search);
  const knownModel = key => Object.hasOwn(V2_MODELS, key);
  const fragmentModel = location.hash.split('/').pop();
  const entryModel = knownModel(entry.get('model')) ? entry.get('model') : knownModel(fragmentModel) ? fragmentModel : 'P5';
  const from = entry.get('from');
  const state = { model:entryModel, route:'config-models', tab:['profile','garage'].includes(from) ? 'profile' : 'vehicle' };
  const scrollBehavior = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  const image = key => assets[key] || assets.p9;
  const v2Gallery = (key, caption, format = '') => ({key, caption, format});
  let plansStatus = 'loading';
  let signedIn = false;
  let pendingRead;
  let saveInProgress = false;
  let lastSave;
  let previousFocus;
  let toastTimer;

  const glyphs = {
    "bag": "<path d=\"M5 8h14l1 12H4L5 8Z\"/><path d=\"M9 10V7a3 3 0 0 1 6 0v3\"/>",
    "next": "<path d=\"m9 5 7 7-7 7\"/>",
    "back": "<path d=\"m15 5-7 7 7 7\"/>",
    "down": "<path d=\"m6 9 6 6 6-6\"/>",
    "close": "<path d=\"m6 6 12 12M6 18 18 6\"/>",
    "box": "<path d=\"m4 8 8-4 8 4v9l-8 4-8-4zm0 0 8 4 8-4m-8 4v9\"/>",
    "data": "<path d=\"M6 3h9l4 4v14H6zM9 11h6m-6 4h6m-3-4v4\"/>",
    "route": "<circle cx=\"5\" cy=\"6\" r=\"2\"/><circle cx=\"19\" cy=\"18\" r=\"2\"/><path d=\"M7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8\"/>",
    "check": "<path d=\"m5 12 4 4L19 6\"/>",
    "settings": "<path d=\"M4 7h16M4 12h16M4 17h16M8 5v4m8 1v4m-7 1v4\"/>",
    "battery": "<rect x=\"3\" y=\"7\" width=\"16\" height=\"10\" rx=\"2\"/><path d=\"M21 10v4m-15-2h8\"/>",
    "spark": "<path d=\"m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z\"/>",
    "info": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 11v6m0-9h.01\"/>",
    "plus": "<path d=\"M12 5v14M5 12h14\"/>",
    "list": "<path d=\"M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01\"/>"
  };
  const icon = (name, size = '') => `<svg class="icon ${size}" viewBox="0 0 24 24" aria-hidden="true">${glyphs[name] || glyphs.info}</svg>`;
  const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const button = (text, to, style = 'dark', attrs = '') => `<button type="button" class="button ${style}" data-go="${to}" ${attrs}>${text}</button>`;
  const act = (text, action, style = 'primary', attrs = '') => `<button type="button" class="button ${style}" data-action="${action}" ${attrs}>${text}</button>`;
  const iconButton = (name, label, attrs) => `<button class="icon-button" aria-label="${label}" ${attrs}>${icon(name)}</button>`;
  const empty = (name, title, body, action = '') => `<div class="surface empty"><span class="empty-glyph">${icon(name,'lg')}</span><h2>${title}</h2><p class="small">${body}</p>${action}</div>`;
  const bar = (title, action = '') => `<header class="subhead">${iconButton('back','返回','data-action="back"')}<h1 tabindex="-1">${title}</h1>${action}</header>`;
  const sub = (title, body, action = '') => `<div class="page">${bar(title,action)}<div class="content">${body}</div></div>`;

  function scrollToOption(target) {
    const list = target?.closest('.v2-options');
    if (!list) return;
    const offset = target.getBoundingClientRect().top - list.getBoundingClientRect().top;
    list.scrollBy({top:offset-8,behavior:scrollBehavior()});
  }

  function showModelInConfig(model,view) {
    if (model==='P5') return true;
    if (view.startsWith('part-')) return false;
    if (model==='P9' && ['p9-snow','p9-supermoto','p9-light','p9-rear','p9-battery'].includes(view)) return false;
    return model!=='P4' || !['p4-charcoal','p4-green','p4-fold','p4-wheel','p4-battery'].includes(view);
  }
  
  const modeledVehicles = new Set(['P2','P4','P5','P9']);
  
  function vehicleModelMarkup(model,kind,options={}) {
    if (!modeledVehicles.has(model)) return '';
    return `<div class="vehicle-model-slot" data-vehicle-model="${model}" data-model-kind="${kind}" data-model-options="${escapeHtml(JSON.stringify(options))}">
      <span class="vehicle-model-hint"><span>拖动旋转 · 滚轮缩放</span><span>拖动旋转 · 双指缩放</span></span>
      <div class="vehicle-model-controls" role="group" aria-label="模型视图">
        <button type="button" data-model-zoom="out" aria-label="缩小模型" title="缩小">−</button>
        <button type="button" data-model-zoom="in" aria-label="放大模型" title="放大">+</button>
        <button type="button" class="vehicle-model-reset" data-model-reset aria-label="重置视角" title="重置视角">重置</button>
      </div>
    </div>`;
  }

  const v2Drafts = new Map();
  let v2Saved = [];
  const v2UI = {category:'body', index:0, context:null, previous:null, pick:'P9', filter:'all'};
  const v2ClosedGroups = new Set();
  const v2ModelFilters = {all:'全部',scooter:'滑板车',ebike:'电助力车',offroad:'越野摩托',golf:'概念'};
  const v2ModelTypes = {P1:'scooter',P5:'ebike',G1:'golf',P2:'ebike',P3:'scooter',P4:'ebike',P9:'offroad'};
  const v2WheelPhotos = {P1:'p1-config-wheel',P5:'p5-config-wheel',P2:'p2-config-wheel',P3:'p3-config-wheel',P4:'p4-wheel'};
  const v2Icons = {
    expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
    search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    layers:'<path d="m12 4 8 4-8 4-8-4 8-4zm-8 8 8 4 8-4m-16 4 8 4 8-4"/>',
    zap:'<path d="m13 3-8 11h6l-1 7 9-11h-6l1-7Z"/>',
    wheel:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.1"/><path d="M12 4v6m0 4v6m-8-8h6m4 0h6"/>'
  };
  Object.assign(glyphs,v2Icons);
  
  function v2Draft(model = state.model) {
    if (!v2Drafts.has(model)) {
      const saved = v2Saved.find(plan=>plan.model===model);
      const selections = {};
      for (const group of Object.values(V2_MODELS[model].groups).flat()) {
        const available = group.entries.map(item=>item.id);
        if (group.mode==='one') selections[group.id]=available.includes(saved?.selections[group.id]) ? saved.selections[group.id] : available[0];
        if (group.mode==='many') {
          const previous = Array.isArray(saved?.selections[group.id]) ? saved.selections[group.id] : [];
          selections[group.id]=previous.filter(item=>available.includes(item));
        }
      }
      if (model==='P5' && selections.parts.includes('bag') && !selections.parts.includes('rear')) selections.parts.push('rear');
      const bagSide = ['left','right','both'].includes(saved?.bagSide) ? saved.bagSide : 'left';
      v2Drafts.set(model,{selections,bagSide});
    }
    return v2Drafts.get(model);
  }
  
  const v2Model = () => V2_MODELS[state.model];
  const v2Groups = () => Object.values(v2Model().groups).flat();
  const v2GroupById = id => v2Groups().find(group=>group.id===id);
  const v2Selected = (group,item) => group.mode==='one' ? v2Draft().selections[group.id]===item.id : group.mode==='many' && v2Draft().selections[group.id].includes(item.id);
  const v2Arrow = (name,label,attrs) => iconButton(name,label,attrs);
  const v2Image = (key,label,format = '') => `<img class="v2-photo ${format}" src="${image(key)}" alt="${escapeHtml(label)}" draggable="false">`;
  
  function v2ColorPreview() {
    const model = v2Model();
    const group = model.groups.body[0];
    const entry = group.entries.find(item=>item.id===v2Draft().selections[group.id]);
    const key = entry?.photo || model.fallback;
    const caption = entry?.previewLabel || (entry?.photo ? (state.model==='G1'?'G1 概念图':entry.label+' · 整车') : (entry?.label || model.name)+' · 整车参考图');
    return v2Gallery(key,caption,model.modes?.[key] || '');
  }
  
  function v2Images() {
    const model = v2Model();
    const contextual = v2UI.context ? [v2UI.context] : [];
    const all = [v2ColorPreview(),...contextual,...model.visual];
    return all.filter((item,i)=>all.findIndex(other=>other.key===item.key)===i);
  }
  
  function v2ActiveImage() {
    const images = v2Images();
    return images[Math.min(v2UI.index,images.length-1)];
  }
  
  function v2PhotoStage() {
    const items = v2Images();
    const current = v2ActiveImage();
    const prior = v2UI.previous;
    const shot = (item, previous=false) => `<div class="v2-shot ${previous?'v2-old':prior?'v2-new':''}" ${previous?'aria-hidden="true"':''}>
        <div class="v2-image-panel" data-photo="${item.key}">
          ${v2Image(item.key,previous?'':item.caption,item.format)}
          ${!previous && showModelInConfig(state.model,item.key)?vehicleModelMarkup(state.model,'config',{...v2Draft(),view:item.key,category:v2UI.category}):''}
        </div>
        <p>${escapeHtml(item.caption)}</p></div>`;
    return `<section class="v2-preview ${current.format==='dark'?'v2-has-dark':''}" aria-label="车辆与部件预览">
        ${prior?shot(prior,true):''}${shot(current)}
        <div class="v2-views" aria-label="图片角度">${items.map((item,index)=>`<button class="v2-view" aria-label="${escapeHtml(item.caption)}" data-v2="view" data-value="${index}" aria-pressed="${item.key===current.key}"><span aria-hidden="true"></span></button>`).join('')}</div>
        ${v2Arrow('expand','查看大图','data-v2="zoom"')}
      </section>`;
  }
  
  function v2Tabs() {
    return `<div class="v2-tabs">
      <div class="v2-tabscroll" role="group" aria-label="选配类别">
        ${Object.entries(V2_LABELS).map(([id,label])=>`<button aria-pressed="${id===v2UI.category}" data-v2="category" data-value="${id}">${label}</button>`).join('')}
      </div>${v2Arrow('search','搜索配置','data-v2="search"')}
    </div>`;
  }
  
  function v2Option(group,item) {
    const selected = v2Selected(group,item);
    const model = v2Model();
    const visual = item.swatch && (group.id==='finish' || !item.photo)
      ? `<span class="v2-option-media v2-swatch" style="--finish:${item.swatch}"></span>`
      : item.photo
        ? `<span class="v2-option-media">${v2Image(item.photo,item.label,model.modes?.[item.photo] || '')}</span>`
        : `<span class="v2-option-media v2-option-icon">${icon(item.glyph,'lg')}</span>`;
    const active = group.mode==='ref' ? '' : `aria-pressed="${selected}"`;
    const mark = group.mode==='ref' ? icon('info','sm') : group.mode==='many' ? icon(selected?'check':'plus','sm') : '';
    const note = group.id==='finish' && !modelIntroductions[state.model].concept
      ? item.photo ? '' : '暂无对应整车图'
      : item.note;
    return `<button class="v2-option ${mark?'v2-marked':''}" data-v2="option" data-group="${group.id}" data-value="${item.id}" ${active}>
      ${visual}<span class="v2-option-copy"><strong>${item.label}</strong>${note?`<small>${note}</small>`:''}</span>${mark?`<span class="v2-option-indicator">${mark}</span>`:''}
    </button>`;
  }
  
  function v2OptionGroups() {
    const groups = v2Model().groups[v2UI.category] || [];
    return groups.map(group=>`<details class="v2-option-group" data-config-section="${state.model}/${group.id}" ${v2ClosedGroups.has(state.model+'/'+group.id)?'':'open'}>
        <summary><h2>${group.label}</h2>${icon('down','sm')}</summary>
        <div class="v2-option-grid">${group.entries.map(item=>v2Option(group,item)).join('')}</div>
        ${group.id==='parts' && state.model==='P5' && v2Draft().selections.parts.includes('bag') ? v2BagSides() : ''}
      </details>`).join('');
  }
  
  function v2BagSides() {
    return `<div class="v2-side-pick" role="group" aria-label="通勤边包位置"><span>通勤边包位置</span>
      ${Object.entries({left:'左侧',right:'右侧',both:'两侧'}).map(([id,label])=>`<button class="pill" data-v2="bag-side" data-value="${id}" aria-pressed="${v2Draft().bagSide===id}">${label}</button>`).join('')}
    </div>`;
  }
  
  function configPage() {
    return `<div class="v2-config" data-category="${v2UI.category}">
      <header class="v2-head">
        ${iconButton('back','返回','data-action="back"')}
        <h1 tabindex="-1">${state.model} 定制</h1>
        <button data-v2="choose" class="v2-switch">换车型 ${icon('down','sm')}</button>
      </header>
      ${v2PhotoStage()}
      ${v2Tabs()}
      <div class="v2-options" tabindex="0" aria-label="选配列表">
        ${v2OptionGroups()}
        <button class="v2-source-link" data-v2="sources">${icon('info','sm')}配置依据 ${icon('next','sm')}</button>
      </div>
      <footer class="v2-footer">
        <div><span>预估总价</span><strong>待确认</strong></div>
        <button class="button primary" data-v2="save">保存定制</button>
      </footer>
    </div>`;
  }
  
  function v2Chooser() {
    const pool = models.filter(model=>v2UI.filter==='all' || v2ModelTypes[model]===v2UI.filter);
    if (!pool.includes(v2UI.pick)) v2UI.pick=pool[0];
    const filters = Object.entries(v2ModelFilters).map(([value,label])=>`<button data-v2="filter" data-value="${value}" aria-pressed="${v2UI.filter===value}">${label}</button>`).join('');
    return `<div class="v2-pick">
      <header class="v2-head">${iconButton('back','返回','data-action="back"')}<h1 tabindex="-1">选择车型</h1></header>
      <div class="v2-filters" role="group" aria-label="车型分类" data-slice="v2-filters">${filters}</div>
      <div class="v2-chooser-list" tabindex="0" aria-label="可定制车型">
        ${pool.map(key=>{
          const model=V2_MODELS[key];
          const intro=modelIntroductions[key];
          return `<button class="v2-pick-card" data-v2="pick" data-value="${key}" aria-pressed="${v2UI.pick===key}" aria-label="选择 ${intro.name}">
            <span class="v2-pick-media">${v2Image(({P1:'p1-chooser-wide',G1:'g1-chooser-wide',P9:'p9-chooser-wide'})[key] || model.fallback,intro.name,
              ['P1','G1','P9'].includes(key)?'panorama':model.modes?.[model.fallback] || '')}</span>
            <span class="v2-pick-details"><strong>${intro.name}</strong><small>${intro.kind}</small></span>
            <span class="v2-pick-specs">${intro.specs.map(([label,value])=>`<span><b>${value}</b><small>${label}</small></span>`).join('')}</span>
            ${v2UI.pick===key?`<span class="v2-pick-mark" aria-hidden="true">${icon('check','sm')}</span>`:''}</button>`;
        }).join('')}
      </div>
      <footer class="v2-footer v2-pick-footer">
        <button class="v2-saved-link" data-go="config-done">${icon('list','sm')}<span>我的定制</span></button>
        <button class="button primary" data-v2="start" aria-label="开始定制 ${v2UI.pick}">开始定制</button>
      </footer>
    </div>`;
  }
  
  function v2Render(change, {resetScroll=false, focus='', animate=true} = {}) {
    const before=state.route==='config' ? v2ActiveImage() : null;
    const list = screen.querySelector('.v2-options, .v2-chooser-list');
    const scrollTop = list?.scrollTop || 0;
    change();
    const after=before && v2ActiveImage();
    v2UI.previous = animate && before && (before.key!==after.key || before.caption!==after.caption) ? before : null;
    render({chrome:false});
    const next = screen.querySelector('.v2-options, .v2-chooser-list');
    if (next) next.scrollTop = resetScroll ? 0 : scrollTop;
    if (focus) screen.querySelector(focus)?.focus({preventScroll:true});
    v2UI.previous=null;
  }
  
  function v2ClearVisual() {
    v2UI.context=null;
    v2UI.index=0;
  }
  
  function v2Choose() {
    v2UI.pick=state.model;
    v2UI.filter='all';
    navigate('config-models');
  }
  
  function v2ActivateModel(key) {
    if (!V2_MODELS[key]) return;
    state.model=key;
    v2UI.category='body';
    v2ClearVisual();
    navigate('config');
  }
  
  function v2Category(category) {
    if (!(category in V2_LABELS) || category===v2UI.category) return;
    v2Render(()=>{
      v2UI.category=category;
      v2CategoryVisual();
    },{resetScroll:true,focus:`[data-v2="category"][data-value="${category}"]`});
  }
  
  function v2ShowContext(photo, caption) {
    v2UI.context=v2Gallery(photo,caption,v2Model().modes?.[photo] || '');
    v2UI.index=v2Images().findIndex(item=>item.key===photo);
  }
  
  function v2CategoryVisual() {
    v2ClearVisual();
    if (v2UI.category==='body') return;
    const item=v2Model().groups[v2UI.category].flatMap(group=>group.entries.filter(entry=>
      entry.photo && !entry.photo.startsWith('part-') && !entry.swatch && (group.mode==='ref' || v2Selected(group,entry))
    ))[0];
    if (item) v2ShowContext(item.photo,item.previewLabel || item.label+' · 部件参考');
    else if (v2UI.category==='wheel' && v2WheelPhotos[state.model]) {
      v2ShowContext(v2WheelPhotos[state.model],'原车轮组 · 参考图');
    }
  }
  
  function v2OptionContext(item,group) {
    if (group.id==='finish' || item.swatch || !item.photo) {
      v2CategoryVisual();
      return;
    }
    v2ShowContext(item.photo,item.previewLabel || item.label+' · 部件参考');
  }
  
  function v2Apply(groupId,itemId) {
    const group=v2GroupById(groupId);
    const item=group?.entries.find(entry=>entry.id===itemId);
    if (!item) return;
    const draft=v2Draft();
    let info='';
    v2Render(()=>{
      if (group.mode==='one') draft.selections[group.id]=item.id;
      if (group.mode==='many') {
        const list = draft.selections[group.id];
        const has = list.includes(item.id);
        draft.selections[group.id] = has ? list.filter(value=>value!==item.id) : [...list,item.id];
        if (state.model==='P5' && group.id==='parts') {
          const parts=draft.selections.parts;
          if (item.id==='bag' && !has && !parts.includes('rear')) {
            parts.push('rear');
            info='已同时加入适配的后货架';
          }
          if (item.id==='rear' && has && parts.includes('bag')) {
            draft.selections.parts=parts.filter(key=>key!=='bag');
            info='已同时移除依赖后货架的通勤边包';
          }
        }
      }
      v2OptionContext(item,group);
    },{focus:`[data-v2="option"][data-group="${group.id}"][data-value="${item.id}"]`});
    if (group.mode==='ref' && !item.photo) openSheet(item.label,`<p class="lead">${item.note}</p>${act('关闭','close-sheet','dark')}`);
    if (info) showToast(info);
  }
  
  function v2Search() {
    const results=Object.entries(v2Model().groups).flatMap(([category,groups])=>groups.flatMap(group=>group.entries.map(item=>`
      <button class="row" data-v2="search-result" data-value="${category}" data-group="${group.id}" data-item="${item.id}">
        ${icon('search','sm')}<span class="row-label"><strong>${item.label}</strong><small>${V2_LABELS[category]} · ${group.label}</small></span>${icon('next','sm')}
      </button>`)));
    openSheet('搜索配置',`<input class="search" type="search" id="v2-query" aria-label="搜索配置" placeholder="例如 车身、轮组、电池" autocomplete="off">
      <div class="link-list v2-search-results">${results.join('')}</div><p class="small" id="v2-noresults" hidden>没有匹配的配置。</p>`);
    dialog.querySelector('#v2-query')?.focus();
  }
  
  function v2Sources() {
    const model=v2Model();
    const contents=model.links.map(([label,url])=>`<a class="v2-source-anchor" href="${url}" target="_blank" rel="noopener noreferrer">${label} ${icon('next','sm')}</a>`);
    openSheet(state.model+' 配置依据',`<p class="lead">${model.note}。</p>
      <p class="small">这份方案用于评审。国内可售组合、库存和价格以品向正式确认结果为准。</p>
      ${contents.join('')}
      ${act('返回定制','close-sheet','dark')}`);
  }
  
  function v2FocusSearch(button) {
    dialog.close();
    const {value,group,item}=button.dataset;
    v2Render(()=>{
      v2UI.category=value;
      v2ClosedGroups.delete(state.model+'/'+group);
      v2CategoryVisual();
    },{resetScroll:true,animate:false});
    const target=screen.querySelector(`[data-v2="option"][data-group="${group}"][data-value="${item}"]`);
    scrollToOption(target);
    target?.focus({preventScroll:true});
  }
  
  function v2PickFilter(value) {
    if (!(value in v2ModelFilters)) return;
    v2Render(()=>{v2UI.filter=value;},{resetScroll:true,focus:`[data-v2="filter"][data-value="${value}"]`,animate:false});
  }
  
  function v2Slide(index, focus = true) {
    if (!Number.isInteger(index) || !v2Images()[index] || index===v2UI.index) return;
    v2Render(()=>{v2UI.index=index;},{focus:focus?`[data-v2="view"][data-value="${index}"]`:''});
  }
  
  screen.addEventListener('toggle',event=>{
    const details=event.target;
    const key=details.dataset.configSection;
    if (key) {
      if (details.open) v2ClosedGroups.delete(key);
      else v2ClosedGroups.add(key);
    }
  },true);
  
  document.addEventListener('click',event=>{
    const button=event.target.closest('button[data-v2]');
    if (!button || saveInProgress) return;
    const {v2,value,group}=button.dataset;
    if (v2==='view') v2Slide(Number(value));
    if (v2==='zoom') {
      const shown=v2ActiveImage();
      openSheet(shown.caption,`<div class="v2-zoom">${v2Image(shown.key,shown.caption,shown.format)}</div>`);
    }
    if (v2==='category') v2Category(value);
    if (v2==='option') v2Apply(group,value);
    if (v2==='choose') v2Choose();
    if (v2==='start') v2ActivateModel(v2UI.pick);
    if (v2==='reopen') { v2Drafts.delete(value); v2ActivateModel(value); }
    if (v2==='pick') v2Render(()=>{v2UI.pick=value;},{focus:`[data-v2="pick"][data-value="${value}"]`,animate:false});
    if (v2==='filter') v2PickFilter(value);
    if (v2==='save') v2Save();
    if (v2==='sources') v2Sources();
    if (v2==='search') v2Search();
    if (v2==='search-result') v2FocusSearch(button);
    if (v2==='bag-side' && ['left','right','both'].includes(value)) {
      v2Render(()=>{v2Draft().bagSide=value;},{focus:`[data-v2="bag-side"][data-value="${value}"]`,animate:false});
    }
  });
  
  dialog.addEventListener('input',event=>{
    if (event.target.id!=='v2-query') return;
    const value=event.target.value.trim().toLowerCase();
    const options=[...dialog.querySelectorAll('[data-v2="search-result"]')];
    for (const item of options) item.hidden=!item.innerText.toLowerCase().includes(value);
    dialog.querySelector('#v2-noresults').hidden=options.some(item=>!item.hidden);
  });
  
  let v2Pointer=null;
  screen.addEventListener('pointerdown',event=>{
    if (event.target.closest('button,.vehicle-model-slot') || !event.target.closest('.v2-preview')) return;
    v2Pointer={x:event.clientX,y:event.clientY};
  });
  screen.addEventListener('pointerup',event=>{
    if (!v2Pointer) return;
    const dx=event.clientX-v2Pointer.x, dy=event.clientY-v2Pointer.y;
    v2Pointer=null;
    const count=v2Images().length;
    if (Math.abs(dx)>44 && Math.abs(dx)>Math.abs(dy)*1.3 && count>1) v2Slide((v2UI.index+(dx<0?1:-1)+count)%count,false);
  });
  screen.addEventListener('pointercancel',()=>{v2Pointer=null;});

  function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 2500);
  }

  function openSheet(title, body) {
    previousFocus = document.activeElement;
    dialog.innerHTML = `<div class="sheet-head"><h2 id="sheet-title">${escapeHtml(title)}</h2>${iconButton('close','关闭','data-action="close-sheet"')}</div>
      <div class="sheet-body">${body}</div>`;
    if (!dialog.open) dialog.showModal();
  }

  function purchaseAction(plan) {
    const productId = 'model-' + plan.model.toLowerCase();
    if (!shop[productId]?.price) {
      return '<a class="button soft wide config-purchase" href="../#service/customer-service">联系门店购买</a>';
    }
    if (!Number.isSafeInteger(plan.id)) return '';
    const target = new URL(signedIn ? '../../shop-detail.html' : '../',location.href);
    target.searchParams.set('configuration',String(plan.id));
    if (signedIn) target.searchParams.set('id',productId);
    else {
      target.searchParams.set('model',plan.model);
      target.hash = 'profile/login/purchase/form';
    }
    return `<a class="button dark wide config-purchase" href="${escapeHtml(target.href)}">${signedIn ? '全款购买' : '登录购买'}</a>`;
  }

  function savedConfigPage() {
    let content;
    if (plansStatus === 'loading') {
      content = '<section class="section"><p class="config-status" role="status">正在读取定制方案…</p></section>';
    } else if (plansStatus === 'error') {
      content = `<section class="section"><p class="config-status" role="status">暂时无法读取定制方案</p>
        ${act('重试','reload-plans','dark')}</section>`;
    } else if (v2Saved.length) {
      content = v2Saved.map(plan => `<section class="section surface">
        <div class="section-header"><h2>${escapeHtml(plan.model)} 定制方案</h2><span class="small">已保存</span></div>
        <dl class="summary">${plan.lines.map(([label,value]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join('')}</dl>
        <button class="button soft wide" data-v2="reopen" data-value="${escapeHtml(plan.model)}">继续定制 ${escapeHtml(plan.model)}</button>
        ${purchaseAction(plan)}
      </section>`).join('');
    } else {
      content = `<section class="section">${empty('settings','还没有保存的定制','选好车型与配置后，可在这里查看方案。',button('选择车型','config-models','dark'))}</section>`;
    }
    return sub('我的定制',content,iconButton('plus','新建定制','data-v2="choose"'));
  }

  function render({ focus = false } = {}) {
    device.dataset.page = state.route;
    if (state.route === 'config-done') screen.innerHTML = savedConfigPage();
    else if (state.route === 'config-models') screen.innerHTML = v2Chooser();
    else if (plansStatus === 'loading') {
      screen.innerHTML = sub(state.model + ' 定制','<section class="section"><p class="config-status" role="status">正在读取已保存配置…</p></section>');
    } else screen.innerHTML = configPage();
    if (focus) screen.querySelector('h1')?.focus({ preventScroll:true });
  }

  function refreshPlans() {
    if (pendingRead) return pendingRead;
    plansStatus = 'loading';
    if (state.route !== 'config-models') render();
    pendingRead = Promise.all([api.list(),window.PXIDAccount.read().catch(()=>null)]).then(([plans,account]) => {
      v2Saved = plans;
      signedIn = Boolean(account);
      plansStatus = 'ready';
    }).catch(() => {
      plansStatus = 'error';
      if (state.route === 'config') showToast('暂时无法读取已有方案');
    }).finally(() => {
      pendingRead = null;
      if (state.route !== 'config-models') render();
    });
    return pendingRead;
  }

  async function v2Save() {
    if (saveInProgress) return;
    const {selections, bagSide} = v2Draft();
    const fields = {model:state.model, selections, bagSide};
    const signature = JSON.stringify(fields);
    if (lastSave?.signature !== signature) lastSave = { signature, key:api.saveKey() };
    const control = screen.querySelector('[data-v2="save"]');
    control.disabled = true;
    control.textContent = '正在保存…';
    saveInProgress = true;
    try {
      const plan = await api.save(lastSave.key, fields);
      v2Saved = [plan, ...v2Saved.filter(item => item.model !== plan.model)];
      plansStatus = 'ready';
      lastSave = null;
      if (state.route === 'config' && state.model === plan.model) {
        navigate('config-done');
        showToast('已保存 ' + plan.model + ' 定制方案');
      }
    } catch (error) {
      showToast(error.name === 'AbortError' ? '保存超时，请重试' : error.message);
    } finally {
      saveInProgress = false;
      if (control.isConnected) {
        control.disabled = false;
        control.textContent = '保存定制';
      }
    }
  }

  function routeFragment(route) {
    return '#' + route + (route === 'config-done' ? '' : '/' + state.model);
  }

  function readRoute({focus = false} = {}) {
    const [page, key] = location.hash.replace(/^#\/?/, '').split('/');
    const next = Object.hasOwn(routeTitles, page) ? page : 'config-models';
    const model = next === 'config-done' ? history.state?.model : key;
    if (knownModel(model) && model !== state.model) {
      state.model = model;
      v2UI.category = 'body';
      v2ClearVisual();
    }
    state.route = next;
    document.title = routeTitles[next] + ' · 品向智行';
    render({focus});
    screen.scrollTop = 0;
    if (next === 'config-models') screen.querySelector('.v2-pick-card[aria-pressed="true"]')?.scrollIntoView({block:'nearest'});
  }

  function navigate(route) {
    const depth = Number(history.state?.configDepth) || 0;
    history.pushState({configDepth:depth + 1, model:state.model}, '', routeFragment(route));
    readRoute({focus:true});
  }

  function back() {
    if (history.state?.configDepth > 0) {
      history.back();
      return;
    }
    if (window.PXIDAppTabs?.returnToShell?.()) return;
    if (from === 'garage') location.replace('../#profile/vehicles');
    else if (state.tab === 'profile') location.replace('../#profile');
    else location.replace('../#' + (from === 'detail' ? 'model/' : 'models/') + entryModel);
  }

  dialog.addEventListener('close', () => {
    if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  document.addEventListener('click', event => {
    const control = event.target.closest('button[data-action],button[data-go]');
    if (!control) return;
    const {action,go} = control.dataset;
    if (action === 'back') back();
    if (action === 'close-sheet') dialog.close();
    if (action === 'reload-plans') refreshPlans();
    if (go === 'config-done') navigate(go);
    if (go === 'config-models') v2Choose();
  });
  addEventListener('popstate', () => { if (dialog.open) dialog.close(); readRoute({focus:true}); });
  addEventListener('pageshow', event => { if (event.persisted && state.route === 'config-done') refreshPlans(); });

  document.querySelector('#v3-styles').textContent = window.PXIDV3Source.css;
  if (!Number.isInteger(history.state?.configDepth)) history.replaceState({configDepth:0, model:entryModel}, '');
  v2UI.pick = entryModel;
  readRoute();
  refreshPlans();
})();
