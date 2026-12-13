/* 姓名：王乐 学号：24002120206 日期：2026-12-09 — 底部导航和真实账户入口 */
(() => {
  const wangAppPageClasses = [
    'wang-home-page',
    'wang-templates-page',
    'wang-assets-page',
    'wang-profile-page',
    'wang-about-page',
    'wang-contact-page',
    'wang-editor-page',
    'wang-works-page',
    'wang-ai-page',
    'wang-brand-page',
    'wang-export-page',
    'wang-account-settings-page',
    'wang-detail-page',
  ];
  const wangIsAppPage = wangAppPageClasses.some((pageClass) => document.body.classList.contains(pageClass));

  if (wangIsAppPage && !document.querySelector('.wang-bottom-nav')) {
    const wangCurrentFile = window.location.pathname.split('/').pop() || 'index.html';
    const wangIsAccountSettings = document.body.classList.contains('wang-account-settings-page');
    const wangCreateHref = wangIsAccountSettings ? 'editor.html?blank=1&panel=image' : 'editor.html?blank=1';
    const wangCreateLabel = wangIsAccountSettings ? '拍照或导入图片' : '新建设计';
    const wangActiveTab =
      {
        'index.html': 'home',
        'templates.html': 'templates',
        'assets.html': 'projects',
        'my.html': 'home',
        'editor.html': 'camera',
        'works.html': 'projects',
        'ai.html': 'ai',
        'brand.html': 'ai',
        'export.html': 'camera',
      }[wangCurrentFile] || '';

    const wangNavigation = document.createElement('nav');
    wangNavigation.className = 'wang-bottom-nav';
    wangNavigation.setAttribute('aria-label', '主导航');
    wangNavigation.innerHTML = `
      <a class="wang-bottom-link" data-tab="home" href="index.html">
        <span class="wang-nav-icon"><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2 3.5 10.5V20a1 1 0 0 0 1 1H9v-6h6v6h4.5a1 1 0 0 0 1-1V10.5L12 3.2z"/></svg></span><small>首页</small>
      </a>
      <a class="wang-bottom-link" data-tab="projects" href="works.html">
        <span class="wang-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg></span><small>项目</small>
      </a>
      <a class="wang-bottom-link wang-create-nav" data-tab="camera" href="${wangCreateHref}" aria-label="${wangCreateLabel}">
        <span class="wang-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2.5h7L17 8h3a1.5 1.5 0 0 1 1.5 1.5V18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9.5A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.5" r="3.2"/></svg></span><small></small>
      </a>
      <a class="wang-bottom-link" data-tab="templates" href="templates.html">
        <span class="wang-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="m15.5 15.5 5 5"/></svg></span><small>模板</small>
      </a>
      <a class="wang-bottom-link" data-tab="ai" href="ai.html">
        <span class="wang-nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 4.5a7.5 7.5 0 1 0 4.5 8.5"/><path d="M18.5 3.2l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z"/><path d="M19.8 8.8l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4z"/></svg></span><small>Canva AI</small>
      </a>`;
    const wangActiveLink = wangNavigation.querySelector(`[data-tab="${wangActiveTab}"]`);
    if (wangActiveLink) {
      wangActiveLink.classList.add('wang-current');
      wangActiveLink.setAttribute('aria-current', 'page');
    }
    document.body.append(wangNavigation);
  }

  if (
    wangIsAppPage &&
    !document.body.matches('.wang-editor-page, .wang-account-settings-page') &&
    window.wangGetCurrentUser
  ) {
    const wangBar = document.createElement('div');
    wangBar.className = 'wang-session-bar';
    wangBar.innerHTML =
      '<span class="wang-session-name">正在读取账户…</span><a href="my.html">我的</a><a href="login.html" data-account-login>登录 / 注册</a><button type="button" data-account-logout hidden>退出</button>';
    const wangHeader = document.querySelector('body > header');
    if (wangHeader) wangHeader.insertAdjacentElement('afterend', wangBar);
    else document.body.prepend(wangBar);
    wangGetCurrentUser()
      .then((wangUser) => {
        if (!wangUser) return;
        wangBar.querySelector('.wang-session-name').textContent = wangUser.name || wangUser.username;
        wangBar.querySelector('[data-account-login]').hidden = true;
        wangBar.querySelector('[data-account-logout]').hidden = false;
      })
      .catch(() => {
        wangBar.querySelector('.wang-session-name').textContent = '账户状态暂不可用';
      });
    wangBar.querySelector('[data-account-logout]').addEventListener('click', async () => {
      try {
        await wangLogout();
        location.replace('login.html');
      } catch {
        wangBar.querySelector('.wang-session-name').textContent = '退出失败，请重试。';
      }
    });
  }
})();
