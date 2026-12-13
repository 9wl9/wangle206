/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 模板库和素材库的分类、搜索与分页 */
(() => {
  const wangGrid = document.querySelector('[data-library-grid]');
  const wangIsAsset = wangGrid.dataset.libraryGrid === 'assets';
  const wangSource = wangIsAsset ? wangAssets : wangTemplates;
  const wangSearch = document.querySelector('[data-library-search]');
  const wangFilters = document.querySelector('[data-library-filters]');
  const wangPageLabel = document.querySelector('[data-library-page]');
  const wangPrevious = document.querySelector('[data-library-prev]');
  const wangNext = document.querySelector('[data-library-next]');
  const wangQuery = new URLSearchParams(location.search);
  const wangState = {
    q: wangQuery.get('q') || '',
    category: wangQuery.get('category') || '',
    page: 1,
    size: 8,
    sort: wangIsAsset ? '' : 'newest',
  };
  let wangRequest;
  let wangTimer;

  function wangMessage(wangText, wangError = false) {
    const wangNode = document.createElement('p');
    wangNode.className = 'wang-empty-state';
    if (wangError) wangNode.setAttribute('role', 'alert');
    wangNode.textContent = wangText;
    wangGrid.replaceChildren(wangNode);
  }

  function wangRenderCards(wangItems) {
    if (!wangItems.length) return wangMessage('没有匹配的内容，请换个关键词或分类。');
    const wangCards = wangItems.map((wangItem) => wangCatalogCard.create(wangItem, { asset: wangIsAsset }));
    wangGrid.replaceChildren(...wangCards);
    if (!wangIsAsset) {
      wangCards.forEach((wangCard, wangIndex) => {
        wangDesign.previewTemplate(wangCard.querySelector('img'), wangItems[wangIndex]);
      });
    }
  }

  async function wangRender() {
    // 中断上一次查询。慢请求不得覆盖用户刚选中的分类或关键词。
    wangRequest?.abort();
    wangRequest = new AbortController();
    const wangSignal = wangRequest.signal;
    wangGrid.setAttribute('aria-busy', 'true');
    wangPrevious.disabled = wangNext.disabled = true;
    try {
      const wangData = await wangSource.list({ ...wangState, signal: wangSignal });
      if (wangSignal.aborted) return;
      const wangPages = Math.max(1, Math.ceil(wangData.total / wangState.size));
      if (wangState.page > wangPages) {
        wangState.page = wangPages;
        return wangRender();
      }
      wangRenderCards(wangData.items);
      wangPageLabel.textContent = wangData.total + ' 项 · 第 ' + wangState.page + ' / ' + wangPages + ' 页';
      wangPrevious.disabled = wangState.page <= 1;
      wangNext.disabled = wangState.page >= wangPages;
    } catch (wangError) {
      if (wangSignal.aborted) return;
      wangPageLabel.textContent = '';
      wangMessage(wangError.message, true);
    } finally {
      if (!wangSignal.aborted) wangGrid.setAttribute('aria-busy', 'false');
    }
  }

  function wangChooseCategory(wangValue) {
    clearTimeout(wangTimer);
    wangState.q = wangSearch.value.trim();
    wangState.category = wangValue;
    wangState.page = 1;
    for (const wangButton of wangFilters.querySelectorAll('button')) {
      const wangActive = wangButton.dataset.category === wangValue;
      wangButton.classList.toggle('wang-active', wangActive);
      wangButton.setAttribute('aria-pressed', String(wangActive));
    }
    wangRender();
  }

  async function wangLoadCategories() {
    try {
      const wangCategories = await wangSource.categories();
      const wangOptions = [{ id: '', name: '全部' }, ...wangCategories];
      wangFilters.replaceChildren(
        ...wangOptions.map((wangCategory) => {
          const wangButton = document.createElement('button');
          wangButton.type = 'button';
          wangButton.className = 'wang-tpl-chip';
          wangButton.dataset.category = wangCategory.id;
          wangButton.textContent = wangCategory.name;
          const wangActive = wangCategory.id === wangState.category;
          wangButton.setAttribute('aria-pressed', String(wangActive));
          wangButton.classList.toggle('wang-active', wangActive);
          return wangButton;
        })
      );
    } catch {
      wangFilters.textContent = '暂时无法加载分类，仍可搜索内容。';
    }
  }

  wangSearch.value = wangState.q;
  wangSearch.addEventListener('input', () => {
    clearTimeout(wangTimer);
    wangTimer = setTimeout(() => wangChooseCategory(wangState.category), 220);
  });
  wangFilters.addEventListener('click', (wangEvent) => {
    const wangButton = wangEvent.target.closest('[data-category]');
    if (wangButton) wangChooseCategory(wangButton.dataset.category);
  });
  wangPrevious.addEventListener('click', () => {
    wangState.page--;
    wangRender();
  });
  wangNext.addEventListener('click', () => {
    wangState.page++;
    wangRender();
  });

  // 分类和卡片可并行加载，任何一侧失败不影响另一侧。
  wangLoadCategories();
  wangRender();
})();
