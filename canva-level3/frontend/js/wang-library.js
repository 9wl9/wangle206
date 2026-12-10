/* 姓名：王乐 学号：24002120206 日期：2026-11-27 — 模板/素材接口、搜索、分类、分页 */
(() => {
  const wangGrid = document.querySelector('[data-library-grid]');
  if (!wangGrid) return;
  const wangEntity = wangGrid.dataset.libraryGrid;
  const wangSearch = document.querySelector('[data-library-search]');
  const wangFilters = document.querySelector('[data-library-filters]');
  const wangPageLabel = document.querySelector('[data-library-page]');
  const wangPrevious = document.querySelector('[data-library-prev]');
  const wangNext = document.querySelector('[data-library-next]');
  const wangState = {q:new URLSearchParams(location.search).get('q') || '', category:new URLSearchParams(location.search).get('category') || '', page:1, size:8};
  const wangEscape = wangEscapeHtml;
  let wangRequest = 0;
  const wangRender = async () => {
    const wangCurrentRequest = ++wangRequest;
    wangGrid.setAttribute('aria-busy','true');
    try {
      const wangData = wangEntity === 'templates'
        ? await wangTemplates.list({...wangState, sort:'newest'})
        : await wangAssets.list(wangState);
      if (wangCurrentRequest !== wangRequest) return;
      wangGrid.innerHTML = wangData.items.length ? wangData.items.map(wangItem => {
        const wangTitle = wangItem.title || wangItem.name;
        const wangHref = wangEntity === 'templates' ? `detail.html?id=${encodeURIComponent(wangItem.id)}` : `editor.html?img=photo-${encodeURIComponent(wangItem.image)}.jpg`;
        return `<a class="wang-library-card" href="${wangHref}"><img src="images/photo-${wangEscape(wangItem.image)}.jpg" alt="${wangEscape(wangItem.alt || wangTitle)}" loading="lazy"><div><small>${wangEscape(wangItem.categoryLabel || wangItem.category)}</small><h2>${wangEscape(wangTitle)}</h2><p>${wangEscape(wangItem.subtitle || '用于你的下一份设计')}</p></div></a>`;
      }).join('') : '<p class="wang-empty-state">没有匹配的内容，请换个关键词或分类。</p>';
      if (wangEntity === 'templates' && window.wangDesign) {
        const wangImages = wangGrid.querySelectorAll('.wang-library-card img');
        wangData.items.forEach((wangItem, wangIndex) => {
          wangDesign.previewTemplate(wangImages[wangIndex], wangItem);
        });
      }
      const wangPages = Math.max(1,Math.ceil(wangData.total/wangState.size));
      wangPageLabel.textContent = `${wangData.total} 项 · 第 ${wangState.page} / ${wangPages} 页`;
      wangPrevious.disabled = wangState.page <= 1;
      wangNext.disabled = wangState.page >= wangPages;
    } catch (wangError) {
      if (wangCurrentRequest === wangRequest) wangGrid.innerHTML = `<p class="wang-empty-state" role="alert">${wangEscape(wangError.message)}</p>`;
    }
    finally { if (wangCurrentRequest === wangRequest) wangGrid.setAttribute('aria-busy','false'); }
  };
  const wangSetFilter = (wangValue) => {
    wangState.category = wangValue; wangState.page = 1;
    wangFilters.querySelectorAll('button').forEach(wangButton => {
      const wangActive = wangButton.dataset.category === wangValue;
      wangButton.classList.toggle('wang-active',wangActive); wangButton.setAttribute('aria-pressed',String(wangActive));
    });
    wangRender();
  };
  wangSearch.value = wangState.q;
  let wangTimer;
  wangSearch.addEventListener('input', () => { clearTimeout(wangTimer); wangTimer = setTimeout(() => {wangState.q = wangSearch.value.trim(); wangState.page = 1; wangRender();},220); });
  wangFilters.addEventListener('click', wangEvent => { const wangButton = wangEvent.target.closest('[data-category]'); if(wangButton) wangSetFilter(wangButton.dataset.category); });
  wangPrevious.addEventListener('click', () => {wangState.page--; wangRender();});
  wangNext.addEventListener('click', () => {wangState.page++; wangRender();});
  (async () => {
    try {
      const wangCategories = await (wangEntity === 'templates' ? wangTemplates : wangAssets).categories();
      wangFilters.innerHTML = [{id:'',name:'全部'},...wangCategories].map(wangCategory => `<button type="button" class="wang-tpl-chip" data-category="${wangEscape(wangCategory.id)}">${wangEscape(wangCategory.name)}</button>`).join('');
      wangSetFilter(wangState.category);
    } catch (wangError) { wangGrid.textContent = wangError.message; }
  })();
})();
