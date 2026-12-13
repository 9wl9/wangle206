/* 王乐 24002120206 2026-12-02 模板画布、选中编辑、撤销重做与草稿 */
(async () => {
  if (window.wangLocalAccountMode) {
    await window.wangOfflineUserReady;
    if (!document.documentElement.dataset.wangUser) return;
  }
  const wangD = window.wangDesign,
    wangQ = (id) => document.getElementById(id),
    wangCanvas = wangQ('wang-design-canvas');
  const wangTextValue = wangQ('wang-text-value'),
    wangTextLayer = wangQ('wang-text-layer');
  wangTextValue.disabled = wangTextLayer.disabled = true;
  let wangState = wangD.load(),
    wangSelected = null,
    wangUndo = [],
    wangRedo = [],
    wangDrag = null,
    wangDesignId = null;
  let wangTextBefore = null;
  let wangReady = false;
  const wangStatus = (t) => {
    wangQ('wang-editor-status').textContent = t;
  };
  const wangSnapshot = () => JSON.stringify(wangState);
  const wangGetElement = (wangId) => wangState.elements.find((wangItem) => wangItem.id === wangId);
  const wangGetLayer = (wangId) => wangCanvas.querySelector(`[data-element="${CSS.escape(wangId)}"]`);

  function wangShowSaveFeedback() {
    try {
      return JSON.parse(localStorage.getItem('wangAppSettings') || '{}')?.saveFeedback !== false;
    } catch {
      return true;
    }
  }

  function wangHistoryButtons() {
    wangQ('wang-undo').disabled = !wangUndo.length && wangTextBefore === null;
    wangQ('wang-redo').disabled = !wangRedo.length || wangTextBefore !== null;
  }

  function wangCommit(wangPrevious, wangRepaint = true) {
    if (wangPrevious === wangSnapshot()) {
      wangHistoryButtons();
      return;
    }
    wangUndo.push(wangPrevious);
    if (wangUndo.length > 50) wangUndo.shift();
    wangRedo = [];
    try {
      wangD.save(wangState);
      wangStatus(wangShowSaveFeedback() ? '更改已保存到本机草稿' : '');
    } catch {
      wangStatus('本机草稿无法写入，请保存到账号或导出');
    }
    if (wangRepaint) wangRender();
    else wangHistoryButtons();
  }

  function wangFinishTextEdit() {
    const wangPrevious = wangTextBefore;
    wangTextBefore = null;
    if (wangPrevious !== null) wangCommit(wangPrevious, false);
  }

  function wangChange(wangAction) {
    if (!wangReady) return;
    wangFinishTextEdit();
    const wangPrevious = wangSnapshot();
    wangAction();
    wangCommit(wangPrevious);
  }

  function wangRenderTextPicker() {
    const wangTextItems = wangState.elements.filter((wangItem) => wangItem.type === 'text');
    const wangLabelNames = { title: '主标题', subtitle: '副标题', 'template-label': '分类文字' };
    const wangOptions = wangTextItems.map((wangItem, wangIndex) => {
      const wangLabel = Object.hasOwn(wangLabelNames, wangItem.id)
        ? wangLabelNames[wangItem.id]
        : `文字 ${wangIndex + 1}`;
      const wangPreview = String(wangItem.text || '')
        .trim()
        .slice(0, 18);
      return new Option(wangPreview ? `${wangLabel} · ${wangPreview}` : wangLabel, wangItem.id);
    });
    if (!wangOptions.length) wangOptions.push(new Option('请添加一段文字', ''));
    else if (wangGetElement(wangSelected)?.type !== 'text')
      wangOptions.unshift(new Option('选择要编辑的文字', ''));
    wangTextLayer.replaceChildren(...wangOptions);
    wangTextLayer.value = wangGetElement(wangSelected)?.type === 'text' ? wangSelected : '';
    wangTextLayer.disabled = !wangReady || !wangTextItems.length;
  }
  function wangRender() {
    const stage = wangCanvas.parentElement;
    const scale = Math.max(
      0.001,
      Math.min((stage.clientWidth - 20) / wangState.width, (stage.clientHeight - 20) / wangState.height)
    );
    wangCanvas.style.width = `${wangState.width * scale}px`;
    wangCanvas.style.height = `${wangState.height * scale}px`;
    wangCanvas.style.backgroundColor = wangState.background;
    wangCanvas.style.backgroundImage = wangState.image ? `url("${wangState.image}")` : 'none';
    wangCanvas.style.backgroundSize = 'cover';
    wangCanvas.style.backgroundPosition = 'center';
    wangCanvas.replaceChildren();
    for (const wangItem of wangState.elements) {
      const wangLayer = document.createElement('div');
      wangLayer.className = `wang-design-element${wangSelected === wangItem.id ? ' wang-selected' : ''}`;
      wangLayer.dataset.element = wangItem.id;
      wangLayer.tabIndex = 0;
      wangLayer.setAttribute('role', 'button');
      Object.assign(wangLayer.style, {
        left: `${wangItem.x * scale}px`,
        top: `${wangItem.y * scale}px`,
        width: `${wangItem.width * scale}px`,
        minHeight: `${(wangItem.height || 60) * scale}px`,
        fontSize: `${(wangItem.fontSize || 48) * scale}px`,
        fontWeight: wangItem.bold ? '700' : '400',
        fontStyle: wangItem.italic ? 'italic' : 'normal',
        color: wangItem.color || '#ffffff',
      });
      if (wangItem.type === 'shape') {
        wangLayer.setAttribute('aria-label', '编辑色块');
        wangLayer.style.height = `${wangItem.height * scale}px`;
        wangLayer.style.backgroundColor = wangItem.color;
      } else if (wangItem.type === 'image') {
        wangLayer.setAttribute('aria-label', '选择图片');
        wangLayer.style.height = `${wangItem.height * scale}px`;
        const wangImage = document.createElement('img');
        wangImage.src = wangItem.src;
        wangImage.alt = '';
        wangLayer.append(wangImage);
      } else {
        wangLayer.textContent = wangItem.text;
        wangLayer.setAttribute('aria-label', `编辑文字 ${wangItem.text || ''}`);
      }
      wangCanvas.append(wangLayer);
    }
    wangQ('wang-design-title').value = wangState.title;
    wangQ('wang-canvas-width').value = wangState.width;
    wangQ('wang-canvas-height').value = wangState.height;
    wangQ('wang-background-color').value = wangState.background;
    wangHistoryButtons();
    wangRenderTextPicker();
    const wangItem = wangGetElement(wangSelected);
    const wangIsText = wangItem?.type === 'text';
    wangTextValue.disabled = !wangIsText;
    const wangValue = wangIsText ? wangItem.text : '';
    if (wangTextValue.value !== wangValue) wangTextValue.value = wangValue;
    if (wangIsText) {
      wangQ('wang-text-size').value = wangItem.fontSize;
      wangQ('wang-text-color').value = wangItem.color;
      wangQ('wang-text-bold').checked = !!wangItem.bold;
      wangQ('wang-text-italic').checked = !!wangItem.italic;
    }
    if (wangItem?.type === 'shape') wangQ('wang-shape-color').value = wangItem.color;
  }

  function wangOpenTools(wangItem, wangFocus = false) {
    if (document.activeElement === wangTextValue) wangTextValue.blur();
    wangFinishTextEdit();
    wangSelected = wangItem?.id || null;
    wangPanel(wangItem?.type === 'text' ? 'text' : wangItem?.type === 'shape' ? 'shape' : 'image');
    wangRender();
    if (wangFocus && wangItem?.type === 'text') wangTextValue.focus();
  }

  wangCanvas.addEventListener('pointerdown', (wangEvent) => {
    if (!wangReady || wangDrag || wangEvent.button !== 0) return;
    wangEvent.preventDefault();
    if (document.activeElement === wangTextValue) wangTextValue.blur();
    wangFinishTextEdit();
    const wangLayer = wangEvent.target.closest('[data-element]');
    const wangItem = wangGetElement(wangLayer?.dataset.element);
    wangDrag = {
      id: wangItem?.id || null,
      pointerId: wangEvent.pointerId,
      startX: wangEvent.clientX,
      startY: wangEvent.clientY,
      x: wangItem?.x,
      y: wangItem?.y,
      before: wangSnapshot(),
      moved: false,
    };
    wangCanvas.setPointerCapture(wangEvent.pointerId);
  });

  wangCanvas.addEventListener('pointermove', (wangEvent) => {
    if (!wangDrag || wangEvent.pointerId !== wangDrag.pointerId) return;
    const wangDx = wangEvent.clientX - wangDrag.startX;
    const wangDy = wangEvent.clientY - wangDrag.startY;
    if (!wangDrag.moved && Math.hypot(wangDx, wangDy) < 5) return;
    wangDrag.moved = true;
    if (!wangDrag.id) return;
    const wangItem = wangGetElement(wangDrag.id);
    if (!wangItem) return;
    const wangScale = wangCanvas.getBoundingClientRect().width / wangState.width;
    if (!wangScale) return;
    wangItem.x = Math.round(
      Math.max(0, Math.min(wangState.width - wangItem.width, wangDrag.x + wangDx / wangScale))
    );
    wangItem.y = Math.round(Math.max(0, Math.min(wangState.height - 20, wangDrag.y + wangDy / wangScale)));
    const wangLayer = wangGetLayer(wangDrag.id);
    if (wangLayer) {
      wangLayer.style.left = `${wangItem.x * wangScale}px`;
      wangLayer.style.top = `${wangItem.y * wangScale}px`;
    }
  });

  function wangEndDrag(wangEvent) {
    if (!wangDrag || wangEvent.pointerId !== wangDrag.pointerId) return;
    const wangEnded = wangDrag;
    wangDrag = null;
    const wangItem = wangGetElement(wangEnded.id);
    if (wangEnded.moved && wangItem) {
      wangOpenTools(wangItem);
      wangCommit(wangEnded.before, false);
    } else if (!wangEnded.moved && wangEvent.type === 'pointerup') {
      wangOpenTools(wangItem, true);
    }
  }
  for (const wangEventName of ['pointerup', 'pointercancel', 'lostpointercapture'])
    wangCanvas.addEventListener(wangEventName, wangEndDrag);
  wangCanvas.addEventListener('keydown', (wangEvent) => {
    const wangId = wangEvent.target.dataset.element;
    if (!wangReady || !wangId || !['Enter', ' '].includes(wangEvent.key)) return;
    wangEvent.preventDefault();
    wangOpenTools(wangGetElement(wangId), true);
  });

  function wangUpdateText() {
    const wangItem = wangGetElement(wangSelected);
    if (!wangReady || wangItem?.type !== 'text' || wangTextValue.value === wangItem.text) return;
    wangTextBefore ??= wangSnapshot();
    wangItem.text = wangTextValue.value;
    const wangLayer = wangGetLayer(wangSelected);
    if (wangLayer) {
      wangLayer.textContent = wangItem.text;
      wangLayer.setAttribute('aria-label', `编辑文字 ${wangItem.text}`);
    }
    wangHistoryButtons();
  }
  wangTextValue.addEventListener('input', wangUpdateText);
  wangTextValue.addEventListener('change', () => {
    wangUpdateText();
    wangFinishTextEdit();
    wangRenderTextPicker();
  });
  wangTextValue.addEventListener('blur', wangFinishTextEdit);
  window.addEventListener('pagehide', wangFinishTextEdit);
  wangTextLayer.addEventListener('change', () => {
    if (wangReady && wangTextLayer.value) wangOpenTools(wangGetElement(wangTextLayer.value), true);
  });

  function wangPanel(name) {
    document
      .querySelectorAll('[data-panel]')
      .forEach((b) => b.setAttribute('aria-selected', String(b.dataset.panel === name)));
    document.querySelectorAll('.wang-studio-panel section').forEach((s) => {
      s.hidden = s.id !== `wang-panel-${name}`;
    });
  }
  document.querySelectorAll('[data-panel]').forEach((b) =>
    b.addEventListener('click', () => {
      if (!wangReady) return;
      if (b.dataset.panel === 'text' && wangGetElement(wangSelected)?.type !== 'text') {
        const wangFirstText = wangState.elements.find((wangItem) => wangItem.type === 'text');
        if (wangFirstText) {
          wangOpenTools(wangFirstText);
          return;
        }
      }
      wangPanel(b.dataset.panel);
    })
  );
  wangQ('wang-undo').onclick = () => {
    wangFinishTextEdit();
    if (wangUndo.length) {
      wangRedo.push(wangSnapshot());
      wangState = JSON.parse(wangUndo.pop());
      wangD.save(wangState);
      wangRender();
    }
  };
  wangQ('wang-redo').onclick = () => {
    wangFinishTextEdit();
    if (wangRedo.length) {
      wangUndo.push(wangSnapshot());
      wangState = JSON.parse(wangRedo.pop());
      wangD.save(wangState);
      wangRender();
    }
  };
  wangQ('wang-design-title').onchange = (event) =>
    wangChange(() => {
      wangState.title = event.target.value.trim() || '未命名设计';
    });
  wangQ('wang-add-text').onclick = () =>
    wangChange(() => {
      wangSelected = `text-${Date.now()}`;
      wangState.elements.push({
        id: wangSelected,
        type: 'text',
        x: 100,
        y: 100,
        width: Math.max(100, wangState.width - 200),
        height: 100,
        text: '新的文字',
        fontSize: 54,
        color: '#ffffff',
        bold: true,
      });
    });
  const wangDelete = () =>
    wangChange(() => {
      wangState.elements = wangState.elements.filter((x) => x.id !== wangSelected);
      wangSelected = null;
    });
  wangQ('wang-delete-element').onclick = wangDelete;
  wangQ('wang-shape-delete').onclick = wangDelete;
  for (const [id, field, kind] of [
    ['wang-text-size', 'fontSize', 'number'],
    ['wang-text-color', 'color', 'text'],
    ['wang-text-bold', 'bold', 'boolean'],
    ['wang-text-italic', 'italic', 'boolean'],
  ])
    wangQ(id).onchange = (event) => {
      const item = wangState.elements.find((x) => x.id === wangSelected);
      if (item?.type !== 'text') return;
      wangChange(() => {
        item[field] =
          kind === 'boolean'
            ? event.target.checked
            : kind === 'number'
              ? Math.min(300, Math.max(12, Number(event.target.value) || 48))
              : event.target.value;
      });
    };
  wangQ('wang-add-shape').onclick = () =>
    wangChange(() => {
      wangSelected = `shape-${Date.now()}`;
      wangState.elements.push({
        id: wangSelected,
        type: 'shape',
        x: 100,
        y: 150,
        width: Math.min(500, wangState.width - 100),
        height: 180,
        color: wangQ('wang-shape-color').value,
      });
    });
  wangQ('wang-shape-color').onchange = (event) => {
    const item = wangState.elements.find((x) => x.id === wangSelected);
    if (item?.type === 'shape')
      wangChange(() => {
        item.color = event.target.value;
      });
  };
  wangQ('wang-background-color').onchange = (event) =>
    wangChange(() => {
      wangState.background = event.target.value;
    });
  wangQ('wang-remove-background').onclick = () =>
    wangChange(() => {
      wangState.image = '';
    });
  wangQ('wang-apply-size').onclick = () => {
    const width = Number(wangQ('wang-canvas-width').value),
      height = Number(wangQ('wang-canvas-height').value);
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 100 ||
      height < 100 ||
      width > 4096 ||
      height > 4096
    ) {
      wangStatus('宽高须为100至4096的整数');
      return;
    }
    wangChange(() => {
      const x = width / wangState.width,
        y = height / wangState.height;
      for (const e of wangState.elements) {
        e.x *= x;
        e.y *= y;
        e.width *= x;
        e.height *= y;
        e.fontSize = (e.fontSize || 48) * x;
      }
      wangState.width = width;
      wangState.height = height;
    });
  };
  for (const number of ['1018', '1020', '1024', '1027', '1031', '1033']) {
    const button = document.createElement('button');
    button.type = 'button';
    const img = document.createElement('img');
    img.src = `images/photo-${number}.jpg`;
    img.alt = '设为背景图片';
    button.append(img);
    button.onclick = () =>
      wangChange(() => {
        wangState.image = img.getAttribute('src');
      });
    wangQ('wang-local-images').append(button);
  }
  async function wangImportImage(event) {
    const wangInput = event.currentTarget;
    const wangFile = wangInput.files[0];
    if (!wangFile) return;
    wangInput.value = '';
    const wangCaptured = wangInput.id === 'wang-capture-image';
    const wangMaxMb = wangCaptured ? 20 : 5;
    const wangValidType = wangCaptured
      ? wangFile.type.startsWith('image/')
      : ['image/png', 'image/jpeg', 'image/webp'].includes(wangFile.type);
    if (!wangValidType || wangFile.size > wangMaxMb * 1024 * 1024) {
      wangStatus(wangCaptured ? '请选择 20MB 以内的照片' : '请上传 5MB 以内的 PNG、JPG 或 WebP 图片');
      return;
    }
    try {
      const wangBitmap = await createImageBitmap(wangFile);
      const wangScale = Math.min(1, 1800 / Math.max(wangBitmap.width, wangBitmap.height));
      const wangImageCanvas = document.createElement('canvas');
      wangImageCanvas.width = Math.max(1, Math.round(wangBitmap.width * wangScale));
      wangImageCanvas.height = Math.max(1, Math.round(wangBitmap.height * wangScale));
      wangImageCanvas
        .getContext('2d')
        .drawImage(wangBitmap, 0, 0, wangImageCanvas.width, wangImageCanvas.height);
      wangBitmap.close();
      const wangImage = wangImageCanvas.toDataURL('image/webp', 0.88);
      wangChange(() => {
        wangState.image = wangImage;
      });
    } catch {
      wangStatus('此图片无法读取，请更换图片后重试');
    }
  }
  wangQ('wang-upload-image').addEventListener('change', wangImportImage);
  wangQ('wang-capture-image').addEventListener('change', wangImportImage);
  wangQ('wang-save').onclick = async () => {
    if (!wangReady) return;
    wangFinishTextEdit();
    const wangButton = wangQ('wang-save');
    try {
      wangButton.disabled = true;
      const wangPayload = {
        title: wangState.title,
        width: wangState.width,
        height: wangState.height,
        image: wangState.image?.match(/photo-(\d+)\.jpg/)?.[1] || '1024',
        canvas_json: wangState,
      };
      const wangResult = await wangService(wangDesignId ? `/api/designs/${wangDesignId}` : '/api/designs', {
        method: wangDesignId ? 'PUT' : 'POST',
        body: wangPayload,
      });
      wangDesignId = (wangResult.item || wangResult.design || wangResult).id;
      history.replaceState(null, '', `editor.html?design=${wangDesignId}`);
      wangStatus(
        window.wangLocalAccountMode
          ? '已保存到本地账号，可在项目页继续编辑'
          : '已保存到账号，可在项目页继续编辑'
      );
    } catch (wangError) {
      if (wangError.status === 401) {
        try {
          wangD.save(wangState);
        } catch {
          /* 已有的本地草稿仍保留。 */
        }
      }
      wangStatus(wangError.message);
    } finally {
      wangButton.disabled = false;
    }
  };
  const wangReturnDesignKey = `wangReturnDesign:${document.documentElement.dataset.wangUser}`;
  wangQ('wang-export-link').onclick = () => {
    if (!wangReady) return false;
    wangFinishTextEdit();
    try {
      wangD.save(wangState);
      sessionStorage.setItem(wangReturnDesignKey, wangDesignId || '');
    } catch {
      wangStatus('存储空间不足，请先删除部分本地草稿');
      return false;
    }
  };
  new ResizeObserver(() => {
    if (wangReady && !wangDrag) wangRender();
  }).observe(wangCanvas.parentElement);
  async function wangInit() {
    try {
      const q = new URLSearchParams(location.search);
      if (q.has('design')) {
        const data = await wangService(`/api/designs/${encodeURIComponent(q.get('design'))}`);
        const item = data.item || data;
        wangDesignId = item.id;
        if (!q.has('resume') || sessionStorage.getItem(wangReturnDesignKey) !== item.id)
          wangState = wangD.validate(
            typeof item.canvas_json === 'string' ? JSON.parse(item.canvas_json) : item.canvas_json
          );
        sessionStorage.removeItem(wangReturnDesignKey);
      } else if (q.has('id')) {
        const wangTemplateId = q.get('id');
        const wangReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
        if (!wangReload || wangState.templateId !== wangTemplateId)
          wangState = wangD.fromTemplate(await wangTemplates.get(wangTemplateId));
      } else if (q.has('blank')) {
        const wangPresets = new Map([
          ['xiaohongshu', ['小红书图文', 1080, 1440]],
          ['wechat', ['微信封面', 900, 383]],
          ['print', ['A4 平面印刷', 1240, 1754]],
          ['promotion', ['商业推广海报', 1080, 1920]],
        ]);
        const [wangTitle, wangWidth, wangHeight] = wangPresets.get(q.get('preset')) || [
          '未命名设计',
          1080,
          1350,
        ];
        wangState = {
          ...wangD.default(),
          image: '',
          elements: [],
          title: wangTitle,
          width: wangWidth,
          height: wangHeight,
        };
      } else if (q.has('img')) {
        wangState = wangD.default();
        wangState.image = wangD.image(q.get('img'));
      } else if (q.has('prompt')) {
        wangState = wangD.default();
        wangState.title = q.get('prompt').slice(0, 30);
        wangState.elements[0].text = q.get('prompt').slice(0, 60);
      }
      if (q.has('brandColor') && /^#[0-9a-f]{6}$/i.test(q.get('brandColor'))) {
        wangState.image = '';
        wangState.background = q.get('brandColor');
        try {
          const wangKit = JSON.parse(localStorage.getItem('wangBrandKit') || '{}');
          if (wangKit.name) {
            wangState.title = wangKit.name;
            wangState.elements[0].text = wangKit.name;
          }
          if (wangKit.tagline && wangState.elements[1]) wangState.elements[1].text = wangKit.tagline;
        } catch {}
      }
      const wangPanelName = q.get('panel');
      if (['text', 'image', 'shape', 'background', 'size'].includes(wangPanelName)) wangPanel(wangPanelName);
      wangSelected = wangState.elements.find((x) => x.type === 'text')?.id || null;
      wangReady = true;
      wangRender();
      try {
        wangD.save(wangState);
      } catch {
        wangStatus('画布已打开。此浏览器的本机草稿无法写入。');
        return;
      }
      // A template or preset is applied once. Refreshes restore the current draft.
      if (
        !q.has('design') &&
        ['id', 'blank', 'img', 'prompt', 'brandColor'].some((wangKey) => q.has(wangKey))
      ) {
        try {
          history.replaceState(
            null,
            '',
            wangPanelName ? `?panel=${encodeURIComponent(wangPanelName)}` : 'editor.html'
          );
        } catch {
          /* Some browsers keep the file URL. Template reload uses the saved draft ID. */
        }
      }
      wangStatus(
        wangState.templateId
          ? '所选模板已载入。点文字或在下方选择图层即可编辑。'
          : '已载入设计，支持拖动、撤销、保存和导出'
      );
    } catch (error) {
      wangStatus(`无法打开此设计。${error.message}`);
    }
  }
  wangInit();
})();
