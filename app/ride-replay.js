(() => {
  'use strict';

  const controls = {
    play: ['播放轨迹', '<path d="M8 5.3v13.4a.8.8 0 0 0 1.24.67l10.09-6.7a.8.8 0 0 0 0-1.34l-10.09-6.7A.8.8 0 0 0 8 5.3Z"/>'],
    pause: ['暂停播放', '<path d="M7 5h3v14H7zm7 0h3v14h-3z"/>'],
    replay: ['重新播放', '<path d="M5 8v-4h2v3.1a7 7 0 1 1-1.73 8.44l1.87-.71A5 5 0 1 0 8.35 8H12v2H5Z"/>'],
  };

  const {build,sample,timeText,splitLength} = window.PXIDRideAnalysis;
  const clamp = value => Math.max(0, Math.min(1, value));

  function dateText(day) {
    return `${Number(day.slice(5, 7))}月${Number(day.slice(8))}日`;
  }

  function plot(canvas, draw) {
    const context = canvas.getContext('2d');
    if (!context) return;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    draw(context, width, height);
  }

  const controlIcon = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

  function chartMarkup(series, duration) {
    const {id,title,metrics,caption,unit,min,max,note=''} = series;
    return `<section class="ride-report__card ride-analysis" data-ride-metric="${id}" aria-labelledby="ride-${id}-title">
      <h2 id="ride-${id}-title">${title}</h2>
      <dl class="ride-report__metrics">${metrics.map(([label,value,measure])=>`<div><dt>${label}</dt><dd>${value} <small>${measure}</small></dd></div>`).join('')}</dl>
      <div class="ride-analysis__caption"><span>${caption} · ${unit}</span><span data-ride-chart-reading>${note}</span></div>
      <div class="ride-analysis__plot">
        <div class="ride-analysis__scale" aria-hidden="true">${[max,(min + max) / 2,min].map(value=>`<span>${value}</span>`).join('')}</div>
        <div class="ride-analysis__trace">
          <canvas data-ride-chart role="img" aria-label="${caption}曲线"></canvas>
          <div class="ride-analysis__cursor-area" aria-hidden="true"><div class="ride-analysis__cursor" hidden><i></i></div></div>
          <input type="range" data-ride-chart-seek min="0" max="1000" value="0" aria-label="按${caption}曲线查看路线位置">
        </div>
        <div class="ride-analysis__times" aria-hidden="true"><span>00:00</span><span>${timeText(duration / 2)}</span><span>${timeText(duration)}</span></div>
      </div>
    </section>`;
  }

  function splitMarkup(splits) {
    const peak = Math.max(...splits.map(split=>split.speed));
    return `<section class="ride-report__card" aria-labelledby="ride-splits-title">
      <div class="ride-report__heading"><h2 id="ride-splits-title">分段骑行</h2><span>每 ${splitLength} km</span></div>
      <table class="ride-splits">
        <thead><tr><th scope="col">里程</th><th scope="col">用时</th><th scope="col">爬升</th><th scope="col">均速</th></tr></thead>
        <tbody>${splits.map(({start,end,seconds,speed,climb})=>`<tr>
          <th scope="row">${start}–${Number(end.toFixed(1))} <small>km</small></th>
          <td>${timeText(seconds)}</td>
          <td>${climb} <small>m</small></td>
          <td><span>${speed.toFixed(1)} <small>km/h</small></span><i aria-hidden="true" style="--split-width:${speed / peak * 100}%"></i></td>
        </tr>`).join('')}</tbody>
      </table>
    </section>`;
  }

  function distributionMarkup(distribution) {
    return `<section class="ride-report__card" aria-labelledby="ride-distribution-title">
      <div class="ride-report__heading"><h2 id="ride-distribution-title">速度分布</h2><span>km/h</span></div>
      <ul class="ride-distribution">${distribution.map(band=>`<li data-band="${band.key}">
        <span>${band.label}</span><span>${timeText(band.seconds)}</span><strong>${band.percent}%</strong>
        <i style="--speed-share:${band.percent}%" aria-hidden="true"></i>
      </li>`).join('')}</ul>
    </section>`;
  }

  function markup(ride, {duration,series:[speed,elevation,energy,power],splits,distribution}) {
    const date = dateText(ride.day);
    const vehiclePhoto = ride.vehicle === 'Light P4' ? 'p4-garage-cutout.webp' : 'p5-garage-cutout.webp';
    return `
    <div class="ride-replay-stage">
      <div class="ride-map-hero">
        <pxid-ride-map data-ride-id="${ride.id}" data-interactive></pxid-ride-map>
        <div class="ride-map-hero__actions">
          <button type="button" data-ride-toggle>
            ${controlIcon(controls.play[1])}<span>${controls.play[0]}</span>
          </button>
        </div>
      </div>
    </div>
    <section class="ride-summary" aria-labelledby="ride-summary-title">
      <header class="ride-track-heading">
        <h2 id="ride-summary-title">${ride.title}</h2>
        <p><time datetime="${ride.day}T${ride.time}:00+08:00">${date} ${ride.time}</time>
          <span>${ride.vehicle}</span><span class="ride-track-heading__source">IoT 演示</span></p>
      </header>
      <div class="ride-summary__lead">
        <dl class="ride-summary__distance">
          <dt>行程里程</dt><dd>${ride.km.toFixed(1)} <small>km</small></dd>
        </dl>
        <div class="ride-speed-key">
          <span>轨迹速度</span><i aria-hidden="true"></i><div><span>慢</span><span>快</span></div>
        </div>
      </div>
      <dl class="ride-replay__metrics">
        <div><dt>骑行用时</dt><dd>${ride.minutes} <small>分钟</small></dd></div>
        <div><dt>平均速度</dt><dd>${ride.average.toFixed(1)} <small>km/h</small></dd></div>
        <div><dt>行程耗电</dt><dd>${ride.wh} <small>Wh</small></dd></div>
      </dl>
      <nav class="ride-detail-sections" aria-label="骑行详情目录">
        <button type="button" data-ride-jump="map">路线</button>
        <button type="button" data-ride-jump="splits">分段</button>
        <button type="button" data-ride-jump="speed">图表</button>
        <button type="button" data-ride-jump="energy">用电</button>
      </nav>
    </section>
    <div class="ride-report">
      <pxid-ride-achievements data-ride-id="${ride.id}"></pxid-ride-achievements>
      ${chartMarkup(speed,duration)}
      ${distributionMarkup(distribution)}
      ${splitMarkup(splits)}
      ${chartMarkup(elevation,duration)}
      ${chartMarkup(energy,duration)}
      ${chartMarkup(power,duration)}
      <section class="ride-report__card ride-source" aria-labelledby="ride-source-title">
        <h2 id="ride-source-title">数据来源</h2>
        <div class="ride-source__device">
          <img src="./media/${vehiclePhoto}" alt="" loading="lazy" decoding="async" width="80" height="50">
          <div><strong>${ride.vehicle}</strong><p>车载 IoT 演示数据</p></div>
        </div>
        <p>轨迹沿真实路网生成，速度、海拔、能耗和用电功率使用演示数据。</p>
      </section>
    </div>`;
  }

  function connect(root, ride) {
    const report = build(ride);
    const {duration,series} = report;
    const {distanceAtTime} = ride.motion;
    root.innerHTML = markup(ride,report);
    const observe = new AbortController();
    const { signal } = observe;
    const map = root.querySelector('pxid-ride-map');
    const toggle = root.querySelector('[data-ride-toggle]');
    const charts = series.map(definition=>{
      const section = root.querySelector(`[data-ride-metric="${definition.id}"]`);
      return {
        ...definition,section,
        canvas:section.querySelector('[data-ride-chart]'),
        input:section.querySelector('[data-ride-chart-seek]'),
        reading:section.querySelector('[data-ride-chart-reading]'),
        cursor:section.querySelector('.ride-analysis__cursor'),
      };
    });
    let fraction = 0;
    let frame = 0;
    let previousFrame = 0;
    let started = false;
    let playing = false;
    let previewing = false;

    function paintChart({section,canvas,values,min,max,average}) {
      const colors = getComputedStyle(section);
      const ink = colors.getPropertyValue('--ride-chart-ink').trim();
      plot(canvas, (ctx, width, height) => {
        const bottom = height - 7;
        const top = 7;
        const inset = 5;
        const yFor = value => bottom - (bottom - top) * (value - min) / (max - min);
        ctx.strokeStyle = colors.getPropertyValue('--pxid-color-line').trim();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const y of [top, (top + bottom) / 2, bottom]) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
        ctx.stroke();
        if (average != null) {
          ctx.setLineDash([3,3]);
          ctx.strokeStyle = colors.getPropertyValue('--pxid-color-muted').trim();
          ctx.beginPath();
          ctx.moveTo(0,yFor(average));
          ctx.lineTo(width,yFor(average));
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const points = values.map((value, j) => [inset + (width - 2 * inset) * j / (values.length - 1), yFor(value)]);
        ctx.beginPath();
        points.forEach(([x, y], j) => j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
        ctx.lineTo(width - inset, bottom);
        ctx.lineTo(inset, bottom);
        ctx.closePath();
        const fill = ctx.createLinearGradient(0,top,0,bottom);
        fill.addColorStop(0,ink + '36');
        fill.addColorStop(1,'transparent');
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.beginPath();
        points.forEach(([x, y], j) => j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
      });
    }

    function paint(progress) {
      fraction = clamp(progress);
      map.progress = previewing ? distanceAtTime(fraction) : null;
      const seconds = Math.round(duration * fraction);
      const time = timeText(seconds);
      const positionLabel = `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
      for (const {input,values,unit,digits,min,max,reading,cursor} of charts) {
        const current = sample(values,fraction);
        const formatted = `${current.toFixed(digits)} ${unit}`;
        input.value = String(Math.round(fraction * 1000));
        input.setAttribute('aria-valuetext', `${positionLabel}，${formatted}`);
        if (!previewing) continue;
        reading.textContent = `${time} · ${formatted}`;
        cursor.hidden = false;
        cursor.style.left = `${fraction * 100}%`;
        cursor.style.setProperty('--ride-cursor-top',`${(max - current) / (max - min) * 100}%`);
      }
    }

    function paintButton() {
      const [label, path] = controls[playing ? 'pause' : fraction === 1 ? 'replay' : 'play'];
      const text = !playing && started && fraction > 0 && fraction < 1 ? '继续播放' : label;
      toggle.innerHTML = `${controlIcon(path)}<span>${text}</span>`;
    }

    function pause() {
      playing = false;
      cancelAnimationFrame(frame);
      paintButton();
    }

    function tick(now) {
      paint(fraction + Math.min(now - previousFrame, 100) / 12000);
      previousFrame = now;
      if (fraction >= 1) pause();
      else if (playing) frame = requestAnimationFrame(tick);
    }

    function play() {
      previewing = true;
      started = true;
      paint(fraction >= 1 ? 0 : fraction);
      map.startPlayback();
      playing = true;
      paintButton();
      previousFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }

    toggle.addEventListener('click', () => playing ? pause() : play(), { signal });
    const sections = {map:'.ride-map-hero',splits:'[aria-labelledby="ride-splits-title"]',speed:'[data-ride-metric="speed"]',energy:'[data-ride-metric="energy"]'};
    for (const button of root.querySelectorAll('[data-ride-jump]')) {
      button.addEventListener('click',()=>{
        const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
        root.querySelector(sections[button.dataset.rideJump]).scrollIntoView({block:'start',behavior});
      },{signal});
    }
    const unbindShare = window.PXIDRideShare.mount(root,ride,report,pause);
    for (const {input} of charts) {
      input.addEventListener('input', () => {
        previewing = true;
        paint(Number(input.value) / 1000);
        pause();
      }, { signal });
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal });
    window.addEventListener('pxid-tab-visibility', () => { if (!window.PXIDAppTabs?.foreground?.()) pause(); }, { signal });
    const paintCharts = () => charts.forEach(paintChart);
    window.addEventListener('pxid-themechange', paintCharts, { signal });
    const resize = new ResizeObserver(paintCharts);
    for (const {canvas} of charts) resize.observe(canvas);
    paint(0);
    return () => { pause(); observe.abort(); resize.disconnect(); unbindShare(); };
  }

  customElements.define('pxid-ride-replay', class extends HTMLElement {
    connectedCallback() {
      const rides = window.PXIDDemoRides;
      const ride = this.dataset.rideId ? window.PXIDRideData.find(this.dataset.rideId) : rides[0];
      if (ride) this.disconnectReplay = connect(this, ride);
    }
    disconnectedCallback() { this.disconnectReplay?.(); }
  });

  function medalArt({shape,goal,unit}) {
    const mark = shape === 'first' ? '<i class="ride-medal__wheel"></i>' : `<b>${goal}</b><small>${unit === 'km' ? 'KM' : unit}</small>`;
    return `<span class="ride-medal" data-shape="${shape}" data-goal="${goal}" aria-hidden="true"><span>${mark}</span></span>`;
  }

  function medalMarkup(medal, forRide) {
    const {unlocked,title,current,goal,unit} = medal;
    let status;
    if (forRide) status = `达成时 ${Number(unlocked.value.toFixed(1))} ${unit}`;
    else if (unlocked) status = `${dateText(unlocked.day)}解锁`;
    else status = `${Math.min(goal - .1,Number(current.toFixed(1)))} / ${goal} ${unit}`;
    return `<li data-earned="${Boolean(unlocked)}">
      ${medalArt(medal)}
      <div class="ride-achievements__label"><strong>${title}</strong><span>${status}</span></div>
      ${unlocked ? '' : `<i class="ride-achievements__progress" style="--medal-progress:${current / goal * 100}%" aria-hidden="true"></i>`}
    </li>`;
  }

  customElements.define('pxid-ride-achievements', class extends HTMLElement {
    connectedCallback() {
      const {rideId} = this.dataset;
      const all = window.PXIDRideData.achievements;
      const medals = rideId ? all.filter(medal=>medal.unlocked?.rideId === rideId) : all;
      this.hidden = medals.length === 0;
      if (this.hidden) return;
      const heading = rideId ? '本次达成' : '骑行成就';
      this.innerHTML = `<section class="ride-report__card ride-achievements" aria-label="${heading}">
        <div class="ride-report__heading"><h2>${heading}</h2>${rideId ? '' : `<span>已解锁 ${medals.filter(medal=>medal.unlocked).length} / ${medals.length}</span>`}</div>
        <ul>${medals.map(medal=>medalMarkup(medal,Boolean(rideId))).join('')}</ul>
      </section>`;
    }
  });
})();
