/* 姓名：王乐 学号：24002120206 日期：2026-11-27 — URL id 模板详情 */
(async () => {
  const wangRoot = document.querySelector('[data-template-detail]');
  if (!wangRoot) return;
  const wangId = new URLSearchParams(location.search).get('id');
  if (!wangId) {wangRoot.innerHTML='<h1>请选择一个模板</h1><p>从模板库进入即可查看完整介绍。</p><a class="wang-btn" href="templates.html">浏览模板</a>'; return;}
  try {
    const wangItem = await wangTemplates.get(wangId);
    document.title = `${wangItem.title} · 可画模板`;
    const wangSafe = wangEscapeHtml;
    wangRoot.innerHTML = `<div class="wang-detail-layout"><img class="wang-detail-image" src="images/photo-${wangSafe(wangItem.image)}.jpg" alt="${wangSafe(wangItem.alt)}"><article><p class="wang-eyebrow">${wangSafe(wangItem.kicker || wangItem.categoryLabel)}</p><h1>${wangSafe(wangItem.title)}</h1><p class="wang-detail-subtitle">${wangSafe(wangItem.subtitle)}</p><p>${wangSafe(wangItem.summary || '根据场景替换文字、图片和品牌配色。')}</p><dl class="wang-detail-spec"><dt>适用类别</dt><dd>${wangSafe(wangItem.categoryLabel || wangItem.category)}</dd><dt>建议尺寸</dt><dd>${wangSafe(wangItem.size)}</dd></dl><h2>如何使用</h2><p>${wangSafe(wangItem.guide)}</p><p>${wangSafe(wangItem.use)}</p><a class="wang-btn" href="editor.html?id=${encodeURIComponent(wangItem.id)}">使用此模板</a><button type="button" class="wang-btn-outline" data-detail-fav>收藏模板</button><p data-detail-status role="status"></p></article></div>`;
    window.wangDesign?.previewTemplate(wangRoot.querySelector('.wang-detail-image'), wangItem, 960);
    const wangButton = wangRoot.querySelector('[data-detail-fav]');
    let wangFavorites;
    try { wangFavorites=JSON.parse(localStorage.getItem('wangFavorites') || '[]'); } catch { wangFavorites=[]; }
    const wangUpdate = () => {const wangActive=wangFavorites.includes(wangId); wangButton.textContent=wangActive?'已收藏 · 点击取消':'收藏模板'; wangButton.setAttribute('aria-pressed',String(wangActive));};
    wangUpdate();
    wangButton.addEventListener('click',()=>{wangFavorites=wangFavorites.includes(wangId)?wangFavorites.filter(wangValue=>wangValue!==wangId):[...wangFavorites,wangId];localStorage.setItem('wangFavorites',JSON.stringify(wangFavorites));wangUpdate();wangRoot.querySelector('[data-detail-status]').textContent='收藏已保存在此浏览器。';});
  } catch(wangError) {wangRoot.innerHTML=`<h1>模板暂不可用</h1><p role="alert">${wangEscapeHtml(wangError.message)}</p><a class="wang-btn" href="templates.html">返回模板库</a>`;}
})();
