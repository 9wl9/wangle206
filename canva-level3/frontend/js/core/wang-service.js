/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — REST 与文件直开时的本地数据服务 */
(() => {
  const wangServerMode = document.documentElement.dataset.wangRuntime === 'server';
  const wangFileMode = location.protocol === 'file:' && !wangServerMode;
  const wangStartHint = '请从 http://127.0.0.1:8206/ 访问项目。';
  const wangServiceScript = document.currentScript.src;
  const wangOfflineScripts = new Map();

  function wangLoadOfflineScript(wangFilename, wangGlobal) {
    if (!wangOfflineScripts.has(wangFilename)) {
      const wangLoad = new Promise((wangResolve, wangReject) => {
        const wangScript = document.createElement('script');
        wangScript.src = new URL('../offline/' + wangFilename, wangServiceScript).href;
        wangScript.onload = () => {
          if (window[wangGlobal]) wangResolve(window[wangGlobal]);
          else wangReject(new Error('离线数据没有加载完成，请完整解压项目后重试。'));
        };
        wangScript.onerror = () => {
          wangScript.remove();
          wangReject(new Error('离线文件读取失败，请完整解压项目后重试。'));
        };
        document.head.append(wangScript);
      }).catch((wangError) => {
        wangOfflineScripts.delete(wangFilename);
        throw wangError;
      });
      wangOfflineScripts.set(wangFilename, wangLoad);
    }
    return wangOfflineScripts.get(wangFilename);
  }

  window.wangOfflineImage = async (wangSource) => {
    if (!wangFileMode) return wangSource;
    const wangPhoto = new URL(wangSource, location.href);
    const wangDirectory = new URL('images/', location.href);
    if (!wangPhoto.href.startsWith(wangDirectory.href)) return wangSource;
    const wangFilename = wangPhoto.pathname.slice(wangDirectory.pathname.length);
    if (!/^photo-\d+\.jpg$/.test(wangFilename)) return wangSource;
    const wangImages = await wangLoadOfflineScript('wang-offline-images.js', 'wangOfflineImages');
    if (!wangImages[wangFilename]) throw new Error('离线图片找不到，请完整解压项目后重试。');
    return wangImages[wangFilename];
  };

  window.wangEscapeHtml = (wangValue) =>
    String(wangValue ?? '').replace(
      /[&<>"']/g,
      (wangCharacter) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[wangCharacter]
    );
  window.wangService = async (wangPath, wangOptions = {}) => {
    if (!/^\/api\//.test(wangPath)) throw new Error('接口路径必须以 /api/ 开头。');
    if (wangFileMode) {
      try {
        const wangLocalService = await wangLoadOfflineScript('wang-offline-api.js', 'wangOfflineService');
        return await wangLocalService(wangPath, wangOptions, () =>
          wangLoadOfflineScript('wang-offline-catalog.js', 'wangOfflineCatalog')
        );
      } catch (wangError) {
        if (wangError.status === 401 && !wangPath.startsWith('/api/auth/') && window.wangRequireLogin) {
          window.wangRequireLogin();
        }
        throw wangError;
      }
    }
    if (!wangServerMode) throw new Error(wangStartHint);
    const wangHeaders = { Accept: 'application/json', ...(wangOptions.headers || {}) };
    if (wangOptions.body !== undefined) wangHeaders['Content-Type'] = 'application/json';
    let wangResponse;
    try {
      wangResponse = await fetch(wangPath, {
        method: wangOptions.method,
        signal: wangOptions.signal,
        credentials: 'same-origin',
        headers: wangHeaders,
        body: wangOptions.body === undefined ? undefined : JSON.stringify(wangOptions.body),
      });
    } catch (wangError) {
      if (wangOptions.signal?.aborted) throw wangOptions.signal.reason;
      throw new Error(`暂时无法连接项目服务。${wangStartHint}`);
    }
    let wangResult;
    try {
      wangResult = await wangResponse.json();
    } catch {
      throw new Error(`当前地址没有项目接口。${wangStartHint}`);
    }
    if (
      !wangResult ||
      typeof wangResult.code !== 'number' ||
      typeof wangResult.message !== 'string' ||
      !Object.hasOwn(wangResult, 'data')
    ) {
      throw new Error(`当前地址没有项目接口。${wangStartHint}`);
    }
    if (!wangResponse.ok || wangResult.code !== 0) {
      const wangOpenPage = /^\/(?:login|register)\.html$/.test(location.pathname);
      const wangAdminPage = /^\/admin(?:\/|$)/.test(location.pathname);
      const wangLogoutRequest = wangPath === '/api/auth/logout';
      if (wangResponse.status === 401 && !wangOpenPage && !wangAdminPage && !wangLogoutRequest) {
        window.wangRequireLogin();
      }
      const wangError = new Error(wangResult.message || '请求失败，请稍后重试。');
      wangError.status = wangResponse.status;
      wangError.data = wangResult.data;
      throw wangError;
    }
    return wangResult.data;
  };

  // 服务端页面读取实时接口，文件页面读取随包发布的公开目录。
  function wangCatalogList(
    wangKind,
    { q = '', category = '', page = 1, size = 8, sort = '', view = '', signal } = {}
  ) {
    const wangQuery = new URLSearchParams({ page, size });
    if (q) wangQuery.set('q', q);
    if (category) wangQuery.set('category', category);
    if (sort) wangQuery.set('sort', sort);
    if (view) wangQuery.set('view', view);
    return wangService(`/api/${wangKind}?${wangQuery}`, { signal });
  }
  window.wangTemplates = {
    list(wangOptions) {
      return wangCatalogList('templates', wangOptions);
    },
    // 首页两个区域共用一次轻量查询，只读取生成卡片所需的公开字段。
    async home(wangSignal) {
      const wangData = await wangCatalogList('templates', {
        size: 100,
        sort: 'recent',
        view: 'card',
        signal: wangSignal,
      });
      if (!Array.isArray(wangData?.items)) throw new Error('模板数据格式错误。');
      return wangData.items;
    },
    async categories() {
      return (await wangService('/api/categories?size=100')).items;
    },
    async get(wangId) {
      const { item: wangItem } = await wangService(`/api/templates/${encodeURIComponent(wangId)}`);
      if (!wangItem) throw new Error('模板不存在。');
      return wangItem;
    },
  };
  window.wangAssets = {
    list(wangOptions) {
      return wangCatalogList('assets', wangOptions);
    },
    async categories() {
      return (await wangService('/api/categories?size=100&type=asset')).items;
    },
  };

  // 导航和页面在同一时间读取账号时共用请求。结束后不缓存身份。
  let wangUserRequest;
  window.wangGetCurrentUser = () => {
    wangUserRequest ??= wangService('/api/auth/me')
      .then((wangData) => wangData.user)
      .catch((wangError) => {
        if (wangError.status === 401) return null;
        throw wangError;
      })
      .finally(() => {
        wangUserRequest = undefined;
      });
    return wangUserRequest;
  };
  window.wangLogout = async () => {
    try {
      await wangService('/api/auth/logout', { method: 'POST' });
    } catch (wangError) {
      if (wangError.status !== 401) throw wangError;
    }
  };
})();
