/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 首页、模板库与素材库共用卡片 */
(() => {
  function wangPhoto(wangItem) {
    return 'images/photo-' + encodeURIComponent(wangItem.image) + '.jpg';
  }

  function wangDetail(wangItem) {
    return 'detail.html?id=' + encodeURIComponent(wangItem.id);
  }

  function wangText(wangTag, wangValue) {
    const wangNode = document.createElement(wangTag);
    wangNode.textContent = wangValue || '';
    return wangNode;
  }

  function wangCard(wangItem, { home: wangHome = false, asset: wangAsset = false } = {}) {
    const wangLink = document.createElement('a');
    wangLink.className = 'wang-library-card';
    wangLink.href = wangAsset
      ? 'editor.html?img=photo-' + encodeURIComponent(wangItem.image) + '.jpg'
      : wangDetail(wangItem);

    const wangTitle = wangItem.title || wangItem.name;
    const wangImage = document.createElement('img');
    wangImage.alt = wangItem.alt || wangTitle;
    wangImage.loading = 'lazy';
    wangImage.decoding = 'async';
    wangImage.src = wangPhoto(wangItem);

    const wangBody = document.createElement('div');
    wangBody.append(
      wangText('small', wangItem.categoryLabel || wangItem.category),
      wangText(wangHome ? 'h3' : 'h2', wangTitle),
      wangText('p', wangItem.subtitle || (wangHome ? '' : '用于你的下一份设计'))
    );
    wangLink.append(wangImage, wangBody);
    return wangLink;
  }

  window.wangCatalogCard = { create: wangCard, photo: wangPhoto, detail: wangDetail };
})();
