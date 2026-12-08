(() => {
  'use strict';

  const dayMs = 86_400_000;
  const rides = window.PXIDDemoRides;
  const dayName = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const dateFromKey = key => new Date(`${key}T00:00:00Z`);
  const dateKey = date => date.toISOString().slice(0, 10);
  const addDays = (date, days) => new Date(date.getTime() + days * dayMs);
  const firstDay = dateFromKey(rides.at(-1).day);
  const lastDay = dateFromKey(rides[0].day);
  const monthStart = (date, offset = 0) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + offset, 1));
  let lastView;

  function periodStart(date, mode) {
    if (mode === 'month') return monthStart(date);
    return addDays(date, -((date.getUTCDay() + 6) % 7));
  }

  function stepPeriod(start, mode, direction) {
    return mode === 'month' ? monthStart(start, direction) : addDays(start, direction * 7);
  }

  function totalsForPeriod(start, end) {
    const days = Array.from({ length: (end - start) / dayMs }, (_, index) => {
      const date = addDays(start, index);
      return { date, key: dateKey(date), km: 0, minutes: 0, count: 0 };
    });
    const byDate = new Map(days.map(day => [day.key, day]));
    const total = { km: 0, wh: 0, count: 0 };
    for (const ride of rides) {
      const day = byDate.get(ride.day);
      if (!day) continue;
      day.km += ride.km;
      day.minutes += ride.minutes;
      day.count++;
      total.km += ride.km;
      total.wh += ride.wh;
      total.count++;
    }
    return { days, total };
  }

  function periodLabel(start, end, mode) {
    const year = start.getUTCFullYear();
    if (mode === 'month') return `${year} 年 ${start.getUTCMonth() + 1} 月`;
    const finish = addDays(end, -1);
    const finishYear = finish.getUTCFullYear() === year ? '' : `${finish.getUTCFullYear()}年`;
    return `${dayName.format(start)} – ${finishYear}${dayName.format(finish)}`;
  }

  function dateLabel(index, count, mode) {
    if (mode === 'week') return weekdays[index];
    const day = index + 1;
    return day === 1 || day === count || (day % 5 === 0 && day < count - 2) ? String(day) : '';
  }

  function overview(element) {
    element.innerHTML = `
      <div class="ride-stats__modes" role="group" aria-label="统计周期">
        <button type="button" data-ride-period="week" aria-pressed="true">周度</button>
        <button type="button" data-ride-period="month" aria-pressed="false">月度</button>
      </div>
      <section class="ride-stats__panel" aria-label="骑行统计">
        <div class="ride-stats__period-row">
          <button type="button" data-ride-step="-1"><span aria-hidden="true"></span></button>
          <strong data-ride-period-label></strong>
          <button type="button" data-ride-step="1"><span aria-hidden="true"></span></button>
        </div>
        <dl class="ride-stats__totals">
          <div><dt>累计里程</dt><dd><strong data-ride-total-km></strong> <small>km</small></dd></div>
          <div><dt>骑行次数</dt><dd><strong data-ride-total-count></strong> <small>次</small></dd></div>
          <div><dt>累计耗电</dt><dd><strong data-ride-total-energy></strong> <small data-ride-energy-unit></small></dd></div>
        </dl>
        <div class="ride-stats__chart-title"><h2>每日骑行里程</h2><span>km</span></div>
        <div class="ride-stats__chart">
          <div class="ride-stats__axis" data-ride-axis aria-hidden="true"></div>
          <div class="ride-stats__columns" data-ride-columns role="group" aria-label="每日骑行里程"></div>
        </div>
        <output class="ride-stats__day-summary" data-ride-day-summary></output>
        <div class="ride-stats__meta"><span>IoT 演示数据</span><a href="#profile/vehicles">我的车库</a></div>
      </section>`;

    const select = selector => element.querySelector(selector);
    const [previous, next] = element.querySelectorAll('[data-ride-step]');
    const modeButtons = [...element.querySelectorAll('[data-ride-period]')];
    const columns = select('[data-ride-columns]');
    const summary = select('[data-ride-day-summary]');
    const axis = select('[data-ride-axis]');
    let mode = lastView?.mode || 'week';
    let start = lastView?.start || periodStart(lastDay, mode);
    let selectedDay = lastView?.selectedDay || dateKey(lastDay);
    let days = [];

    function selectDay(index, focus = false) {
      const day = days[index];
      if (!day) return;
      selectedDay = day.key;
      lastView = {mode,start,selectedDay};
      const bars = columns.querySelectorAll('[data-ride-day]');
      for (const [position, bar] of bars.entries()) {
        bar.tabIndex = position === index ? 0 : -1;
        bar.setAttribute('aria-pressed', String(position === index));
      }
      summary.innerHTML = `<span>${dayName.format(day.date)}</span><strong>${day.km.toFixed(1)} km</strong><span>${day.count} 次 · ${day.minutes} 分钟</span>`;
      if (focus) bars[index].focus();
    }

    function render() {
      const end = stepPeriod(start, mode, 1);
      const period = totalsForPeriod(start, end);
      days = period.days;
      const { total } = period;
      const scaleStep = Math.max(5, Math.ceil(Math.max(...days.map(day => day.km)) / 15) * 5);
      const scaleMax = scaleStep * 3;
      const energyInKwh = total.wh >= 1000;
      select('[data-ride-period-label]').textContent = periodLabel(start, end, mode);
      select('[data-ride-total-km]').textContent = total.km.toFixed(1);
      select('[data-ride-total-count]').textContent = total.count;
      select('[data-ride-total-energy]').textContent = energyInKwh ? (total.wh / 1000).toFixed(2) : total.wh;
      select('[data-ride-energy-unit]').textContent = energyInKwh ? 'kWh' : 'Wh';
      previous.setAttribute('aria-label', mode === 'week' ? '上一周' : '上一个月');
      next.setAttribute('aria-label', mode === 'week' ? '下一周' : '下一个月');
      previous.disabled = start <= periodStart(firstDay, mode);
      next.disabled = start >= periodStart(lastDay, mode);
      for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.ridePeriod === mode));

      axis.innerHTML = [scaleMax, scaleStep * 2, scaleStep, 0].map(value => `<span>${value}</span>`).join('');
      columns.dataset.mode = mode;
      columns.style.setProperty('--ride-day-count', days.length);
      columns.innerHTML = days.map((day, index) => `
        <button type="button" data-ride-day="${index}" tabindex="-1" aria-pressed="false"
          aria-label="${dayName.format(day.date)} ${day.km.toFixed(1)} 公里，${day.count} 次"
          style="--ride-column-height:${day.km / scaleMax * 100}%">
          <span class="ride-stats__bar" aria-hidden="true"></span>
          <span class="ride-stats__tick" aria-hidden="true">${dateLabel(index, days.length, mode)}</span>
        </button>`).join('');

      const keep = days.findIndex(day => day.key === selectedDay);
      const latest = days.findLastIndex(day => day.count > 0);
      selectDay(keep >= 0 ? keep : Math.max(0, latest));
      element.dataset.periodStart = dateKey(start);
      element.dataset.periodEnd = dateKey(end);
      element.dispatchEvent(new Event('pxid-ride-period'));
    }

    for (const button of modeButtons) button.addEventListener('click', () => {
      if (mode === button.dataset.ridePeriod) return;
      mode = button.dataset.ridePeriod;
      const selected = dateFromKey(selectedDay);
      start = periodStart(selected > lastDay ? lastDay : selected < firstDay ? firstDay : selected, mode);
      render();
    });
    for (const button of [previous, next]) button.addEventListener('click', () => {
      start = stepPeriod(start, mode, Number(button.dataset.rideStep));
      render();
    });
    columns.addEventListener('click', event => {
      const bar = event.target.closest('[data-ride-day]');
      if (bar) selectDay(Number(bar.dataset.rideDay));
    });
    columns.addEventListener('keydown', event => {
      const bar = event.target.closest('[data-ride-day]');
      if (!bar) return;
      const index = Number(bar.dataset.rideDay);
      const targets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: days.length - 1 };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      selectDay(Math.max(0, Math.min(days.length - 1, targets[event.key])), true);
    });
    render();
  }

  customElements.define('pxid-ride-stats', class extends HTMLElement {
    connectedCallback() {
      if (!this.firstElementChild) overview(this);
    }
  });
})();
