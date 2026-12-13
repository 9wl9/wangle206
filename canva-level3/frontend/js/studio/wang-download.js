/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 画布文件编码与下载 */
(() => {
  // PDF 使用完整画布的 JPEG 数据，交叉引用偏移量按二进制字节数计算。
  function wangPdf(wangCanvas) {
    const wangJpeg = atob(wangCanvas.toDataURL('image/jpeg', 0.94).split(',')[1]),
      wangEncoder = new TextEncoder(),
      wangChunks = [],
      wangOffsets = [0];
    let wangLength = 0;
    const wangAppend = (wangValue) => {
      const wangBytes = typeof wangValue === 'string' ? wangEncoder.encode(wangValue) : wangValue;
      wangChunks.push(wangBytes);
      wangLength += wangBytes.length;
    };
    const wangObject = (wangId, wangContent) => {
      wangOffsets[wangId] = wangLength;
      wangAppend(`${wangId} 0 obj\n${wangContent}\nendobj\n`);
    };
    wangAppend('%PDF-1.4\n');
    const wangWidth = 595.28,
      wangHeight = (wangWidth * wangCanvas.height) / wangCanvas.width;
    wangObject(1, '<< /Type /Catalog /Pages 2 0 R >>');
    wangObject(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    wangObject(
      3,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wangWidth} ${wangHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
    );
    wangOffsets[4] = wangLength;
    wangAppend(
      `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${wangCanvas.width} /Height ${wangCanvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${wangJpeg.length} >>\nstream\n`
    );
    wangAppend(Uint8Array.from(wangJpeg, (wangByte) => wangByte.charCodeAt(0)));
    wangAppend('\nendstream\nendobj\n');
    const wangCommands = `q\n${wangWidth} 0 0 ${wangHeight} 0 0 cm\n/Im0 Do\nQ\n`;
    wangObject(
      5,
      `<< /Length ${wangEncoder.encode(wangCommands).length} >>\nstream\n${wangCommands}endstream`
    );
    const wangCrossRef = wangLength;
    wangAppend('xref\n0 6\n0000000000 65535 f \n');
    for (let wangIndex = 1; wangIndex <= 5; wangIndex++)
      wangAppend(`${String(wangOffsets[wangIndex]).padStart(10, '0')} 00000 n \n`);
    wangAppend(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${wangCrossRef}\n%%EOF`);
    return new Blob(wangChunks, { type: 'application/pdf' });
  }

  async function wangDownload(wangState, wangFormat = 'png') {
    const wangCanvas = await wangDesign.render(wangState);
    let wangBlob;
    if (wangFormat === 'pdf') wangBlob = wangPdf(wangCanvas);
    else if (wangFormat === 'svg')
      wangBlob = new Blob(
        [
          `<svg xmlns="http://www.w3.org/2000/svg" width="${wangCanvas.width}" height="${wangCanvas.height}"><image href="${wangCanvas.toDataURL()}" width="100%" height="100%"/></svg>`,
        ],
        { type: 'image/svg+xml' }
      );
    else
      wangBlob = await new Promise((wangResolve) =>
        wangCanvas.toBlob(wangResolve, wangFormat === 'jpg' ? 'image/jpeg' : 'image/png', 0.94)
      );
    if (!wangBlob) throw Error('无法生成文件');
    const wangUrl = URL.createObjectURL(wangBlob),
      wangLink = document.createElement('a');
    wangLink.href = wangUrl;
    wangLink.download = `${(wangState.title || '我的设计').replace(/[\\/:*?"<>|]/g, '_')}.${wangFormat}`;
    wangLink.click();
    setTimeout(() => URL.revokeObjectURL(wangUrl), 1000);
    return wangBlob;
  }
  wangDesign.export = wangDownload;
})();
