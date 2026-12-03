(() => {
  const entry = document.querySelector('.post-entry');
  const menu = document.createElement('dialog');
  if (!entry || typeof menu.showModal !== 'function') return;

  menu.className = 'post-menu';
  menu.setAttribute('aria-label', '选择发布类型');
  menu.innerHTML = `
    <div class="post-menu__handle"></div>
    <div class="post-menu__actions">
      <a class="post-menu__item" href="./post-compose.html">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>
        <span>发动态</span>
      </a>
      <div class="post-menu__divider"></div>
      <a class="post-menu__item" href="./post-templates.html">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/></svg>
        <span>发文章</span>
      </a>
    </div>`;
  document.body.append(menu);

  entry.setAttribute('aria-haspopup', 'dialog');
  entry.addEventListener('click', event => {
    menu.showModal();
    event.preventDefault();
  });
  menu.addEventListener('click', event => {
    if (event.target !== menu) return;
    const bounds = menu.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right) menu.close();
  });
  window.addEventListener('pageshow', () => { if (menu.open) menu.close(); });
})();
