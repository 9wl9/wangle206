/* 姓名：王乐 学号：24002120206 日期：2026-11-27 — 数据库作品列表与删除 */
(async()=>{
  const wangGrid=document.querySelector('[data-works-grid]');if(!wangGrid)return;
  const wangState={page:1,size:6,q:''};
  const wangStatus=document.querySelector('[data-works-status]');
  const wangLoad=async()=>{
    wangStatus.textContent='正在读取作品…';
    try{
      const wangData=await wangService(`/api/designs?${new URLSearchParams(wangState)}`);
      document.querySelector('[data-works-count]').textContent=`${wangData.total} 份作品`;
      wangGrid.innerHTML=wangData.items.length?wangData.items.map(wangItem=>`<article class="wang-library-card"><a href="editor.html?design=${encodeURIComponent(wangItem.id)}"><img src="images/photo-${wangEscapeHtml(String(wangItem.image||'1018').replace(/^photo-/, '').replace(/\.jpg$/,''))}.jpg" alt="${wangEscapeHtml(wangItem.title)}"><div><h2>${wangEscapeHtml(wangItem.title)}</h2><p>${wangEscapeHtml(wangItem.width)} × ${wangEscapeHtml(wangItem.height)} px</p></div></a><div class="wang-work-actions"><a href="editor.html?design=${encodeURIComponent(wangItem.id)}">继续编辑</a><button type="button" data-work-delete="${wangEscapeHtml(wangItem.id)}">删除</button></div></article>`).join(''):'<p class="wang-empty-state">还没有保存的作品。<a href="templates.html">挑选模板，开始创作</a></p>';
      const wangImages=[...wangGrid.querySelectorAll('img')];
      wangData.items.forEach((wangItem,wangIndex)=>{
        if(!Array.isArray(wangItem.canvas_json?.elements))return;
        wangDesign.render(wangItem.canvas_json).then(wangCanvas=>{
          if(!wangImages[wangIndex]?.isConnected)return;
          const wangPreview=document.createElement('canvas');
          const wangScale=Math.min(1,360/wangCanvas.width,360/wangCanvas.height);
          wangPreview.width=Math.max(1,Math.round(wangCanvas.width*wangScale));
          wangPreview.height=Math.max(1,Math.round(wangCanvas.height*wangScale));
          wangPreview.getContext('2d').drawImage(wangCanvas,0,0,wangPreview.width,wangPreview.height);
          wangImages[wangIndex].src=wangPreview.toDataURL('image/jpeg',.88);
        }).catch(()=>{});
      });
      const wangPages=Math.max(1,Math.ceil(wangData.total/wangState.size));
      if(wangState.page>wangPages){wangState.page=wangPages;return wangLoad();}
      document.querySelector('[data-works-page]').textContent=`第 ${wangState.page} / ${wangPages} 页`;
      document.querySelector('[data-works-prev]').disabled=wangState.page<=1;document.querySelector('[data-works-next]').disabled=wangState.page>=wangPages;
      wangStatus.textContent=window.wangLocalAccountMode?'作品按本地账号保存在此浏览器。':'作品按账号保存在服务器数据库中。';
    }catch(wangError){wangStatus.textContent=wangError.message;}
  };
  try{
    const wangUser=await wangGetCurrentUser();
    if(!wangUser){wangGrid.innerHTML='<p class="wang-empty-state">登录后查看你的作品。<a class="wang-btn" href="login.html?next=works.html">登录账号</a></p>';wangStatus.textContent='请登录后保存和恢复你的作品。';return;}
    document.querySelector('[data-works-search-form]').addEventListener('submit',wangEvent=>{wangEvent.preventDefault();wangState.q=document.querySelector('[data-works-search]').value.trim();wangState.page=1;wangLoad();});
    document.querySelector('[data-works-prev]').addEventListener('click',()=>{wangState.page--;wangLoad();});
    document.querySelector('[data-works-next]').addEventListener('click',()=>{wangState.page++;wangLoad();});
    wangGrid.addEventListener('click',async wangEvent=>{const wangButton=wangEvent.target.closest('[data-work-delete]');if(!wangButton||!confirm('确定删除此作品？'))return;try{await wangService(`/api/designs/${encodeURIComponent(wangButton.dataset.workDelete)}`,{method:'DELETE'});await wangLoad();}catch(wangError){wangStatus.textContent=wangError.message;}});
    await wangLoad();
  }catch(wangError){wangStatus.textContent=wangError.message;}
})();
