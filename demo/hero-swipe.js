// Hero 轮播：点 + 手指左右滑（2026-12-03）
// 只给「没有走 app.js 那套轮播」的页面用（社区 / 活动）。
// 手机上圆点太小点不准，左右滑动才是主要交互；圆点保留做指示与备用。
(function () {
  'use strict';
  var hero = document.querySelector('.hero');
  if (!hero) return;
  var slides = [].slice.call(hero.querySelectorAll('.hero__img')).filter(function (el) {
    // 排除给旧轮播预加载用的空占位（没有 src 且不是 video）
    return el.tagName === 'VIDEO' || el.getAttribute('src');
  });
  var dots = [].slice.call(hero.querySelectorAll('.hero__dot'));
  if (slides.length < 2) return;

  var i = 0, timer = null, sx = 0, sy = 0;

  function show(n) {
    n = (n % slides.length + slides.length) % slides.length;
    if (n === i) return;
    slides[i].classList.remove('hero__img--on');
    if (dots[i]) dots[i].classList.remove('hero__dot--on');
    if (slides[i].tagName === 'VIDEO') { try { slides[i].pause(); } catch (e) {} }
    i = n;
    slides[i].classList.add('hero__img--on');
    if (dots[i]) dots[i].classList.add('hero__dot--on');
    if (slides[i].tagName === 'VIDEO') { try { slides[i].play().catch(function () {}); } catch (e) {} }
  }

  function start() { stop(); timer = setInterval(function () { show(i + 1); }, 4500); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  dots.forEach(function (dot, k) {
    dot.style.cursor = 'pointer';
    dot.addEventListener('click', function () { show(k); start(); });
  });

  hero.addEventListener('touchstart', function (e) {
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; stop();
  }, { passive: true });

  hero.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - sx;
    var dy = e.changedTouches[0].clientY - sy;
    // 横向位移够大且明显大于纵向，才当作切换，避免和页面滚动打架
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(i + (dx < 0 ? 1 : -1));
    start();
  }, { passive: true });

  start();
})();
