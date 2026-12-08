(() => {
  'use strict';

  const controls = {
    play: ['播放轨迹', '<path d="M8 5.3v13.4a.8.8 0 0 0 1.24.67l10.09-6.7a.8.8 0 0 0 0-1.34l-10.09-6.7A.8.8 0 0 0 8 5.3Z"/>'],
    pause: ['暂停播放', '<path d="M7 5h3v14H7zm7 0h3v14h-3z"/>'],
    replay: ['重新播放', '<path d="M5 8v-4h2v3.1a7 7 0 1 1-1.73 8.44l1.87-.71A5 5 0 1 0 8.35 8H12v2H5Z"/>'],
  };

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (start, end, amount) => start + (end - start) * amount;
  function sample(values, progress) {
    const position = progress * (values.length - 1);
    const i = Math.min(Math.floor(position), values.length - 2);
    return mix(values[i], values[i + 1], position - i);
  }

  function timeText(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds / 60) % 60;
    const clock = [minutes, seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
    return hours ? `${hours}:${clock}` : clock;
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
  function markup(ride, duration) {
    const date = `${Number(ride.day.slice(5, 7))}月${Number(ride.day.slice(8))}日`;
    return `
    <div class="ride-replay-stage">
      <div class="ride-map-hero">
        <pxid-ride-map data-ride-id="${ride.id}" data-interactive></pxid-ride-map>
        <div class="ride-map-hero__actions">
          <button type="button" data-ride-toggle aria-controls="ride-transport">
            ${controlIcon(controls.play[1])}<span>${controls.play[0]}</span>
          </button>
        </div>
      </div>
      <div id="ride-transport" class="ride-transport" role="group" aria-label="回放控制" hidden>
        <div class="ride-transport__timeline">
          <input type="range" data-ride-seek min="0" max="1000" value="0" aria-label="骑行回放进度">
          <div class="ride-transport__times" aria-hidden="true"><span data-ride-time>00:00</span><span>${timeText(duration)}</span></div>
        </div>
        <button type="button" data-ride-speed aria-label="播放速度 1 倍，点击切换">1×</button>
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
    </section>
    <section class="ride-analysis" aria-labelledby="ride-analysis-title">
      <div class="ride-analysis__heading">
        <h2 id="ride-analysis-title">骑行分析</h2>
        <div class="ride-analysis__switch" role="group" aria-label="选择曲线">
          <button type="button" data-ride-series="speed" aria-pressed="true">速度</button>
          <button type="button" data-ride-series="elevation" aria-pressed="false">海拔</button>
        </div>
      </div>
      <div class="ride-analysis__reading">
        <p class="ride-analysis__current"><span data-ride-axis></span><strong data-ride-value></strong><span data-ride-unit></span></p>
        <span data-ride-chart-time>拖动查看路线位置</span>
      </div>
      <div class="ride-analysis__plot">
        <div data-ride-grid class="ride-analysis__scale" aria-hidden="true"></div>
        <div class="ride-analysis__trace">
          <canvas data-ride-chart role="img" aria-label="示例骑行速度曲线"></canvas>
          <input type="range" data-ride-chart-seek min="0" max="1000" value="0" aria-label="查看轨迹时间点">
        </div>
        <div class="ride-analysis__times" aria-hidden="true"><span>00:00</span><span>${timeText(duration / 2)}</span><span>${timeText(duration)}</span></div>
      </div>
    </section>`;
  }

  function connect(root, ride) {
    const { elevations, motion:{speeds,distanceAtTime} } = ride;
    const duration = ride.minutes * 60;
    const peak = Math.max(...speeds);
    const climb = elevations.reduce((total, value, i) => total + Math.max(0, value - (elevations[i - 1] ?? value)), 0);
    const elevationMin = Math.floor(Math.min(...elevations) / 5) * 5;
    const elevationMax = Math.max(elevationMin + 10, Math.ceil(Math.max(...elevations) / 5) * 5);
    const elevationByTime = Array.from({length:121}, (_, i) => sample(elevations, distanceAtTime(i / 120)));
    const series = {
      speed: { label: '当前速度', summary: '最高速度', summaryValue: peak, unit: 'km/h', values: speeds, digits: 1, min: 0, max: Math.ceil(peak / 10) * 10 },
      elevation: { label: '当前海拔', summary: '累计爬升', summaryValue: climb, unit: 'm', values: elevationByTime, digits: 0, min: elevationMin, max: elevationMax },
    };
    root.innerHTML = markup(ride, duration);
    const observe = new AbortController();
    const { signal } = observe;
    const select = selector => root.querySelector(selector);
    const map = select('pxid-ride-map');
    const toggle = select('[data-ride-toggle]');
    const transport = select('#ride-transport');
    const speedButton = select('[data-ride-speed]');
    const seek = select('[data-ride-seek]');
    const elapsed = select('[data-ride-time]');
    const chart = select('[data-ride-chart]');
    const chartSeek = select('[data-ride-chart-seek]');
    const chartTime = select('[data-ride-chart-time]');
    const chartGrid = select('[data-ride-grid]');
    const axis = select('[data-ride-axis]');
    const reading = select('[data-ride-value]');
    const unit = select('[data-ride-unit]');
    const chartOptions = [...root.querySelectorAll('[data-ride-series]')];
    let mode = 'speed';
    let fraction = 0;
    let rate = 1;
    let frame = 0;
    let previousFrame = 0;
    let playing = false;
    let previewing = false;

    function paintChart() {
      const { values, min, max, digits, label, summary, summaryValue } = series[mode];
      const current = sample(values, fraction);
      axis.textContent = previewing ? label : summary;
      reading.textContent = (previewing ? current : summaryValue).toFixed(digits);
      const colors = getComputedStyle(root);
      const red = colors.getPropertyValue('--ride-graph').trim();
      plot(chart, (ctx, width, height) => {
        const bottom = height - 7;
        const top = 7;
        const inset = 5;
        const yFor = value => bottom - (bottom - top) * (value - min) / (max - min);
        ctx.strokeStyle = colors.getPropertyValue('--pxid-color-line').trim();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const y of [top, (top + bottom) / 2, bottom]) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
        ctx.stroke();
        if (mode === 'speed') {
          ctx.setLineDash([3,3]);
          ctx.strokeStyle = colors.getPropertyValue('--pxid-color-muted').trim();
          ctx.beginPath();
          ctx.moveTo(0,yFor(ride.average));
          ctx.lineTo(width,yFor(ride.average));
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
        fill.addColorStop(0,red + '36');
        fill.addColorStop(1,'transparent');
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.beginPath();
        points.forEach(([x, y], j) => j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
        ctx.strokeStyle = red;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        if (!previewing) return;
        const x = mix(inset, width - inset, fraction);
        ctx.beginPath();
        ctx.moveTo(x, top);
        ctx.lineTo(x, bottom);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.beginPath();
        ctx.fillStyle = red;
        ctx.arc(x, yFor(current), 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function updateSeries() {
      const { min, max, unit: selectedUnit } = series[mode];
      unit.textContent = selectedUnit;
      chartGrid.innerHTML = [max, (min + max) / 2, min].map(value => `<span>${value}</span>`).join('');
      paintChart();
    }

    function paint(progress) {
      fraction = clamp(progress);
      const seconds = Math.round(duration * fraction);
      const time = timeText(seconds);
      const positionLabel = `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
      for (const slider of [seek, chartSeek]) {
        slider.value = String(Math.round(fraction * 1000));
        slider.setAttribute('aria-valuetext', positionLabel);
      }
      elapsed.textContent = time;
      chartTime.textContent = previewing ? time : '拖动查看路线位置';
      root.style.setProperty('--ride-progress', `${fraction * 100}%`);
      map.progress = previewing ? distanceAtTime(fraction) : null;
      paintChart();
    }

    function paintButton() {
      const [label, path] = controls[playing ? 'pause' : fraction === 1 ? 'replay' : 'play'];
      const text = !playing && fraction > 0 && fraction < 1 && !transport.hidden ? '继续播放' : label;
      toggle.innerHTML = `${controlIcon(path)}<span>${text}</span>`;
    }

    function pause() {
      playing = false;
      cancelAnimationFrame(frame);
      paintButton();
    }

    function tick(now) {
      paint(fraction + Math.min(now - previousFrame, 100) * rate / 12000);
      previousFrame = now;
      if (fraction >= 1) pause();
      else if (playing) frame = requestAnimationFrame(tick);
    }

    function play() {
      previewing = true;
      transport.hidden = false;
      paint(fraction >= 1 ? 0 : fraction);
      map.startPlayback();
      playing = true;
      paintButton();
      previousFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }

    toggle.addEventListener('click', () => playing ? pause() : play(), { signal });
    speedButton.addEventListener('click', () => {
      rate = rate === 1 ? 2 : 1;
      speedButton.textContent = `${rate}×`;
      speedButton.setAttribute('aria-label', `播放速度 ${rate} 倍，点击切换`);
    }, { signal });
    for (const slider of [seek, chartSeek]) {
      slider.addEventListener('input', () => {
        previewing = true;
        paint(Number(slider.value) / 1000);
        pause();
      }, { signal });
    }
    for (const button of chartOptions) {
      button.addEventListener('click', () => {
        mode = button.dataset.rideSeries;
        for (const option of chartOptions) option.setAttribute('aria-pressed', String(option === button));
        chart.setAttribute('aria-label', `示例骑行${button.textContent}曲线`);
        updateSeries();
      }, { signal });
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal });
    window.addEventListener('pxid-tab-visibility', () => { if (!window.PXIDAppTabs?.foreground?.()) pause(); }, { signal });
    window.addEventListener('pxid-themechange', paintChart, { signal });
    const resize = new ResizeObserver(paintChart);
    resize.observe(chart);
    updateSeries();
    paint(0);
    return () => { pause(); observe.abort(); resize.disconnect(); };
  }

  customElements.define('pxid-ride-replay', class extends HTMLElement {
    connectedCallback() {
      const rides = window.PXIDDemoRides;
      const ride = this.dataset.rideId ? window.PXIDRideData.find(this.dataset.rideId) : rides[0];
      if (ride) this.disconnectReplay = connect(this, ride);
    }
    disconnectedCallback() { this.disconnectReplay?.(); }
  });
})();
