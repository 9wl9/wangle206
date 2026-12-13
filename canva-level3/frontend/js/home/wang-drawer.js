/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 首页项目菜单 */
(() => {
  const wangDrawer = document.getElementById('wang-drawer');
  const wangOpen = document.querySelector('[data-open-drawer]');
  const wangClose = wangDrawer.querySelector('button[data-close-drawer]');
  const wangLastLink = wangDrawer.querySelector('.wang-drawer-item:last-child');

  function wangToggle(wangShow) {
    wangDrawer.inert = !wangShow;
    wangDrawer.classList.toggle('wang-open', wangShow);
    wangOpen.setAttribute('aria-expanded', String(wangShow));
    (wangShow ? wangClose : wangOpen).focus({ preventScroll: true });
  }

  wangOpen.addEventListener('click', () => wangToggle(true));
  wangDrawer.addEventListener('click', (wangEvent) => {
    if (wangEvent.target.closest('[data-close-drawer]')) wangToggle(false);
  });
  wangDrawer.addEventListener('keydown', (wangEvent) => {
    if (wangEvent.key === 'Escape') wangToggle(false);
    if (wangEvent.key !== 'Tab') return;
    const wangBoundary = wangEvent.shiftKey ? wangClose : wangLastLink;
    if (wangEvent.target === wangBoundary) {
      wangEvent.preventDefault();
      (wangEvent.shiftKey ? wangLastLink : wangClose).focus();
    }
  });
})();
