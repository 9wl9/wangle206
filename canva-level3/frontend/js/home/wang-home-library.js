/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 首页模板加载、换批和刷新 */
(() => {
  const wangGrid = document.querySelector('[data-home-library]');
  const wangStatus = document.querySelector('[data-home-library-status]');
  const wangRefresh = document.querySelector('[data-home-library-refresh]');
  const wangCardCount = 4;
  const wangSlideCount = 3;
  let wangPrevious;
  let wangOffset = 0;

  // 仅记住同标签页的翻页位置。不缓存模板内容，每次仍然向数据源查询。
  function wangStartIndex(wangItems, wangAction, wangUnchanged) {
    if (!wangItems.length) return 0;
    const wangKey = 'wangHomePage:' + document.documentElement.dataset.wangUser;
    const wangStep = wangItems.length > wangCardCount ? wangCardCount : 1;
    const wangFirst = wangItems[0].id;
    let wangStart = 0;
    if (wangAction === 'next' && wangUnchanged) {
      wangStart = (wangOffset + wangStep) % wangItems.length;
    }
    try {
      if (wangAction === 'open' && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
        const wangLast = JSON.parse(sessionStorage.getItem(wangKey));
        if (
          wangLast?.first === wangFirst &&
          wangLast.total === wangItems.length &&
          Number.isSafeInteger(wangLast.next)
        ) {
          wangStart = Math.max(0, wangLast.next) % wangItems.length;
        }
      }
      sessionStorage.setItem(
        wangKey,
        JSON.stringify({
          first: wangFirst,
          total: wangItems.length,
          next: (wangStart + wangStep) % wangItems.length,
        })
      );
    } catch {
      // 禁用浏览器存储时，页面内的刷新按钮仍可换批。
    }
    return wangStart;
  }

  // 优先从卡片之外选择不同的封面。目录不足七条时，可以让轮播和卡片共用模板。
  function wangSelectSlides(wangOrdered) {
    const wangCards = wangOrdered.slice(0, wangCardCount);
    const wangOthers = wangOrdered.slice(wangCardCount);
    const wangImages = new Set(wangCards.map((wangItem) => wangItem.image));
    const wangSlides = new Map();
    for (const wangItem of wangOthers) {
      if (!wangImages.has(wangItem.image)) {
        wangSlides.set(wangItem.id, wangItem);
        wangImages.add(wangItem.image);
        if (wangSlides.size === wangSlideCount) break;
      }
    }
    for (const wangItem of [...wangOthers, ...wangCards]) {
      if (wangSlides.size === wangSlideCount) break;
      wangSlides.set(wangItem.id, wangItem);
    }
    return [...wangSlides.values()];
  }

  function wangNotice(wangText) {
    const wangMessage = document.createElement('p');
    wangMessage.textContent = wangText;
    wangGrid.replaceChildren(wangMessage);
  }

  function wangRender(wangItems) {
    const wangOrdered = [...wangItems.slice(wangOffset), ...wangItems.slice(0, wangOffset)];
    wangCarousel.setItems(wangSelectSlides(wangOrdered));
    if (wangOrdered.length) {
      const wangCards = wangOrdered.slice(0, wangCardCount);
      wangGrid.replaceChildren(
        ...wangCards.map((wangItem) => wangCatalogCard.create(wangItem, { home: true }))
      );
      wangStatus.textContent = '精选模板已更新';
    } else {
      wangNotice('暂时没有精选模板，先从空白设计开始吧。');
      wangStatus.textContent = '暂无已发布模板';
    }
  }

  async function wangLoad(wangAction) {
    if (wangRefresh.disabled) return;
    wangRefresh.disabled = true;
    wangGrid.setAttribute('aria-busy', 'true');
    if (wangAction !== 'resume') wangStatus.textContent = '正在读取精选模板…';
    try {
      const wangItems = await wangTemplates.home(AbortSignal.timeout(12000));
      const wangSnapshot = JSON.stringify(wangItems);
      const wangUnchanged = wangSnapshot === wangPrevious;
      if (wangAction === 'resume' && wangUnchanged) return;
      wangOffset = wangStartIndex(wangItems, wangAction, wangUnchanged);
      wangRender(wangItems);
      wangPrevious = wangSnapshot;
    } catch (wangError) {
      wangPrevious = undefined;
      const wangMessage =
        wangError.name === 'TimeoutError' ? '读取超时，请刷新重试。' : '暂时无法读取模板，请刷新重试。';
      // 失败时同时清除轮播和精选，避免继续展示可能已经下架的记录。
      wangCarousel.setItems([], wangMessage);
      wangNotice(wangMessage);
      wangStatus.textContent = '模板暂不可用，其他设计工具仍可使用。';
    } finally {
      wangRefresh.disabled = false;
      wangGrid.setAttribute('aria-busy', 'false');
    }
  }

  wangRefresh.addEventListener('click', () => wangLoad('next'));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !window.wangLocalAccountMode) wangLoad('resume');
  });
  window.addEventListener('pageshow', (wangEvent) => {
    if (wangEvent.persisted) wangLoad('resume');
  });
  wangLoad('open');
})();
