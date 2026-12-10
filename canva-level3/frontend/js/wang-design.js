/* 王乐 24002120206 2026-11-27 设计状态与图片 PDF 导出 */
(() => {
const wangClone=v=>JSON.parse(JSON.stringify(v));
const wangImage=v=>!v?'images/photo-1024.jpg':v.startsWith('data:')||v.startsWith('images/')?v:`images/${/^\d+$/.test(v)?`photo-${v}.jpg`:v}`;
const wangDefaults=()=>({width:1080,height:1350,title:'我的新设计',background:'#e7e4fa',image:'images/photo-1024.jpg',elements:[{id:'title',type:'text',x:100,y:850,width:870,height:210,text:'让创意发生',fontSize:86,color:'#ffffff',bold:true},{id:'subtitle',type:'text',x:105,y:1100,width:860,height:100,text:'点击文字，开始你的设计',fontSize:36,color:'#ffffff'}]});
function wangValidate(v){if(!v||!Array.isArray(v.elements))throw Error('设计数据格式错误');const d=wangClone(v);d.width=Math.max(100,Math.min(4096,Number(d.width)||1080));d.height=Math.max(100,Math.min(4096,Number(d.height)||1350));d.elements=d.elements.slice(0,100);return d;}
function wangDraftKey() {
  const wangAccountId = document.documentElement.dataset.wangUser;
  if (!wangAccountId) throw Error('请登录后读取和保存草稿');
  return `wangCurrentDesign:${wangAccountId}`;
}
const wangSave = wangValue => localStorage.setItem(wangDraftKey(), JSON.stringify(wangValidate(wangValue)));
const wangLoad = () => {
  try { return wangValidate(JSON.parse(localStorage.getItem(wangDraftKey()))); }
  catch { return wangDefaults(); }
};
async function wangLoadImage(wangSource) {
  const wangUrl = window.wangLocalAccountMode ? await wangOfflineImage(wangSource) : wangSource;
  return new Promise((wangResolve, wangReject) => {
    const wangImage = new Image();
    wangImage.onload = () => wangResolve(wangImage);
    wangImage.onerror = () => wangReject(Error('图片加载失败，请重新选择图片'));
    wangImage.src = wangUrl;
  });
}
function wangCover(c,i,x,y,w,h){const r=Math.max(w/i.width,h/i.height);c.drawImage(i,x+(w-i.width*r)/2,y+(h-i.height*r)/2,i.width*r,i.height*r);}
function wangLines(c,t,w){const a=[];for(const p of String(t).split('\n')){let s='';for(const k of p){if(s&&c.measureText(s+k).width>w){a.push(s);s='';}s+=k;}a.push(s);}return a;}
async function wangRender(wangValue, { maxSide: wangMaxSide = Infinity } = {}) {
  const wangDesign = wangValidate(wangValue);
  const wangCanvas = document.createElement('canvas');
  const wangScale = Math.min(1, wangMaxSide / Math.max(wangDesign.width, wangDesign.height));
  wangCanvas.width = Math.max(1, Math.round(wangDesign.width * wangScale));
  wangCanvas.height = Math.max(1, Math.round(wangDesign.height * wangScale));
  const wangContext = wangCanvas.getContext('2d');
  wangContext.scale(wangCanvas.width / wangDesign.width, wangCanvas.height / wangDesign.height);
  wangContext.fillStyle = wangDesign.background || '#ffffff';
  wangContext.fillRect(0, 0, wangDesign.width, wangDesign.height);
  if (wangDesign.image) {
    wangCover(wangContext, await wangLoadImage(wangDesign.image), 0, 0, wangDesign.width, wangDesign.height);
  }
  for (const wangElement of wangDesign.elements) {
    wangContext.fillStyle = wangElement.color || '#ffffff';
    if (wangElement.type === 'shape') {
      wangContext.fillRect(wangElement.x, wangElement.y, wangElement.width, wangElement.height);
    } else if (wangElement.type === 'image') {
      wangContext.save();
      wangContext.beginPath();
      wangContext.rect(wangElement.x, wangElement.y, wangElement.width, wangElement.height);
      wangContext.clip();
      wangCover(wangContext, await wangLoadImage(wangElement.src), wangElement.x, wangElement.y, wangElement.width, wangElement.height);
      wangContext.restore();
    } else {
      const wangFontSize = wangElement.fontSize || 48;
      wangContext.font = `${wangElement.italic ? 'italic ' : ''}${wangElement.bold ? '700 ' : '400 '}${wangFontSize}px "Microsoft YaHei", sans-serif`;
      wangContext.textBaseline = 'top';
      wangLines(wangContext, wangElement.text, wangElement.width).forEach((wangLine, wangIndex) => {
        wangContext.fillText(wangLine, wangElement.x, wangElement.y + wangIndex * wangFontSize * 1.25);
      });
    }
  }
  return wangCanvas;
}

function wangFromTemplate(wangTemplate) {
  const wangDesign = wangDefaults();
  const wangSizeText = String(wangTemplate.size || '');
  const wangSize = wangSizeText.match(/(\d{3,4})\s*[×xX]\s*(\d{3,4})/);
  if (wangSize) {
    wangDesign.width = Math.max(100, Math.min(4096, Number(wangSize[1])));
    wangDesign.height = Math.max(100, Math.min(4096, Number(wangSize[2])));
  } else if (/16\s*[:：]\s*9/.test(wangSizeText)) {
    wangDesign.width = 1920;
    wangDesign.height = 1080;
  } else if (/\bA4\b/i.test(wangSizeText)) {
    wangDesign.width = 1240;
    wangDesign.height = 1754;
  }
  wangDesign.title = wangTemplate.title;
  wangDesign.templateId = wangTemplate.id;
  wangDesign.image = wangImage(wangTemplate.image);
  const { width: wangWidth, height: wangHeight } = wangDesign;
  const wangTheme = wangTemplate.design;
  if (!wangTheme) {
    for (const wangElement of wangDesign.elements) {
      const wangScaleX = wangWidth / 1080;
      const wangScaleY = wangHeight / 1350;
      wangElement.x *= wangScaleX;
      wangElement.y *= wangScaleY;
      wangElement.width *= wangScaleX;
      wangElement.height *= wangScaleY;
      wangElement.fontSize *= Math.min(wangScaleX, wangScaleY);
    }
    wangDesign.elements[0].text = wangTemplate.title;
    wangDesign.elements[1].text = wangTemplate.subtitle || '从模板开始，自由创作';
    return wangDesign;
  }

  const wangAccent = /^#[\da-f]{6}$/i.test(wangTheme.accent) ? wangTheme.accent : '#252143';
  const wangInk = /^#[\da-f]{6}$/i.test(wangTheme.ink) ? wangTheme.ink : '#ffffff';
  const wangPanelHeight = Math.round(wangHeight * (wangWidth > wangHeight ? .40 : .33));
  const wangPanelY = wangTheme.style === 'top' ? 0 : wangTheme.style === 'band'
    ? Math.round((wangHeight - wangPanelHeight) / 2) : wangHeight - wangPanelHeight;
  const wangPad = Math.round(wangWidth * .075);
  const wangPanelWidth = wangTheme.style === 'band' ? wangWidth - wangPad : wangWidth;
  const wangPanelX = wangTheme.style === 'band' ? Math.round(wangPad / 2) : 0;
  const wangTextX = wangPanelX + wangPad;
  const wangTextWidth = wangPanelWidth - 2 * wangPad;
  const wangLabelSize = Math.round(Math.min(wangWidth, wangHeight) * .027);
  const wangTitleLength = Math.max(1, [...wangTemplate.title].length);
  const wangTitleSize = Math.round(Math.min(wangTextWidth * .97 / wangTitleLength, wangWidth * .086, wangPanelHeight * .29));
  const wangSubtitle = wangTemplate.subtitle || '从模板开始，自由创作';
  const wangSubtitleSize = Math.round(Math.min(wangTextWidth / Math.max(1, [...wangSubtitle].length), wangPanelHeight * .115));

  wangDesign.background = wangAccent;
  wangDesign.elements = [
    { id: 'template-panel', type: 'shape', x: wangPanelX, y: wangPanelY, width: wangPanelWidth, height: wangPanelHeight, color: wangAccent },
    { id: 'template-rule', type: 'shape', x: wangTextX, y: wangPanelY + wangPanelHeight * .12, width: wangTextWidth * .092, height: Math.max(3, wangPanelHeight * .012), color: wangInk },
    { id: 'title', type: 'text', x: wangTextX, y: wangPanelY + wangPanelHeight * .32, width: wangTextWidth, height: wangTitleSize * 1.3, text: wangTemplate.title, fontSize: wangTitleSize, color: wangInk, bold: true },
    { id: 'template-label', type: 'text', x: wangTextX, y: wangPanelY + wangPanelHeight * .18, width: wangTextWidth, height: wangLabelSize * 1.3, text: wangTemplate.categoryLabel, fontSize: wangLabelSize, color: wangInk },
    { id: 'subtitle', type: 'text', x: wangTextX, y: wangPanelY + wangPanelHeight * .73, width: wangTextWidth, height: wangSubtitleSize * 1.3, text: wangSubtitle, fontSize: wangSubtitleSize, color: wangInk },
  ];
  return wangDesign;
}

async function wangPreviewTemplate(wangImage, wangTemplate, wangMaxSide = 480) {
  if (!wangImage || !wangTemplate.design) return;
  try {
    const wangCanvas = await wangRender(wangFromTemplate(wangTemplate), { maxSide: wangMaxSide });
    if (!wangImage.isConnected) return;
    wangImage.src = wangCanvas.toDataURL('image/jpeg', .89);
    wangImage.classList.add('wang-template-preview');
  } catch {
    // Leave the base photo in place if a thumbnail cannot be drawn.
  }
}
function wangPdf(c){const jpg=atob(c.toDataURL('image/jpeg',.94).split(',')[1]),enc=new TextEncoder(),chunks=[],offsets=[0];let length=0;const add=v=>{const b=typeof v==='string'?enc.encode(v):v;chunks.push(b);length+=b.length;};const obj=(id,s)=>{offsets[id]=length;add(`${id} 0 obj\n${s}\nendobj\n`);};add('%PDF-1.4\n');const w=595.28,h=w*c.height/c.width;obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');obj(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);offsets[4]=length;add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);add(Uint8Array.from(jpg,k=>k.charCodeAt(0)));add('\nendstream\nendobj\n');const stream=`q\n${w} 0 0 ${h} 0 0 cm\n/Im0 Do\nQ\n`;obj(5,`<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream`);const start=length;add('xref\n0 6\n0000000000 65535 f \n');for(let i=1;i<=5;i++)add(`${String(offsets[i]).padStart(10,'0')} 00000 n \n`);add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);return new Blob(chunks,{type:'application/pdf'});}
async function wangDownload(d,f='png'){const c=await wangRender(d);let b;if(f==='pdf')b=wangPdf(c);else if(f==='svg')b=new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}"><image href="${c.toDataURL()}" width="100%" height="100%"/></svg>`],{type:'image/svg+xml'});else b=await new Promise(r=>c.toBlob(r,f==='jpg'?'image/jpeg':'image/png',.94));if(!b)throw Error('无法生成文件');const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=`${(d.title||'我的设计').replace(/[\\/:*?"<>|]/g,'_')}.${f}`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return b;}
window.wangDesign={clone:wangClone,default:wangDefaults,validate:wangValidate,save:wangSave,load:wangLoad,image:wangImage,render:wangRender,fromTemplate:wangFromTemplate,previewTemplate:wangPreviewTemplate,export:wangDownload};
})();
