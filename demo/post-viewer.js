(() => {
  'use strict';

  const viewer = document.createElement('dialog');
  viewer.id = 'post-viewer';
  viewer.className = 'post-viewer';
  viewer.setAttribute('aria-label',"查看图片");
  viewer.innerHTML = `
  <div class="post-viewer__top">
    <div class="post-viewer__pager">
      <button type="button" class="post-viewer__control post-viewer__prev" data-post-viewer-prev aria-label="上一张">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
      </button>
      <span class="post-viewer__counter" role="status" aria-atomic="true"></span>
      <button type="button" class="post-viewer__control post-viewer__next" data-post-viewer-next aria-label="下一张">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </button>
    </div>
    <button type="button" class="post-viewer__control post-viewer__close" data-post-viewer-close aria-label="关闭图片预览" autofocus>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
    </button>
  </div>
  <div class="post-viewer__stage"></div>
  `;
  document.body.append(viewer);
  const stage = viewer.querySelector('.post-viewer__stage');
  const pager = viewer.querySelector('.post-viewer__pager');
  const counter = viewer.querySelector('.post-viewer__counter');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let target = null;
  let width = 0;
  let opener;
  let scrollPosition;

  function showIndex(next) {
    stage.children[index]?.setAttribute('aria-hidden','true');
    stage.children[next]?.removeAttribute('aria-hidden');
    index = next;
    counter.textContent = (index + 1) + ' / ' + stage.childElementCount;
  }

  function move(delta) {
    const count = stage.childElementCount;
    if (count < 2) return;
    const next = (target ?? index) + delta;
    target = (next + count) % count;
    const behavior = reducedMotion.matches || next !== target ? 'auto' : 'smooth';
    stage.scrollTo({left:target * width, behavior});
  }

  stage.addEventListener('scroll', () => {
    if (!viewer.open || !width || stage.clientWidth !== width) return;
    const last = stage.childElementCount - 1;
    const visible = Math.max(0,Math.min(last,Math.round(stage.scrollLeft / width)));
    if (visible !== index) showIndex(visible);
    if (target !== null && Math.abs(stage.scrollLeft - target * width) < 1) target = null;
  }, {passive:true});

  const cancelTarget = () => { target = null; };
  stage.addEventListener('pointerdown',cancelTarget,{passive:true});
  stage.addEventListener('wheel',cancelTarget,{passive:true});
  stage.addEventListener('click', event => {
    if (event.target === stage || event.target.classList.contains('post-viewer__slide')) viewer.close();
  });

  new ResizeObserver(() => {
    if (!viewer.open || width === stage.clientWidth) return;
    width = stage.clientWidth;
    stage.scrollLeft = (target ?? index) * width;
  }).observe(stage);

  viewer.querySelector('[data-post-viewer-close]').onclick = () => viewer.close();
  viewer.querySelector('[data-post-viewer-prev]').onclick = () => move(-1);
  viewer.querySelector('[data-post-viewer-next]').onclick = () => move(1);
  viewer.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });

  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    stage.replaceChildren();
    opener?.focus({preventScroll:true});
    if (scrollPosition) {
      const top = opener?.isConnected
        ? window.scrollY + opener.getBoundingClientRect().top - scrollPosition.imageTop
        : scrollPosition.top;
      window.scrollTo({left:scrollPosition.left,top,behavior:'instant'});
    }
    opener = null;
    scrollPosition = null;
  });

  function slide(source, position, eager) {
    const frame = document.createElement('figure');
    frame.className = 'post-viewer__slide';
    frame.setAttribute('aria-hidden','true');
    const photo = document.createElement('img');
    photo.alt = '动态图片 ' + (position + 1);
    photo.loading = eager ? 'eager' : 'lazy';
    photo.decoding = 'async';
    photo.draggable = false;
    photo.addEventListener('error', () => {
      photo.hidden = true;
      const notice = document.createElement('p');
      notice.className = 'post-viewer__notice';
      notice.textContent = '图片加载失败';
      frame.append(notice);
    }, {once:true});
    photo.src = source;
    frame.append(photo);
    return frame;
  }

  window.PXIDPostViewer = (images, start, trigger) => {
    if (!images.length || viewer.open) return;
    opener = trigger;
    scrollPosition = {left:window.scrollX,top:window.scrollY,imageTop:opener?.getBoundingClientRect().top};
    target = null;
    stage.replaceChildren(...images.map((source, position) => slide(source,position,position === start)));
    pager.hidden = images.length < 2;
    viewer.showModal();
    width = stage.clientWidth;
    stage.scrollLeft = start * width;
    showIndex(start);
  };
})();
