/* 学号：24002120206 姓名：王乐 —— 品牌套件本地管理 日期：2026-12-02 */
(() => {
  const wangForm = document.querySelector('[data-brand-form]');
  if (!wangForm) return;
  const wangStorageKey = 'wangBrandKit';
  const wangStatus = document.querySelector('[data-brand-status]');
  const wangColorInputs = [...wangForm.querySelectorAll('input[type="color"]')];
  const wangReadKit = () => {
    try {
      return JSON.parse(localStorage.getItem(wangStorageKey) || '{}');
    } catch {
      return {};
    }
  };
  const wangUpdatePreview = () => {
    const data = new FormData(wangForm);
    document.querySelector('[data-brand-preview-name]').textContent = data.get('name') || '晴日花房';
    document.querySelector('[data-brand-preview-tagline]').textContent =
      data.get('tagline') || '把一束春天带回家';
    document.querySelector('[data-brand-preview]').style.setProperty('--brand-primary', data.get('primary'));
    wangColorInputs.forEach((input) => {
      input.nextElementSibling.textContent = input.value.toUpperCase();
    });
    const params = new URLSearchParams({ brandColor: data.get('primary') || '#4859d8' });
    document.querySelector('[data-brand-apply]').href = `editor.html?${params.toString()}`;
  };
  const wangSavedKit = wangReadKit();
  Object.entries(wangSavedKit).forEach(([key, value]) => {
    if (wangForm.elements[key] && typeof value === 'string') wangForm.elements[key].value = value;
  });
  wangUpdatePreview();
  wangForm.addEventListener('input', wangUpdatePreview);
  wangForm.addEventListener('change', wangUpdatePreview);
  wangForm.addEventListener('submit', (event) => {
    event.preventDefault();
    try {
      localStorage.setItem(wangStorageKey, JSON.stringify(Object.fromEntries(new FormData(wangForm))));
      wangStatus.textContent = '品牌套件已保存。';
    } catch {
      wangStatus.textContent = '无法保存，请检查浏览器存储设置。';
    }
  });
  document.querySelector('[data-brand-copy]').addEventListener('click', async () => {
    const wangValues = wangColorInputs.map((input) => input.value.toUpperCase()).join('  ');
    try {
      await navigator.clipboard.writeText(wangValues);
      wangStatus.textContent = '五个色值已复制。';
    } catch {
      wangStatus.textContent = wangValues;
    }
  });
})();
