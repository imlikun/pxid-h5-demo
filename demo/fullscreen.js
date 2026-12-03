// 全屏通道适配（2026-12-03）
// ------------------------------------------------------------------
// App 里根 WebView 带原生底部 tab，只有「全屏 WebView」才没有 tab。
// Flutter 注入的 window.ToFlutter_H5OpenFullscreen.postMessage(route) 就是开全屏 WebView 的入口，
// route 必须命中 Flutter 白名单：/feed/:id、/activity/:id、/product/:id、/activity-center 等。
// demo 站用静态页名，这里做一层映射；nginx 侧已配好对应 rewrite，路径能落到正确页面。
// 没有该 channel（浏览器 / 旧版 App）时一律不拦，保持原来的普通跳转。
(function () {
  'use strict';

  var MAP = [
    [/post-detail\.html(?:\?[^#]*\bid=([^&#]+))?/, '/feed/'],
    [/activity-detail\.html(?:\?[^#]*\bid=([^&#]+))?/, '/activity/'],
    [/shop-detail\.html(?:\?[^#]*\b(?:id|handle)=([^&#]+))?/, '/product/'],
    [/activity\.html(?:$|\?)/, '/activity-center']
  ];

  function routeOf(href) {
    if (!href) return null;
    for (var i = 0; i < MAP.length; i++) {
      var m = String(href).match(MAP[i][0]);
      if (m) {
        var id = m[1] || '1';
        return MAP[i][1] === '/activity-center' ? '/activity-center' : MAP[i][1] + id;
      }
    }
    return null;
  }

  // ⛔ 总开关：Flutter 侧还没确认能打开 demo 的路径时，必须保持 false。
  // 打开后会拦住点击交给原生，若原生打不开就是「整站点了没反应」，2026-12-03 踩过一次。
  var ENABLED = false;

  function channel() {
    if (!ENABLED) return null;
    var ch = window.ToFlutter_H5OpenFullscreen;
    return ch && typeof ch.postMessage === 'function' ? ch : null;
  }

  // 供 app.js 的 go() 调用：交出去返回 true，调用方不要再 location.assign
  window.pxidRoute = function (href) {
    var ch = channel();
    if (!ch) return false;
    var route = routeOf(href);
    if (!route) return false;
    try { ch.postMessage(route); return true; } catch (e) { return false; }
  };

  // 兜底：拦住 a[href] / 内联 onclick="location.href='...'" 的点击
  document.addEventListener('click', function (e) {
    if (!channel()) return;
    var el = e.target && e.target.closest ? e.target.closest('a[href], [data-href], [onclick]') : null;
    if (!el) return;
    var href = el.getAttribute('href') || el.getAttribute('data-href');
    if (!href) {
      var oc = el.getAttribute('onclick') || '';
      var m = oc.match(/location\.href\s*=\s*['"]([^'"]+)['"]/);
      if (m) href = m[1];
    }
    if (!href) return;
    if (window.pxidRoute(href)) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);
})();
