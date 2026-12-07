(() => {
  'use strict';

  const controls = {
    play: ['播放回放', '<path d="M8 5.3v13.4a.8.8 0 0 0 1.24.67l10.09-6.7a.8.8 0 0 0 0-1.34l-10.09-6.7A.8.8 0 0 0 8 5.3Z"/>'],
    pause: ['暂停回放', '<path d="M7 5h3v14H7zm7 0h3v14h-3z"/>'],
    replay: ['重新播放', '<path d="M5 8v-4h2v3.1a7 7 0 1 1-1.73 8.44l1.87-.71A5 5 0 1 0 8.35 8H12v2H5Z"/>'],
  };

  const clamp = value => Math.max(0, Math.min(1, value));
  const mix = (start, end, amount) => start + (end - start) * amount;
  function timeText(minutes, progress = 1) {
    const seconds = Math.round(progress * minutes * 60);
    return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':');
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

  function drawRoute(canvas, route, completion) {
    plot(canvas, (ctx, width, height) => {
      // The route coordinates were placed on a 390 × 680 portrait frame.
      const source = route.map(([x, y]) => [x * 390, y * 680]);
      const xs = source.map(([x]) => x);
      const ys = source.map(([, y]) => y);
      const left = Math.min(...xs);
      const top = Math.min(...ys);
      const spanX = Math.max(...xs) - left;
      const spanY = Math.max(...ys) - top;
      const scale = Math.min((width - 16) / spanX, (height - 16) / spanY);
      const points = source.map(([x, y]) => [
        width / 2 + (x - left - spanX / 2) * scale,
        height / 2 + (y - top - spanY / 2) * scale,
      ]);
      const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
      const total = lengths.reduce((sum, length) => sum + length, 0);
      ctx.beginPath();
      points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ffffff6b';
      ctx.stroke();
      ctx.strokeStyle = '#f6f7f9';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([total * completion, total]);
      if (completion > 0) ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#a8adb3';
      for (const [x, y] of [points[0], points.at(-1)]) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      let remaining = total * completion;
      const index = lengths.findIndex(length => {
        if (remaining <= length) return true;
        remaining -= length;
        return false;
      });
      const [x, y] = index < 0 ? points.at(-1) : points[index].map((value, i) => mix(value, points[index + 1][i], remaining / lengths[index]));
      ctx.beginPath();
      ctx.fillStyle = '#1b1d21';
      ctx.strokeStyle = '#f6f7f9';
      ctx.lineWidth = 1.8;
      ctx.arc(x, y, 3.6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    });
  }

  const controlIcon = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
  function markup(ride, climb, average, peak) {
    const cover = `./media/${ride.cover}`;
    const date = `${Number(ride.day.slice(5, 7))} 月 ${Number(ride.day.slice(8))} 日`;
    return `
    <div class="ride-replay-stage">
    <figure class="ride-film" aria-labelledby="ride-film-title">
      <img src="${cover}" alt="">
      <video src="./media/${ride.video}" poster="${cover}" preload="metadata" playsinline muted disablepictureinpicture disableremoteplayback aria-hidden="true"></video>
      <figcaption class="ride-film__heading">
        <time datetime="${ride.day}T${ride.time}">${date} · ${ride.time}</time>
        <h2 id="ride-film-title">${ride.title}</h2>
        <p>${ride.vehicle} · 示例行程</p>
      </figcaption>
    </figure>
    <div class="ride-player-panel">
      <div class="ride-overview">
        <canvas data-ride-route aria-hidden="true"></canvas>
        <dl class="ride-film__readout" aria-label="行程概况">
          <div class="ride-film__primary"><dt>行程里程</dt><dd class="ride-film__distance">${ride.km} <small>km</small></dd></div>
          <div><dt>用时</dt><dd>${ride.minutes} <small>分钟</small></dd></div>
          <div><dt>爬升</dt><dd>${climb} <small>m</small></dd></div>
        </dl>
      </div>
      <div class="ride-transport" role="group" aria-label="回放控制">
        <button type="button" data-ride-toggle aria-label="${controls.play[0]}">${controlIcon(controls.play[1])}</button>
        <div class="ride-transport__timeline">
          <input type="range" data-ride-seek min="0" max="1000" value="0" aria-label="骑行回放进度" aria-valuetext="0 分 0 秒">
          <div class="ride-transport__times" aria-hidden="true"><span data-ride-time>00:00</span><span>${timeText(ride.minutes)}</span></div>
        </div>
        <button type="button" data-ride-speed aria-label="播放速度 1 倍，点击切换">1×</button>
      </div>
    </div>
    </div>
    <section class="ride-analysis" aria-labelledby="ride-analysis-title">
      <div class="ride-analysis__heading">
        <h2 id="ride-analysis-title">骑行分析</h2>
        <div class="ride-analysis__switch" role="group" aria-label="选择曲线">
          <button type="button" data-ride-series="speed" aria-pressed="true">速度</button>
          <button type="button" data-ride-series="elevation" aria-pressed="false">海拔</button>
        </div>
      </div>
      <p class="ride-analysis__current"><span data-ride-axis>当前速度</span><strong data-ride-value>0.0</strong><span data-ride-unit>km/h</span></p>
      <canvas data-ride-chart role="img" aria-label="示例骑行速度曲线"></canvas>
      <dl class="ride-analysis__totals">
        <div><dt>平均速度</dt><dd>${average.toFixed(1)} <small>km/h</small></dd></div>
        <div><dt>最高速度</dt><dd>${peak.toFixed(1)} <small>km/h</small></dd></div>
        <div><dt>行程耗电</dt><dd>${ride.wh} <small>Wh</small></dd></div>
      </dl>
    </section>`;
  }

  function connect(root, ride) {
    const { speedShape, elevations, route } = ride;
    const travel = [0];
    for (let i = 1; i < speedShape.length; i++) {
      travel.push(travel.at(-1) + (speedShape[i - 1] + speedShape[i]) / 2);
    }
    const average = ride.km * 60 / ride.minutes;
    const speedScale = average * (speedShape.length - 1) / travel.at(-1);
    const speeds = speedShape.map(value => value * speedScale);
    const climb = elevations.reduce((total, value, i) => total + Math.max(0, value - (elevations[i - 1] ?? value)), 0);
    const series = {
      speed: { label: '当前速度', unit: 'km/h', values: speeds, min: 0, max: 40 },
      elevation: { label: '当前海拔', unit: 'm', values: elevations, min: 10, max: 60 },
    };
    root.innerHTML = markup(ride, climb, average, Math.max(...speeds));
    const observe = new AbortController();
    const { signal } = observe;
    const select = selector => root.querySelector(selector);
    const film = select('video');
    const toggle = select('[data-ride-toggle]');
    const speedButton = select('[data-ride-speed]');
    const seek = select('[data-ride-seek]');
    const elapsed = select('[data-ride-time]');
    const chart = select('[data-ride-chart]');
    const track = select('[data-ride-route]');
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
    let posterMode = false;
    const ready = () => !posterMode && Number.isFinite(film.duration) && film.duration > 0;

    function distanceProgress(progress) {
      const position = progress * (speedShape.length - 1);
      const i = Math.min(Math.floor(position), speedShape.length - 2);
      const part = position - i;
      const distance = travel[i] + part * (speedShape[i] + (speedShape[i + 1] - speedShape[i]) * part / 2);
      return distance / travel.at(-1);
    }

    function paintChart() {
      const { values, min, max } = series[mode];
      const position = (mode === 'speed' ? fraction : distanceProgress(fraction)) * (values.length - 1);
      const i = Math.min(Math.floor(position), values.length - 2);
      const current = mix(values[i], values[i + 1], position - i);
      reading.textContent = current.toFixed(mode === 'speed' ? 1 : 0);
      const colors = getComputedStyle(root);
      plot(chart, (ctx, width, height) => {
        const bottom = height - 6;
        const top = 7;
        const yFor = value => bottom - (bottom - top) * (value - min) / (max - min);
        ctx.strokeStyle = colors.getPropertyValue('--pxid-color-line').trim();
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (const y of [top, (top + bottom) / 2, bottom]) { ctx.moveTo(0, y); ctx.lineTo(width, y); }
        ctx.stroke();
        const points = values.map((value, j) => [5 + (width - 10) * j / (values.length - 1), yFor(value)]);
        ctx.beginPath();
        points.forEach(([x, y], j) => j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
        ctx.strokeStyle = colors.getPropertyValue('--ride-graph').trim();
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.lineTo(width - 5, bottom);
        ctx.lineTo(5, bottom);
        ctx.closePath();
        ctx.fillStyle = colors.getPropertyValue('--ride-graph-fill').trim();
        ctx.fill();
        const x = mix(points[i][0], points[i + 1][0], position - i);
        ctx.beginPath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.arc(x, yFor(current), 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function paint(progress) {
      fraction = clamp(progress);
      seek.value = String(Math.round(fraction * 1000));
      const time = timeText(ride.minutes, fraction);
      elapsed.textContent = time;
      const [minutes, seconds] = time.split(':').map(Number);
      seek.setAttribute('aria-valuetext', `${minutes} 分 ${seconds} 秒`);
      root.style.setProperty('--ride-progress', `${fraction * 100}%`);
      drawRoute(track, route, distanceProgress(fraction));
      paintChart();
    }

    function paintButton() {
      const [label, path] = controls[playing ? 'pause' : fraction === 1 ? 'replay' : 'play'];
      toggle.innerHTML = controlIcon(path);
      toggle.setAttribute('aria-label', label);
    }

    function pause() {
      playing = false;
      cancelAnimationFrame(frame);
      film.pause();
      paintButton();
    }

    function setRate() {
      if (ready()) film.playbackRate = Math.max(.45, film.duration / 12) * rate;
    }

    function seekFilm() {
      if (ready()) film.currentTime = fraction * film.duration;
    }

    function tick(now) {
      if (posterMode) paint(fraction + Math.min(now - previousFrame, 100) * rate / 12000);
      else if (ready() && !film.seeking) paint(film.currentTime / film.duration);
      previousFrame = now;
      if (fraction >= 1) pause();
      else if (playing) frame = requestAnimationFrame(tick);
    }

    function showPoster() {
      posterMode = true;
      film.hidden = true;
      film.pause();
      previousFrame = performance.now();
    }

    function play() {
      if (fraction >= 1) { paint(0); seekFilm(); }
      playing = true;
      paintButton();
      if (!posterMode) film.play().catch(error => {
        if (!playing || signal.aborted || error.name === 'AbortError') return;
        showPoster();
      });
      previousFrame = performance.now();
      frame = requestAnimationFrame(tick);
    }

    toggle.addEventListener('click', () => playing ? pause() : play(), { signal });
    speedButton.addEventListener('click', () => {
      rate = rate === 1 ? 2 : 1;
      speedButton.textContent = `${rate}×`;
      speedButton.setAttribute('aria-label', `播放速度 ${rate} 倍，点击切换`);
      setRate();
    }, { signal });
    seek.addEventListener('input', () => {
      paint(Number(seek.value) / 1000);
      seekFilm();
      if (fraction === 1) pause();
      else paintButton();
    }, { signal });
    film.addEventListener('loadedmetadata', () => { setRate(); seekFilm(); }, { signal });
    film.addEventListener('ended', () => { if (!posterMode) { paint(1); pause(); } }, { signal });
    film.addEventListener('error', showPoster, { signal });
    if (film.error) showPoster();
    if (ready()) setRate();
    for (const button of chartOptions) {
      button.addEventListener('click', () => {
        mode = button.dataset.rideSeries;
        for (const option of chartOptions) option.setAttribute('aria-pressed', String(option === button));
        axis.textContent = series[mode].label;
        unit.textContent = series[mode].unit;
        chart.setAttribute('aria-label', `示例骑行${button.textContent}曲线`);
        paintChart();
      }, { signal });
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, { signal });
    window.addEventListener('pxid-tab-visibility', () => { if (!window.PXIDAppTabs?.foreground?.()) pause(); }, { signal });
    window.addEventListener('pxid-themechange', paintChart, { signal });
    const resize = new ResizeObserver(() => paint(fraction));
    resize.observe(track);
    resize.observe(chart);
    paint(0);
    return () => { pause(); observe.abort(); resize.disconnect(); };
  }

  customElements.define('pxid-ride-replay', class extends HTMLElement {
    connectedCallback() {
      const rides = window.PXIDDemoRides;
      const ride = this.dataset.rideId ? rides.find(item => item.id === this.dataset.rideId) : rides[0];
      if (ride) this.disconnectReplay = connect(this, ride);
    }
    disconnectedCallback() { this.disconnectReplay?.(); }
  });
})();
