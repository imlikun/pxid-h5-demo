// 发现页 Hero 轮播：点圆点或左右滑动。
// 手机上圆点太小点不准，左右滑动才是主要交互；圆点保留做指示与备用。
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  if (!hero) return;
  var slides = [].slice.call(hero.querySelectorAll('.hero__img')).filter(function (el) {
    // 排除给旧轮播预加载用的空占位（没有 src 且不是 video）
    return el.dataset.src || el.getAttribute('src') || el.querySelector('video');
  });
  var dots = [].slice.call(hero.querySelectorAll('.hero__dot'));
  if (slides.length < 2 || !window.PXIDHeroMedia) return;

  var videos = slides.map(function (slide) { return slide.querySelector('video'); });
  var i = 0, timer = null, sx = 0, sy = 0, selection = 0, touching = false;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)');
  var media = window.PXIDHeroMedia(hero, slides, 'hero__img--on', function (index) {
    i = index;
    var video = videos[index];
    if (video && video.currentTime > 0) video.currentTime = 0;
    dots.forEach(function (dot, k) {
      dot.classList.toggle('hero__dot--on', k === index);
      dot.setAttribute('aria-current', String(k === index));
    });
  });

  function show(n) {
    stop();
    var request = ++selection;
    n = (n % slides.length + slides.length) % slides.length;
    media.show(n).then(function () { if (request === selection) start(); });
  }

  function start(afterVideoEnd) {
    stop();
    if (reduced.matches || !(window.PXIDAppTabs?.foreground?.() ?? !document.hidden) || touching) return;
    var video = videos[i];
    // 视频等待实际播放结束，缓冲期间继续保留当前画面。
    if (video && !video.ended && !video.error) return;
    timer = setTimeout(function () {
      if (media.canAdvance()) show(i + 1);
      else start();
    }, afterVideoEnd === true ? 0 : 4500);
  }
  function stop() { if (timer) { clearTimeout(timer); timer = null; } }

  videos.forEach(function (video, index) {
    if (!video) return;
    video.addEventListener('ended', function () { if (i === index) start(true); });
    video.addEventListener('error', function () { if (i === index) start(); });
  });

  dots.forEach(function (dot, k) {
    dot.style.cursor = 'pointer';
    dot.tabIndex = 0;
    dot.setAttribute('role', 'button');
    dot.setAttribute('aria-label', '第 ' + (k + 1) + ' 张轮播');
    dot.addEventListener('click', function () { show(k); });
    dot.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      show(k);
    });
  });

  hero.addEventListener('touchstart', function (e) {
    touching = true;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; stop();
  }, { passive: true });

  hero.addEventListener('touchend', function (e) {
    touching = false;
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    // 横向位移够大且明显大于纵向，才当作切换，避免和页面滚动打架
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
    else start();
  }, { passive: true });
  hero.addEventListener('touchcancel', function () { touching = false; start(); }, { passive:true });
  document.addEventListener('visibilitychange', start);
  window.addEventListener('pxid-tab-visibility', start);
  reduced.addEventListener('change', start);
  show(0);
})();
