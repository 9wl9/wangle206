/* 王乐 24002120206 2026-11-27 当前画布的 PNG JPG PDF SVG 导出 */
(async()=>{
if (window.wangLocalAccountMode) {
  await window.wangOfflineUserReady;
  if (!document.documentElement.dataset.wangUser) return;
}
const wangState=wangDesign.load(),wangQ=id=>document.getElementById(id);wangQ('wang-download-title').textContent=wangState.title;wangQ('wang-download-size').textContent=`画布尺寸 ${wangState.width} × ${wangState.height} px`;
const wangResumeId=sessionStorage.getItem(`wangReturnDesign:${document.documentElement.dataset.wangUser}`);if(wangResumeId)document.querySelector('.wang-download-main a').href=`editor.html?design=${encodeURIComponent(wangResumeId)}&resume=1`;
wangDesign.render(wangState).then(c=>{const i=document.createElement('img');i.src=c.toDataURL();i.alt='当前设计实际导出预览';wangQ('wang-download-preview').append(i);}).catch(e=>{wangQ('wang-download-status').textContent=e.message;});
try{const wangFormat=JSON.parse(localStorage.getItem('wangAppSettings')||'{}').exportFormat;const wangOption=[...document.querySelectorAll('[name=wang-format]')].find(wangNode=>wangNode.value===wangFormat);if(wangOption)wangOption.checked=true;}catch{}
wangQ('wang-download').onclick=async()=>{const b=wangQ('wang-download');try{b.disabled=true;b.textContent='正在生成…';const format=document.querySelector('[name=wang-format]:checked').value;await wangDesign.export(wangState,format);wangQ('wang-download-status').textContent=`已生成${format.toUpperCase()}文件，请在浏览器下载列表查看。`;}catch(e){wangQ('wang-download-status').textContent=e.message;}finally{b.disabled=false;b.textContent='下载作品';}};})();
