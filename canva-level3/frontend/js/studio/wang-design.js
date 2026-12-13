/* 王乐 24002120206 2026-11-27 设计状态、画布绘制和模板预览 */
(() => {
  const wangClone = (wangValue) => JSON.parse(JSON.stringify(wangValue));
  const wangImage = (wangValue) =>
    !wangValue
      ? 'images/photo-1024.jpg'
      : wangValue.startsWith('data:') || wangValue.startsWith('images/')
        ? wangValue
        : `images/${/^\d+$/.test(wangValue) ? `photo-${wangValue}.jpg` : wangValue}`;
  const wangDefaults = () => ({
    width: 1080,
    height: 1350,
    title: '我的新设计',
    background: '#e7e4fa',
    image: 'images/photo-1024.jpg',
    elements: [
      {
        id: 'title',
        type: 'text',
        x: 100,
        y: 850,
        width: 870,
        height: 210,
        text: '让创意发生',
        fontSize: 86,
        color: '#ffffff',
        bold: true,
      },
      {
        id: 'subtitle',
        type: 'text',
        x: 105,
        y: 1100,
        width: 860,
        height: 100,
        text: '点击文字，开始你的设计',
        fontSize: 36,
        color: '#ffffff',
      },
    ],
  });
  function wangValidate(wangValue) {
    if (!wangValue || !Array.isArray(wangValue.elements)) throw Error('设计数据格式错误');
    const wangState = wangClone(wangValue);
    wangState.width = Math.max(100, Math.min(4096, Number(wangState.width) || 1080));
    wangState.height = Math.max(100, Math.min(4096, Number(wangState.height) || 1350));
    wangState.elements = wangState.elements.slice(0, 100);
    return wangState;
  }
  function wangDraftKey() {
    const wangAccountId = document.documentElement.dataset.wangUser;
    if (!wangAccountId) throw Error('请登录后读取和保存草稿');
    return `wangCurrentDesign:${wangAccountId}`;
  }
  const wangSave = (wangValue) =>
    localStorage.setItem(wangDraftKey(), JSON.stringify(wangValidate(wangValue)));
  const wangLoad = () => {
    try {
      return wangValidate(JSON.parse(localStorage.getItem(wangDraftKey())));
    } catch {
      return wangDefaults();
    }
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
  // 图片等比铺满目标区域，沿中心裁掉超出边界的部分。
  function wangCover(wangContext, wangPhoto, wangX, wangY, wangWidth, wangHeight) {
    const wangScale = Math.max(wangWidth / wangPhoto.width, wangHeight / wangPhoto.height);
    const wangDrawWidth = wangPhoto.width * wangScale;
    const wangDrawHeight = wangPhoto.height * wangScale;
    wangContext.drawImage(
      wangPhoto,
      wangX + (wangWidth - wangDrawWidth) / 2,
      wangY + (wangHeight - wangDrawHeight) / 2,
      wangDrawWidth,
      wangDrawHeight
    );
  }

  function wangLines(wangContext, wangText, wangWidth) {
    const wangRows = [];
    for (const wangParagraph of String(wangText).split('\n')) {
      let wangLine = '';
      for (const wangCharacter of wangParagraph) {
        if (wangLine && wangContext.measureText(wangLine + wangCharacter).width > wangWidth) {
          wangRows.push(wangLine);
          wangLine = '';
        }
        wangLine += wangCharacter;
      }
      wangRows.push(wangLine);
    }
    return wangRows;
  }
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
      wangCover(
        wangContext,
        await wangLoadImage(wangDesign.image),
        0,
        0,
        wangDesign.width,
        wangDesign.height
      );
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
        wangCover(
          wangContext,
          await wangLoadImage(wangElement.src),
          wangElement.x,
          wangElement.y,
          wangElement.width,
          wangElement.height
        );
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
    const wangPanelHeight = Math.round(wangHeight * (wangWidth > wangHeight ? 0.4 : 0.33));
    const wangPanelY =
      wangTheme.style === 'top'
        ? 0
        : wangTheme.style === 'band'
          ? Math.round((wangHeight - wangPanelHeight) / 2)
          : wangHeight - wangPanelHeight;
    const wangPad = Math.round(wangWidth * 0.075);
    const wangPanelWidth = wangTheme.style === 'band' ? wangWidth - wangPad : wangWidth;
    const wangPanelX = wangTheme.style === 'band' ? Math.round(wangPad / 2) : 0;
    const wangTextX = wangPanelX + wangPad;
    const wangTextWidth = wangPanelWidth - 2 * wangPad;
    const wangLabelSize = Math.round(Math.min(wangWidth, wangHeight) * 0.027);
    const wangTitleLength = Math.max(1, [...wangTemplate.title].length);
    const wangTitleSize = Math.round(
      Math.min((wangTextWidth * 0.97) / wangTitleLength, wangWidth * 0.086, wangPanelHeight * 0.29)
    );
    const wangSubtitle = wangTemplate.subtitle || '从模板开始，自由创作';
    const wangSubtitleSize = Math.round(
      Math.min(wangTextWidth / Math.max(1, [...wangSubtitle].length), wangPanelHeight * 0.115)
    );

    wangDesign.background = wangAccent;
    wangDesign.elements = [
      {
        id: 'template-panel',
        type: 'shape',
        x: wangPanelX,
        y: wangPanelY,
        width: wangPanelWidth,
        height: wangPanelHeight,
        color: wangAccent,
      },
      {
        id: 'template-rule',
        type: 'shape',
        x: wangTextX,
        y: wangPanelY + wangPanelHeight * 0.12,
        width: wangTextWidth * 0.092,
        height: Math.max(3, wangPanelHeight * 0.012),
        color: wangInk,
      },
      {
        id: 'title',
        type: 'text',
        x: wangTextX,
        y: wangPanelY + wangPanelHeight * 0.32,
        width: wangTextWidth,
        height: wangTitleSize * 1.3,
        text: wangTemplate.title,
        fontSize: wangTitleSize,
        color: wangInk,
        bold: true,
      },
      {
        id: 'template-label',
        type: 'text',
        x: wangTextX,
        y: wangPanelY + wangPanelHeight * 0.18,
        width: wangTextWidth,
        height: wangLabelSize * 1.3,
        text: wangTemplate.categoryLabel,
        fontSize: wangLabelSize,
        color: wangInk,
      },
      {
        id: 'subtitle',
        type: 'text',
        x: wangTextX,
        y: wangPanelY + wangPanelHeight * 0.73,
        width: wangTextWidth,
        height: wangSubtitleSize * 1.3,
        text: wangSubtitle,
        fontSize: wangSubtitleSize,
        color: wangInk,
      },
    ];
    return wangDesign;
  }

  async function wangPreviewTemplate(wangImage, wangTemplate, wangMaxSide = 480) {
    if (!wangImage || !wangTemplate.design) return;
    try {
      const wangCanvas = await wangRender(wangFromTemplate(wangTemplate), { maxSide: wangMaxSide });
      if (!wangImage.isConnected) return;
      wangImage.src = wangCanvas.toDataURL('image/jpeg', 0.89);
      wangImage.classList.add('wang-template-preview');
    } catch {
      // 缩略图绘制失败时保留原图。
    }
  }
  window.wangDesign = {
    clone: wangClone,
    default: wangDefaults,
    validate: wangValidate,
    save: wangSave,
    load: wangLoad,
    image: wangImage,
    render: wangRender,
    fromTemplate: wangFromTemplate,
    previewTemplate: wangPreviewTemplate,
  };
})();
