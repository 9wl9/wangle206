/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 作品检索、缩略图和删除 */
(() => {
  const wangGrid = document.querySelector('[data-works-grid]');
  const wangStatus = document.querySelector('[data-works-status]');
  const wangCount = document.querySelector('[data-works-count]');
  const wangPage = document.querySelector('[data-works-page]');
  const wangPrevious = document.querySelector('[data-works-prev]');
  const wangNext = document.querySelector('[data-works-next]');
  const wangTemplate = document.getElementById('wang-work-template');
  const wangState = { page: 1, size: 6, q: '' };
  let wangRequest;

  // 按缩略图尺寸绘制，避免一页同时创建六张原尺寸画布。
  async function wangPreview(wangImage, wangDesignData) {
    if (!Array.isArray(wangDesignData?.elements)) return;
    try {
      const wangCanvas = await wangDesign.render(wangDesignData, { maxSide: 360 });
      if (wangImage.isConnected) wangImage.src = wangCanvas.toDataURL('image/jpeg', 0.88);
    } catch {
      // 旧作品缺少图层时保留基础封面，仍能进入编辑器。
    }
  }

  function wangCard(wangItem) {
    const wangContent = wangTemplate.content.cloneNode(true);
    const wangImage = wangContent.querySelector('img');
    for (const wangLink of wangContent.querySelectorAll('a')) {
      wangLink.href = 'editor.html?design=' + encodeURIComponent(wangItem.id);
    }
    wangImage.src = wangDesign.image(wangItem.image);
    wangImage.alt = wangItem.title;
    wangContent.querySelector('h2').textContent = wangItem.title;
    wangContent.querySelector('p').textContent = wangItem.width + ' × ' + wangItem.height + ' px';
    wangContent.querySelector('[data-work-delete]').dataset.workDelete = wangItem.id;
    wangPreview(wangImage, wangItem.canvas_json);
    return wangContent;
  }

  async function wangLoad() {
    wangRequest?.abort();
    wangRequest = new AbortController();
    const wangSignal = wangRequest.signal;
    wangPrevious.disabled = wangNext.disabled = true;
    wangStatus.textContent = '正在读取作品…';
    try {
      const wangData = await wangService('/api/designs?' + new URLSearchParams(wangState), {
        signal: wangSignal,
      });
      if (wangSignal.aborted) return;
      const wangPages = Math.max(1, Math.ceil(wangData.total / wangState.size));
      if (wangState.page > wangPages) {
        wangState.page = wangPages;
        return wangLoad();
      }
      wangCount.textContent = wangData.total + ' 份作品';
      if (wangData.items.length) {
        wangGrid.replaceChildren(...wangData.items.map(wangCard));
      } else {
        wangGrid.innerHTML =
          '<p class="wang-empty-state">还没有保存的作品。<a href="templates.html">挑选模板，开始创作</a></p>';
      }
      wangPage.textContent = '第 ' + wangState.page + ' / ' + wangPages + ' 页';
      wangPrevious.disabled = wangState.page <= 1;
      wangNext.disabled = wangState.page >= wangPages;
      wangStatus.textContent = window.wangLocalAccountMode
        ? '作品按本地账号保存在此浏览器。'
        : '作品按账号保存在服务器数据库中。';
    } catch (wangError) {
      if (!wangSignal.aborted) wangStatus.textContent = wangError.message;
    }
  }

  document.querySelector('[data-works-search-form]').addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    wangState.q = document.querySelector('[data-works-search]').value.trim();
    wangState.page = 1;
    wangLoad();
  });
  wangPrevious.addEventListener('click', () => {
    wangState.page--;
    wangLoad();
  });
  wangNext.addEventListener('click', () => {
    wangState.page++;
    wangLoad();
  });
  wangGrid.addEventListener('click', async (wangEvent) => {
    const wangButton = wangEvent.target.closest('[data-work-delete]');
    if (!wangButton || !confirm('确定删除此作品？')) return;
    wangButton.disabled = true;
    try {
      await wangService('/api/designs/' + encodeURIComponent(wangButton.dataset.workDelete), {
        method: 'DELETE',
      });
      await wangLoad();
    } catch (wangError) {
      wangStatus.textContent = wangError.message;
    } finally {
      wangButton.disabled = false;
    }
  });
  wangLoad();
})();
