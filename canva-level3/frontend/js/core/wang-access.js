/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — 本地或服务端的账户访问入口 */
(() => {
  const wangRoot = document.documentElement;
  const wangPage = location.pathname.split('/').pop() || 'index.html';
  const wangNext = /^[a-z-]+\.html$/.test(wangPage) ? wangPage : 'index.html';
  const wangAdminPage = /\/admin\/(?:manage\.html)?$/.test(location.pathname);
  const wangPublicPage = /^(login|register)\.html$/.test(wangPage);
  window.wangLocalAccountMode = location.protocol === 'file:' || wangRoot.dataset.wangRuntime !== 'server';
  let wangRedirecting = false;

  // 登录后恢复当前页面及模板、作品等查询参数。
  window.wangRequireLogin = (wangStorageUnavailable = false) => {
    if (wangRedirecting) return;
    wangRedirecting = true;
    wangRoot.style.visibility = 'hidden';
    const wangQuery = new URLSearchParams({ next: wangNext + location.search });
    if (wangStorageUnavailable) wangQuery.set('storage', 'unavailable');
    location.replace(`${window.wangLocalAccountMode ? '' : '/'}login.html?${wangQuery}`);
  };

  const wangUseFileFrontend = window.wangLocalAccountMode && !wangAdminPage;
  if (!wangUseFileFrontend && wangRoot.dataset.wangRuntime !== 'server') {
    wangRoot.style.visibility = 'hidden';
    const wangLaunch = new URL(wangAdminPage ? '../launch.html' : './launch.html', location.href);
    wangLaunch.searchParams.set('next', (wangAdminPage ? 'admin/' : wangNext) + location.search);
    location.replace(wangLaunch.href);
    return;
  }

  if (wangUseFileFrontend) {
    if (!wangPublicPage) wangRoot.style.visibility = 'hidden';
    const wangLocalAuthSource = new URL('../offline/wang-local-auth.js', document.currentScript.src).href;
    let wangModule;
    // 只有直接打开 HTML 时，才加载浏览器本地账号脚本。
    window.wangLoadLocalAuth = () => {
      if (!wangModule) {
        wangModule = new Promise((wangResolve, wangReject) => {
          const wangScript = document.createElement('script');
          wangScript.src = wangLocalAuthSource;
          const wangUnavailable = () => wangReject(new Error('本地账号脚本加载失败，请完整解压项目后重试。'));
          wangScript.onload = () =>
            window.wangLocalAuth ? wangResolve(window.wangLocalAuth) : wangUnavailable();
          wangScript.onerror = wangUnavailable;
          document.head.append(wangScript);
        }).catch((wangError) => {
          wangModule = undefined;
          throw wangError;
        });
      }
      return wangModule;
    };

    const wangReadOfflineUser = async () => (await window.wangLoadLocalAuth()).currentUser();
    window.wangOfflineUserReady = wangReadOfflineUser()
      .then((wangUser) => {
        if (wangUser) {
          wangRoot.dataset.wangUser = wangUser.id;
          if (!document.hidden) wangRoot.style.visibility = '';
        } else if (!wangPublicPage) window.wangRequireLogin();
        return wangUser;
      })
      .catch(() => {
        if (!wangPublicPage) window.wangRequireLogin(true);
        return null;
      });
    if (!wangPublicPage) wangWatchPage(wangReadOfflineUser);
    return;
  }

  try {
    localStorage.removeItem('wangToken');
  } catch {
    /* 新版登录不依赖前端存储。 */
  }
  if (wangAdminPage || wangPublicPage) return;
  wangWatchPage(async () => {
    const wangResponse = await fetch('/api/auth/me', { credentials: 'same-origin', cache: 'no-store' });
    if (!wangResponse.ok) return null;
    return (await wangResponse.json()).data?.user;
  });

  // 从历史恢复或重开标签页时，再检查当时的账号是否仍然登录。
  function wangWatchPage(wangReadUser) {
    let wangChecking = false;
    async function wangResumePage() {
      if (wangChecking) return;
      wangChecking = true;
      wangRoot.style.visibility = 'hidden';
      try {
        if (window.wangLocalAccountMode) await window.wangOfflineUserReady;
        const wangUser = await wangReadUser();
        if (!wangUser) window.wangRequireLogin();
        else if (wangUser.id !== wangRoot.dataset.wangUser) location.reload();
        else if (!document.hidden) wangRoot.style.visibility = '';
      } catch {
        window.wangRequireLogin(window.wangLocalAccountMode);
      } finally {
        wangChecking = false;
      }
    }

    if (document.hidden) wangRoot.style.visibility = 'hidden';
    window.addEventListener('pagehide', () => {
      wangRoot.style.visibility = 'hidden';
    });
    window.addEventListener('pageshow', (wangEvent) => {
      if (wangEvent.persisted) wangResumePage();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) wangRoot.style.visibility = 'hidden';
      else if (wangRoot.style.visibility === 'hidden') wangResumePage();
    });
  }
})();
