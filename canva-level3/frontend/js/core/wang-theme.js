/* 姓名：王乐 学号：24002120206 日期：2026-12-02 — 主题与动态效果偏好 */
(() => {
  const wangThemeKey = 'wangColorTheme';
  const wangPreferencesKey = 'wangAppSettings';
  const wangThemes = new Set(['light', 'dark', 'system']);
  const wangRoot = document.documentElement;
  const wangSystemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const wangSystemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function wangGetTheme() {
    try {
      const wangStored = localStorage.getItem(wangThemeKey);
      if (wangThemes.has(wangStored)) return wangStored;
    } catch {
      /* A local file or privacy setting may block browser storage. */
    }
    return 'light';
  }

  function wangRefreshPreferences() {
    const wangPreference = wangGetTheme();
    const wangTheme =
      wangPreference === 'system' ? (wangSystemTheme.matches ? 'dark' : 'light') : wangPreference;
    wangRoot.dataset.wangTheme = wangTheme;

    let wangReduced = wangSystemMotion.matches;
    try {
      const wangPreferences = JSON.parse(localStorage.getItem(wangPreferencesKey) || '{}');
      wangReduced ||= wangPreferences?.reduceMotion === true;
    } catch {
      /* The system preference still applies. */
    }
    const wangMotionValue = String(wangReduced);
    if (wangRoot.dataset.wangReducedMotion !== wangMotionValue) {
      wangRoot.dataset.wangReducedMotion = wangMotionValue;
      window.dispatchEvent(new Event('wang-reduced-motion-change'));
    }
    return wangTheme;
  }

  window.wangTheme = {
    get: wangGetTheme,
    set(wangTheme) {
      if (!wangThemes.has(wangTheme)) throw new TypeError('请选择可用的主题');
      localStorage.setItem(wangThemeKey, wangTheme);
      return wangRefreshPreferences();
    },
    refresh: wangRefreshPreferences,
  };

  for (const wangPreference of [wangSystemTheme, wangSystemMotion]) {
    wangPreference.addEventListener('change', wangRefreshPreferences);
  }
  window.addEventListener('storage', (wangEvent) => {
    if (wangEvent.key === null || wangEvent.key === wangThemeKey || wangEvent.key === wangPreferencesKey) {
      wangRefreshPreferences();
    }
  });
  wangRefreshPreferences();
})();
