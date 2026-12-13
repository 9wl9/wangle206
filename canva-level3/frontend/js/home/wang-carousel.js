/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 首页轮播交互，不存放模板数据 */
(() => {
  const wangRoot = document.querySelector('#wang-hero-carousel');
  const wangLink = wangRoot.querySelector('[data-carousel-link]');
  const wangImage = wangRoot.querySelector('[data-carousel-image]');
  const wangLabel = wangRoot.querySelector('[data-carousel-label]');
  const wangMessage = wangRoot.querySelector('[data-carousel-message]');
  const wangDots = wangRoot.querySelector('[data-carousel-dots]');
  const wangControls = wangRoot.querySelector('[data-carousel-controls]');
  const wangToggle = wangRoot.querySelector('[data-carousel-toggle]');
  const wangReduceMotion = () => document.documentElement.dataset.wangReducedMotion === 'true';

  const wangHover = window.matchMedia('(hover: hover)');
  let wangItems = [];
  let wangActive = 0;
  let wangPaused = wangReduceMotion();
  let wangTimer;
  let wangFade;

  function wangSchedule() {
    clearTimeout(wangTimer);
    if (wangItems.length < 2 || wangPaused || document.hidden) return;
    // 点击播放后按钮仍保有焦点；触屏设备不会因为模拟悬停而停播。
    const wangUsingControls = wangRoot.querySelector(':focus-visible') && document.activeElement !== wangToggle;
    const wangHovering = wangHover.matches && wangRoot.matches(':hover') && !wangToggle.matches(':hover');
    if (wangUsingControls || wangHovering) return;
    wangTimer = setTimeout(() => wangShow(wangActive + 1), 5000);
  }

  // 切换图片时一起更新链接与标题，快速连点时取消上一次过渡。
  function wangShow(wangIndex, wangAnimate = true) {
    if (!wangItems.length) return;
    wangActive = (wangIndex + wangItems.length) % wangItems.length;
    const wangItem = wangItems[wangActive];
    wangLink.href = wangCatalogCard.detail(wangItem);
    wangImage.alt = wangItem.alt || wangItem.title;
    wangImage.src = wangCatalogCard.photo(wangItem);
    wangLabel.textContent = [wangItem.categoryLabel, wangItem.title].filter(Boolean).join(' · ');
    wangDots.querySelectorAll('button').forEach((wangDot, wangPosition) => {
      wangDot.setAttribute('aria-pressed', String(wangPosition === wangActive));
    });
    wangFade?.cancel();
    if (wangAnimate && !wangReduceMotion()) {
      wangFade = wangImage.animate([{ opacity: 0.45 }, { opacity: 1 }], 140);
    }
    wangSchedule();
  }

  function wangSetPause(wangValue) {
    wangPaused = wangValue;
    wangToggle.setAttribute('aria-pressed', String(!wangPaused));
    wangToggle.setAttribute('aria-label', wangPaused ? '开启自动轮播' : '暂停自动轮播');
    wangToggle.textContent = wangPaused ? '▶' : 'Ⅱ';
    wangSchedule();
  }

  function wangDot(wangItem, wangIndex) {
    const wangButton = document.createElement('button');
    wangButton.type = 'button';
    wangButton.dataset.carouselDot = wangIndex;
    wangButton.setAttribute('aria-label', '第 ' + (wangIndex + 1) + ' 张');
    wangButton.title = wangItem.title;
    return wangButton;
  }

  function wangSetItems(wangSlides, wangNotice = '暂时没有已发布的模板') {
    wangItems = wangSlides;
    wangMessage.hidden = wangItems.length > 0;
    wangLink.hidden = !wangItems.length;
    wangControls.hidden = wangToggle.hidden = wangItems.length < 2;
    wangDots.replaceChildren(...wangItems.map(wangDot));
    if (wangItems.length) {
      wangShow(0, false);
    } else {
      clearTimeout(wangTimer);
      wangImage.removeAttribute('src');
      wangImage.alt = '';
      wangLink.removeAttribute('href');
      wangLabel.textContent = '';
      wangMessage.textContent = wangNotice;
    }
  }

  wangRoot.querySelector('[data-carousel-prev]').addEventListener('click', () => wangShow(wangActive - 1));
  wangRoot.querySelector('[data-carousel-next]').addEventListener('click', () => wangShow(wangActive + 1));
  wangDots.addEventListener('click', (wangEvent) => {
    const wangButton = wangEvent.target.closest('[data-carousel-dot]');
    if (wangButton) wangShow(Number(wangButton.dataset.carouselDot));
  });
  wangToggle.addEventListener('click', () => wangSetPause(!wangPaused));
  wangRoot.addEventListener('mouseenter', wangSchedule);
  wangRoot.addEventListener('mouseleave', wangSchedule);
  wangRoot.addEventListener('focusin', wangSchedule);
  wangRoot.addEventListener('focusout', () => requestAnimationFrame(wangSchedule));
  document.addEventListener('visibilitychange', wangSchedule);
  window.addEventListener('wang-reduced-motion-change', () => wangSetPause(wangReduceMotion()));
  wangSetPause(wangPaused);
  window.wangCarousel = { setItems: wangSetItems };
})();
