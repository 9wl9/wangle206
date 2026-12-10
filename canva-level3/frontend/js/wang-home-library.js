/* 姓名：王乐 学号：24002120206 日期：2026-12-09 — 首页已发布模板 */
(() => {
  const wangRoot = document.querySelector('[data-home-library]');
  if (!wangRoot) return;
  const wangStatus = document.querySelector('[data-home-library-status]');
  const wangRefresh = document.querySelector('[data-home-library-refresh]');
  let wangLoading = false;

  function wangCard(wangItem) {
    const wangLink = document.createElement('a');
    wangLink.className = 'wang-library-card';
    wangLink.href = `detail.html?id=${encodeURIComponent(wangItem.id)}`;
    const wangImage = document.createElement('img');
    wangImage.src = `images/photo-${encodeURIComponent(wangItem.image)}.jpg`;
    wangImage.alt = wangItem.alt || wangItem.title;
    wangImage.loading = 'lazy';
    const wangBody = document.createElement('div');
    for (const [wangTag, wangValue] of [['small', wangItem.categoryLabel], ['h3', wangItem.title], ['p', wangItem.subtitle]]) {
      const wangNode = document.createElement(wangTag);
      wangNode.textContent = wangValue || '';
      wangBody.append(wangNode);
    }
    wangLink.append(wangImage, wangBody);
    return wangLink;
  }

  async function wangLoad() {
    if (wangLoading) return;
    wangLoading = true;
    wangRefresh.disabled = true;
    wangRoot.setAttribute('aria-busy', 'true');
    wangStatus.textContent = '正在读取精选模板…';
    const wangAbort = new AbortController();
    const wangTimeout = setTimeout(() => wangAbort.abort(), 12000);
    try {
      const wangData = await wangService('/api/templates?size=4&sort=newest', {signal:wangAbort.signal});
      if (!Array.isArray(wangData.items)) throw new Error('模板数据暂时不可用，请稍后重试。');
      wangRoot.replaceChildren(...wangData.items.map(wangCard));
      if (!wangData.items.length) {
        const wangEmpty = document.createElement('p');
        wangEmpty.textContent = '暂时没有精选模板，先从空白设计开始吧。';
        wangRoot.append(wangEmpty);
      }
      wangStatus.textContent = wangData.items.length ? '精选模板已更新' : '暂无已发布模板';
    } catch (wangError) {
      // Failed refreshes must not leave stale or withdrawn content visible.
      wangRoot.replaceChildren();
      const wangMessage = document.createElement('p');
      wangMessage.textContent = wangError.name === 'AbortError' ? '读取超时，请刷新重试。' : '暂时无法读取模板，请刷新重试。';
      wangRoot.append(wangMessage);
      wangStatus.textContent = '模板暂不可用，其他设计工具仍可使用。';
    } finally {
      clearTimeout(wangTimeout);
      wangLoading = false;
      wangRefresh.disabled = false;
      wangRoot.setAttribute('aria-busy', 'false');
    }
  }
  wangRefresh.addEventListener('click', wangLoad);
  wangLoad();
})();
