(() => {
  'use strict';

  const {timeText,trackSlice,speedSections} = window.PXIDRideAnalysis;
  const palette = {ink:'#181b20', muted:'#565e68', red:'#bc1e21', line:'#e8eaed', panel:'#fff', paper:'#f4f5f6'};
  const width = 576;
  const margin = 24;
  const bodyWidth = width - 2 * margin;
  const mapSource = window.PXIDMap.localBasemap;
  const logoUrl = new URL('./media/logo-ink.svg',document.currentScript.src);
  let resources;

  function loadImage(url) {
    const image = new Image();
    return new Promise((resolve,reject)=>{
      image.onload = ()=>resolve(image);
      image.onerror = reject;
      image.src = url;
    });
  }

  function loadResources() {
    if (resources) return resources;
    const glyphs = '品向智行骑行报告路线卡片沿河绿道公园晨骑东岸晚风城市通勤青湾环线累计里程达成用时均速最高速度分布低于及以上分段爬升海拔下降平均模拟用电功率峰值耗电每公里全程演示数据真实路网生成慢快';
    const fonts = ['400 18px "PXID Sans"','600 20px "PXID Sans"','700 40px "DengXian Bold"','600 20px "PXID Sans Ride"'];
    resources = Promise.all([
      window.PXIDMap.load(),loadImage(mapSource.url),loadImage(logoUrl).catch(()=>null),
      ...fonts.map(font=>document.fonts.load(font,glyphs + ' 0123456789').catch(()=>[])),
    ]).then(([leaflet,basemap,logo])=>({leaflet,basemap,logo})).catch(error=>{ resources = null; throw error; });
    return resources;
  }

  function box(ctx,x,y,w,h,fill,radius=14) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,radius);
    ctx.fill();
  }

  function text(ctx,value,x,y,size,{weight=400,color=palette.ink,align='left',maxWidth}={}) {
    ctx.font = `${weight} ${size}px "DengXian Bold", "PXID Sans Ride", "PXID Sans", sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    if (maxWidth === undefined) ctx.fillText(String(value),x,y);
    else ctx.fillText(String(value),x,y,maxWidth);
    return ctx.measureText(String(value)).width;
  }

  function rule(ctx,x,y,length) {
    ctx.fillStyle = palette.line;
    ctx.fillRect(x,y,length,1);
  }

  function drawMap(ctx,y,height,ride,distribution,{leaflet,basemap}) {
    const {EPSG3857} = leaflet.CRS;
    const project = coords=>EPSG3857.latLngToPoint(leaflet.latLng(coords),14);
    const points = ride.track.coordinates.map(project);
    const [southWest,northEast] = mapSource.bounds.map(project);
    const [left,right] = [Math.min(...points.map(p=>p.x)),Math.max(...points.map(p=>p.x))];
    const [top,bottom] = [Math.min(...points.map(p=>p.y)),Math.max(...points.map(p=>p.y))];
    const scale = Math.min((bodyWidth - 68) / (right - left || 1),(height - 72) / (bottom - top || 1));
    const center = (a,b,low,high,span)=>high - low < span ? (low + high) / 2 : Math.max(low + span / 2,Math.min(high - span / 2,(a + b) / 2));
    const offsetX = margin + bodyWidth / 2 - center(left,right,southWest.x,northEast.x,bodyWidth / scale) * scale;
    const offsetY = y + height / 2 - center(top,bottom,northEast.y,southWest.y,height / scale) * scale;
    const xy = point=>[offsetX + point.x * scale,offsetY + point.y * scale];

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(margin,y,bodyWidth,height,16);
    ctx.clip();
    ctx.fillStyle = '#e9ebe5';
    ctx.fillRect(margin,y,bodyWidth,height);
    ctx.filter = 'saturate(.48) contrast(.91) brightness(1.06)';
    ctx.drawImage(basemap,...xy({x:southWest.x,y:northEast.y}),(northEast.x - southWest.x) * scale,(southWest.y - northEast.y) * scale);
    ctx.filter = 'none';
    ctx.lineJoin = ctx.lineCap = 'round';
    function trace(track,color,lineWidth) {
      ctx.beginPath();
      track.forEach((point,index)=>index ? ctx.lineTo(...xy(point)) : ctx.moveTo(...xy(point)));
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
    trace(points,'#fff',9);
    for (const {band,start,end} of speedSections(ride.motion)) {
      trace(trackSlice(ride.track,start,end).map(project),band.color,5.5);
    }
    for (const [point,fill,stroke] of [[points.at(-1),palette.ink,'#fff'],[points[0],'#fff',palette.red]]) {
      ctx.beginPath();
      ctx.arc(...xy(point),5.2,0,Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    box(ctx,margin+9,y+height-29,128,20,'#fffffff2',4);
    text(ctx,'© OpenStreetMap',margin+14,y+height-26,12,{color:'#414653'});
    const legend = margin + bodyWidth - 103;
    box(ctx,legend,y+height-29,94,20,'#fffffff2',4);
    text(ctx,'慢',legend+7,y+height-26,11,{color:palette.muted});
    distribution.forEach((band,index)=>box(ctx,legend+23+index*17,y+height-21,15,4,band.color,2));
    text(ctx,'快',legend+77,y+height-26,11,{color:palette.muted});
    ctx.restore();
  }

  function drawSummary(ctx,y,height,ride,report,full) {
    const left = margin + 18;
    box(ctx,margin,y,bodyWidth,height,palette.panel);
    text(ctx,ride.title,left,y+17,28,{weight:700,maxWidth:bodyWidth - 36});
    text(ctx,`${ride.day} ${ride.time}  ·  ${ride.vehicle}  ·  IoT 演示`,left,y+51,15,{color:palette.muted,maxWidth:bodyWidth - 36});
    const distanceWidth = text(ctx,ride.km.toFixed(1),left,y+80,62,{weight:700});
    text(ctx,'km',left+distanceWidth+8,y+109,19,{weight:600,color:palette.red});
    const achievement = window.PXIDRideData.achievements.find(medal=>medal.unlocked?.rideId === ride.id);
    if (achievement) text(ctx,achievement.title,margin+bodyWidth-18,y+111,15,{weight:600,color:palette.red,align:'right'});
    rule(ctx,left,y+150,bodyWidth-36);
    const metrics = [['骑行用时',timeText(report.duration),''],['平均速度',ride.average.toFixed(1),'km/h'],['行程耗电',ride.wh,'Wh']];
    if (full) metrics.push(['最高速度',report.peak.toFixed(1),'km/h'],['累计爬升',report.climb,'m'],['每公里耗电',report.rate.toFixed(1),'Wh/km']);
    const columnWidth = (bodyWidth - 36) / 3;
    metrics.forEach(([label,value,unit],index)=>{
      const x = left + index % 3 * columnWidth;
      const top = y + 165 + Math.floor(index / 3) * 55;
      const size = text(ctx,value,x,top,27,{weight:700});
      text(ctx,unit,x+size+5,top+8,13,{color:palette.muted});
      text(ctx,label,x,top+30,14,{color:palette.muted});
    });
  }

  function drawDistribution(ctx,y,height,distribution) {
    const left = margin + 18;
    const right = margin + bodyWidth - 18;
    box(ctx,margin,y,bodyWidth,height,palette.panel);
    text(ctx,'速度分布',left,y+14,21,{weight:600});
    text(ctx,'km/h',right,y+19,13,{align:'right',color:palette.muted});
    distribution.forEach((band,index)=>{
      const row = y + 47 + index * 24;
      text(ctx,band.label,left,row,14,{color:palette.muted});
      box(ctx,left+90,row+5,254,5,palette.line,2);
      if (band.percent) box(ctx,left+90,row+5,254*band.percent/100,5,band.color,2);
      text(ctx,timeText(band.seconds),right-54,row,14,{align:'right',color:palette.muted});
      text(ctx,`${band.percent}%`,right,row,14,{align:'right',weight:600});
    });
  }

  function drawSplits(ctx,y,height,splits) {
    const left = margin + 18;
    const right = margin + bodyWidth - 18;
    const cols = [left,left+158,left+279,right];
    box(ctx,margin,y,bodyWidth,height,palette.panel);
    text(ctx,'分段骑行',left,y+14,21,{weight:600});
    text(ctx,`每 ${window.PXIDRideAnalysis.splitLength} km`,right,y+19,13,{align:'right',color:palette.muted});
    ['里程','用时','爬升','均速'].forEach((label,index)=>text(ctx,label,cols[index],y+46,13,{color:palette.muted,align:index===3?'right':'left'}));
    splits.forEach(({start,end,seconds,climb,speed},index)=>{
      const row = y + 66 + index * 29;
      rule(ctx,left,row,bodyWidth-36);
      const values = [`${start}–${Number(end.toFixed(1))} km`,timeText(seconds),`${climb} m`,`${speed.toFixed(1)} km/h`];
      values.forEach((value,i)=>text(ctx,value,cols[i],row+6,15,{weight:i===3?600:400,align:i===3?'right':'left'}));
    });
  }

  const chartHeight = 175;
  function drawCharts(ctx,y,series,duration) {
    const cardWidth = (bodyWidth - 12) / 2;
    series.forEach(({title,caption,unit,values,min,max,metrics,color},index)=>{
      const x = margin + index % 2 * (cardWidth + 12);
      const top = y + Math.floor(index / 2) * (chartHeight + 12);
      box(ctx,x,top,cardWidth,chartHeight,palette.panel);
      text(ctx,title,x+14,top+12,18,{weight:600});
      text(ctx,`${caption} · ${unit}`,x+cardWidth-14,top+15,11,{align:'right',color:palette.muted});
      metrics.forEach(([label,value,measure],i)=>{
        const left = x + 14 + i * (cardWidth - 28) / 2;
        const advance = text(ctx,value,left,top+40,21,{weight:700});
        text(ctx,measure,left+advance+4,top+47,10,{color:palette.muted});
        text(ctx,label,left,top+64,11,{color:palette.muted});
      });
      const left = x + 14;
      const graphTop = top + 91;
      const graphWidth = cardWidth - 28;
      const graphHeight = 58;
      for (let i=0;i<3;i++) rule(ctx,left,graphTop+i*graphHeight/2,graphWidth);
      const trace = ()=>values.forEach((value,i)=>{
        const point = [left + graphWidth*i/(values.length-1),graphTop + (max-value)/(max-min)*graphHeight];
        if (i) ctx.lineTo(...point);
        else ctx.moveTo(...point);
      });
      ctx.beginPath();
      trace();
      ctx.lineTo(left+graphWidth,graphTop+graphHeight);
      ctx.lineTo(left,graphTop+graphHeight);
      ctx.closePath();
      const fill = ctx.createLinearGradient(0,graphTop,0,graphTop+graphHeight);
      fill.addColorStop(0,color+'44');
      fill.addColorStop(1,color+'00');
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.beginPath();
      trace();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      text(ctx,'00:00',left,top+156,10,{color:palette.muted});
      text(ctx,timeText(duration),left+graphWidth,top+156,10,{color:palette.muted,align:'right'});
    });
  }

  async function render(ride,report,mode) {
    const assets = await loadResources();
    const full = mode === 'report';
    const mapHeight = full ? 285 : 350;
    const summaryHeight = full ? 273 : 217;
    const splitHeight = 76 + 29 * report.splits.length;
    const blocks = [
      [34,(ctx,y)=>{
        if (assets.logo) ctx.drawImage(assets.logo,margin,y+5,84,20);
        text(ctx,'品向智行',margin+(assets.logo ? 96 : 0),y+3,19,{weight:700});
        text(ctx,full?'骑行报告':'路线卡片',width-margin,y+6,16,{align:'right',color:palette.muted});
      }],
      [mapHeight,(ctx,y)=>drawMap(ctx,y,mapHeight,ride,report.distribution,assets)],
      [summaryHeight,(ctx,y)=>drawSummary(ctx,y,summaryHeight,ride,report,full)],
    ];
    if (full) blocks.push(
      [130,(ctx,y)=>drawDistribution(ctx,y,130,report.distribution)],
      [splitHeight,(ctx,y)=>drawSplits(ctx,y,splitHeight,report.splits)],
      [chartHeight*2+12,(ctx,y)=>drawCharts(ctx,y,report.series,report.duration)],
    );
    blocks.push([27,(ctx,y)=>text(ctx,'轨迹沿真实路网生成，骑行数据为 IoT 演示。',margin,y+2,14,{color:palette.muted})]);

    const gap = 12;
    const height = 22 + blocks.reduce((total,[size])=>total+size+gap,0);
    const canvas = document.createElement('canvas');
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Image rendering unavailable');
    ctx.scale(scale,scale);
    ctx.fillStyle = palette.paper;
    ctx.fillRect(0,0,width,height);
    let y = 22;
    for (const [size,draw] of blocks) {
      draw(ctx,y);
      y += size + gap;
    }
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob ? resolve(blob) : reject(Error('PNG encoding failed')),'image/png'));
  }

  function shareAddress(ride,mode) {
    const url = new URL(location.pathname,location.origin);
    url.searchParams.set('share',mode);
    url.hash = `profile/ride/${ride.id}`;
    return url.href;
  }

  async function copyAddress(address,input) {
    try { await navigator.clipboard.writeText(address); return true; }
    catch {
      input.hidden = false;
      input.value = address;
      input.focus();
      input.select();
      if (!document.execCommand('copy')) return false;
      input.hidden = true;
      return true;
    }
  }

  function mount(root,ride,report,onOpen) {
    const heading = root.closest('.detail-body')?.previousElementSibling;
    if (!heading?.matches('.page-heading')) return ()=>{};
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'ride-share-trigger';
    trigger.setAttribute('aria-label','分享');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4m-4 4 4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';
    heading.classList.add('ride-page-heading');
    heading.append(trigger);
    const dialog = document.createElement('dialog');
    dialog.className = 'ride-share';
    dialog.setAttribute('aria-labelledby','ride-share-title');
    dialog.innerHTML = `
      <header><h2 id="ride-share-title">分享骑行</h2><form method="dialog"><button type="submit" aria-label="关闭分享">×</button></form></header>
      <div class="ride-share__formats" role="group" aria-label="分享图片样式">
        <button type="button" data-format="report" aria-pressed="true">数据长图</button>
        <button type="button" data-format="route" aria-pressed="false">路线卡片</button>
      </div>
      <div class="ride-share__preview" tabindex="0" aria-label="图片预览"><img alt="" hidden></div>
      <p class="ride-share__status" role="status" hidden></p>
      <input class="ride-share__address" aria-label="分享链接" type="url" readonly hidden>
      <footer>
        <button type="button" data-copy-address>复制分享链接</button>
        <button type="button" data-copy-image hidden>复制图片</button>
        <a data-save-image hidden>保存图片</a>
        <button type="button" data-share-file hidden>分享图片</button>
      </footer>`;
    root.append(dialog);
    const shareButtons = [...dialog.querySelectorAll('[data-format]')];
    const image = dialog.querySelector('img');
    const status = dialog.querySelector('[role="status"]');
    const addressField = dialog.querySelector('input');
    const download = dialog.querySelector('[data-save-image]');
    const share = dialog.querySelector('[data-share-file]');
    const copy = dialog.querySelector('[data-copy-address]');
    const copyImage = dialog.querySelector('[data-copy-image]');
    const webView = /;\s*wv\b/i.test(navigator.userAgent);
    const supportsImageClipboard = typeof navigator.clipboard?.write === 'function' &&
      typeof ClipboardItem === 'function' && ClipboardItem.supports?.('image/png');
    const files = new Map();
    let mode = 'report';
    let activeFile;

    function message(value) {
      status.textContent = value;
      status.hidden = !value;
    }

    function prepare(type) {
      if (!files.has(type)) files.set(type,render(ride,report,type).then(blob=>{
        const name = `品向智行-${ride.title}-${type==='report'?'报告':'路线'}.png`;
        const file = new File([blob],name,{type:'image/png'});
        return {file,url:URL.createObjectURL(file)};
      }).catch(error=>{ files.delete(type); throw error; }));
      return files.get(type);
    }

    async function show(type) {
      mode = type;
      for (const button of shareButtons) button.setAttribute('aria-pressed',String(button.dataset.format === type));
      activeFile = null;
      image.hidden = download.hidden = share.hidden = copyImage.hidden = addressField.hidden = true;
      message('正在生成图片…');
      try {
        const current = await prepare(type);
        if (!dialog.open || mode !== type) return;
        activeFile = current.file;
        image.src = current.url;
        image.alt = type === 'report' ? '骑行数据长图' : '骑行路线卡片';
        image.hidden = false;
        dialog.querySelector('.ride-share__preview').scrollTop = 0;
        share.hidden = !(navigator.share && navigator.canShare?.({files:[activeFile]}));
        download.hidden = webView;
        copyImage.hidden = !webView || !share.hidden || !supportsImageClipboard;
        download.href = current.url;
        download.download = activeFile.name;
        message(webView && share.hidden ? '分享链接可在浏览器打开并保存图片。' : '');
      } catch {
        if (dialog.open && mode === type) message('图片暂未生成，可以重新选择样式或复制链接。');
      }
    }

    function open(type) {
      onOpen();
      if (!dialog.open) dialog.showModal();
      show(type);
    }
    trigger.addEventListener('click',()=>open(mode));
    for (const button of shareButtons) button.addEventListener('click',()=>show(button.dataset.format));
    copy.addEventListener('click',async()=>{
      const copied = await copyAddress(shareAddress(ride,mode),addressField).catch(()=>false);
      message(copied ? '已复制分享链接' : '请长按复制分享链接');
    });
    copyImage.addEventListener('click',async()=>{
      if (!activeFile) return;
      try {
        await navigator.clipboard.write([new ClipboardItem({'image/png':activeFile})]);
        message('已复制图片，可粘贴到支持图片的应用。');
      } catch {
        message('当前无法复制图片，可复制链接后在浏览器保存。');
      }
    });
    share.addEventListener('click',async()=>{
      if (!activeFile) return;
      try { await navigator.share({title:ride.title,files:[activeFile]}); }
      catch (error) { if (error.name !== 'AbortError') message('当前无法分享图片，可以复制分享链接。'); }
    });
    dialog.addEventListener('click',event=>{ if (event.target === dialog) dialog.close(); });
    const url = new URL(location.href);
    const requested = url.searchParams.get('share');
    if (requested === 'report' || requested === 'route') {
      url.searchParams.delete('share');
      history.replaceState(history.state,'',url);
      open(requested);
    }
    return ()=>{
      trigger.remove();
      heading.classList.remove('ride-page-heading');
      if (dialog.open) dialog.close();
      for (const pending of files.values()) pending.then(({url})=>URL.revokeObjectURL(url)).catch(()=>{});
      dialog.remove();
    };
  }

  window.PXIDRideShare = {mount};
})();
