/* 王乐 24002120206 2026-11-27 AI请求取消 错误处理 设计映射 */
(() => {
  const wangQ = (id) => document.getElementById(id);
  let wangMode = 'design',
    wangBrief = null,
    wangController = null;
  const wangStatus = (t) => (wangQ('wang-ai-status').textContent = t);
  const wangOffline = window.wangLocalAccountMode;
  const wangLocalPreview = wangQ('wang-ai-local');
  if (wangOffline) {
    wangQ('wang-ai-send').hidden = true;
    wangStatus('离线时可使用本地排版预览。大模型生成功能需要网站服务。');
  }
  const wangModeButtons = [...document.querySelectorAll('[data-mode]')];
  function wangSelectMode(wangValue) {
    wangMode = wangValue;
    wangModeButtons.forEach((wangButton) =>
      wangButton.setAttribute('aria-pressed', String(wangButton.dataset.mode === wangMode))
    );
  }
  wangModeButtons.forEach((wangButton) =>
    wangButton.addEventListener('click', () => wangSelectMode(wangButton.dataset.mode))
  );
  const wangParams = new URLSearchParams(location.search);
  const wangStartMode = wangParams.get('mode') || { design: 'design', write: 'copy' }[wangParams.get('tool')];
  if (wangModeButtons.some((wangButton) => wangButton.dataset.mode === wangStartMode))
    wangSelectMode(wangStartMode);
  document.querySelectorAll('[data-suggestion]').forEach(
    (b) =>
      (b.onclick = () => {
        wangQ('wang-ai-input').value = b.dataset.suggestion;
        wangQ('wang-ai-input').focus();
      })
  );
  function wangInput() {
    const p = wangQ('wang-ai-input').value.trim();
    if (!p || p.length > 2000) throw Error('请输入1至2000字的需求');
    return p;
  }
  function wangShow(brief, label) {
    wangBrief = brief;
    wangQ('wang-ai-result').hidden = false;
    wangQ('wang-ai-result-label').textContent = label;
    wangQ('wang-ai-result-text').textContent =
      `${brief.headline || brief.title || '设计建议'}\n${brief.subtitle || ''}\n${brief.body || ''}\n\n画布：${brief.width || 1080} × ${brief.height || 1350} px\n布局：${brief.layout || '标题、主视觉与说明分区'}\n${brief.keywords?.length ? '素材关键词：' + brief.keywords.join('、') : ''}`;
    wangQ('wang-ai-swatches').replaceChildren();
    for (const color of brief.palette || []) {
      if (!/^#[0-9a-f]{6}$/i.test(color)) continue;
      const s = document.createElement('span');
      s.style.backgroundColor = color;
      s.title = color;
      wangQ('wang-ai-swatches').append(s);
    }
  }
  wangLocalPreview.onclick = () => {
    try {
      const p = wangInput(),
        isBlue = /蓝/.test(p),
        isGreen = /绿|自然/.test(p);
      wangShow(
        {
          title: p.slice(0, 24),
          headline:
            p.match(/标题(?:为|是|：|:)?[“"]?([^，。\n”"]{2,30})/)?.[1] || p.split(/[，。]/)[0].slice(0, 24),
          subtitle: '时间、地点与联系方式请在编辑器中补充',
          body: wangMode === 'copy' ? '此为本地排版占位文案，请确认真实活动信息。' : '',
          width: 1080,
          height: /1920/.test(p) ? 1920 : 1350,
          palette: isBlue
            ? ['#2F80ED', '#FFFFFF', '#DDEBFF']
            : isGreen
              ? ['#2A6B4E', '#FFFFFF', '#D9E9DD']
              : ['#7047EB', '#FFFFFF', '#EFE9FE'],
          layout: '上方主标题，中部主视觉，下方活动说明',
          keywords: isGreen ? ['自然', '市集'] : ['校园', '摄影'],
        },
        '本地规则预览 · 未调用大模型'
      );
      wangStatus('可修改预览后应用到编辑器；此结果不是大模型生成内容。');
    } catch (e) {
      wangStatus(e.message);
    }
  };
  wangQ('wang-ai-form').onsubmit = async (wangEvent) => {
    wangEvent.preventDefault();
    if (wangOffline) {
      wangLocalPreview.click();
      return;
    }
    if (wangController) return;
    let wangTimer;
    try {
      const wangPrompt = wangInput();
      wangController = new AbortController();
      wangTimer = setTimeout(() => wangController?.abort(), 60000);
      wangQ('wang-ai-send').disabled = true;
      wangQ('wang-ai-cancel').hidden = false;
      wangStatus('正在生成建议…');
      const wangResult = await wangService('/api/ai/design', {
        method: 'POST',
        body: { prompt: wangPrompt, mode: wangMode },
        signal: wangController.signal,
      });
      wangShow(wangResult.brief, `大模型设计建议 · ${wangResult.model}`);
      wangStatus('生成完成，请检查内容后应用。');
    } catch (wangError) {
      wangStatus(wangError.name === 'AbortError' ? '请求已取消或超时，输入已保留。' : wangError.message);
    } finally {
      clearTimeout(wangTimer);
      wangController = null;
      wangQ('wang-ai-send').disabled = false;
      wangQ('wang-ai-cancel').hidden = true;
    }
  };
  wangQ('wang-ai-cancel').onclick = () => wangController?.abort();
  wangQ('wang-ai-apply').onclick = () => {
    if (!wangBrief) return;
    const d = wangDesign.default();
    d.title = wangBrief.title || wangBrief.headline || 'AI设计';
    d.width = Number(wangBrief.width) || 1080;
    d.height = Number(wangBrief.height) || 1350;
    d.background = wangBrief.palette?.[0] || '#7047eb';
    d.image = '';
    d.elements = [
      {
        id: 'title',
        type: 'text',
        x: 100,
        y: 170,
        width: d.width - 200,
        height: 300,
        text: wangBrief.headline || d.title,
        fontSize: 86,
        color: wangBrief.palette?.[1] || '#ffffff',
        bold: true,
      },
      {
        id: 'subtitle',
        type: 'text',
        x: 100,
        y: d.height - 330,
        width: d.width - 200,
        height: 200,
        text: [wangBrief.subtitle, wangBrief.body].filter(Boolean).join('\n') || '请补充活动信息',
        fontSize: 38,
        color: wangBrief.palette?.[1] || '#ffffff',
      },
    ];
    try {
      wangDesign.save(d);
      location.href = 'editor.html';
    } catch (error) {
      wangStatus(error.message);
    }
  };
})();
