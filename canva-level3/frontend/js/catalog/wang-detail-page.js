/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 加载模板详情与本地收藏 */
(() => {
  const wangRoot = document.querySelector('[data-template-detail]');
  const wangId = new URLSearchParams(location.search).get('id');

  function wangNotice(wangTitle, wangDescription, wangBack) {
    const wangHeading = document.createElement('h1');
    const wangText = document.createElement('p');
    const wangLink = document.createElement('a');
    wangHeading.textContent = wangTitle;
    wangText.textContent = wangDescription;
    wangLink.textContent = wangBack;
    wangLink.href = 'templates.html';
    wangLink.className = 'wang-btn';
    wangRoot.replaceChildren(wangHeading, wangText, wangLink);
  }

  function wangReadFavorites() {
    try {
      const wangValue = JSON.parse(localStorage.getItem('wangFavorites'));
      return Array.isArray(wangValue) ? wangValue : [];
    } catch {
      return [];
    }
  }

  function wangBindFavorite() {
    const wangButton = wangRoot.querySelector('[data-detail-fav]');
    const wangStatus = wangRoot.querySelector('[data-detail-status]');
    function wangUpdate(wangActive) {
      wangButton.textContent = wangActive ? '已收藏 · 点击取消' : '收藏模板';
      wangButton.setAttribute('aria-pressed', String(wangActive));
    }
    wangUpdate(wangReadFavorites().includes(wangId));
    wangButton.addEventListener('click', () => {
      const wangItems = new Set(wangReadFavorites());
      if (wangItems.has(wangId)) wangItems.delete(wangId);
      else wangItems.add(wangId);
      try {
        localStorage.setItem('wangFavorites', JSON.stringify([...wangItems]));
        wangUpdate(wangItems.has(wangId));
        wangStatus.textContent = '收藏已保存在此浏览器。';
      } catch {
        wangStatus.textContent = '无法保存收藏，请检查浏览器的存储权限。';
      }
    });
  }

  async function wangLoadDetail() {
    if (!wangId) return wangNotice('请选择一个模板', '从模板库进入即可查看完整介绍。', '浏览模板');
    try {
      const wangItem = await wangTemplates.get(wangId);
      const wangFields = {
        ...wangItem,
        kicker: wangItem.kicker || wangItem.categoryLabel,
        categoryLabel: wangItem.categoryLabel || wangItem.category,
        summary: wangItem.summary || '根据场景替换文字、图片和品牌配色。',
      };
      const wangContent = document.getElementById('wang-detail-template').content.cloneNode(true);
      for (const wangNode of wangContent.querySelectorAll('[data-field]')) {
        wangNode.textContent = wangFields[wangNode.dataset.field] || '';
      }
      const wangImage = wangContent.querySelector('img');
      wangImage.src = wangDesign.image(wangItem.image);
      wangImage.alt = wangItem.alt || wangItem.title;
      wangContent.querySelector('[data-use-template]').href = 'editor.html?id=' + encodeURIComponent(wangId);
      document.title = wangItem.title + ' · 可画模板';
      wangRoot.replaceChildren(wangContent);
      wangDesign.previewTemplate(wangImage, wangItem, 960);
      wangBindFavorite();
    } catch (wangError) {
      wangNotice('模板暂不可用', wangError.message, '返回模板库');
    }
  }
  wangLoadDetail();
})();
