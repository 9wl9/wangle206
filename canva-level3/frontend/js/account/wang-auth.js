/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — 服务端和本地账号的登录注册 */
(() => {
  const wangForm = document.querySelector('[data-auth-form]');
  if (!wangForm) return;
  const wangStatus = document.querySelector('[data-auth-status]');
  const wangIsRegister = wangForm.dataset.authForm === 'register';
  const wangQuery = new URLSearchParams(location.search);
  const wangNextValue = wangQuery.get('next') || '';
  const wangValidNext =
    /^[a-z-]+\.html(?:\?[^#\r\n]*)?$/.test(wangNextValue) &&
    !/^(login|register)\.html(?:\?|$)/.test(wangNextValue);
  const wangNext = wangValidNext ? wangNextValue : 'index.html';
  const wangSwitchLink = document.querySelector('[data-auth-switch]');
  if (wangValidNext && wangSwitchLink) {
    wangSwitchLink.href = `${wangIsRegister ? 'login.html' : 'register.html'}?${new URLSearchParams({ next: wangNext })}`;
  }
  if (window.wangLocalAccountMode) {
    const wangIntro = document.querySelector('[data-auth-intro]');
    wangIntro.textContent = wangIsRegister
      ? '注册后即可在这台设备上使用模板和编辑器。'
      : '使用在此浏览器注册的本地账号继续设计。';
    const wangNotice = document.querySelector('[data-auth-file-notice]');
    wangNotice.hidden = false;
    if (wangQuery.has('offline-admin')) {
      wangNotice.textContent = '离线版可使用前台。PC 管理后台由项目服务提供。';
    }
    if (wangQuery.get('storage') === 'unavailable') {
      wangStatus.textContent = '暂时无法读取本地账号。请检查浏览器的本地存储权限。';
    }
  }

  const wangSocialStatus = document.querySelector('[data-auth-social-status]');
  for (const wangSocialButton of document.querySelectorAll('[data-auth-provider]')) {
    wangSocialButton.addEventListener('click', () => {
      const wangProvider = wangSocialButton.dataset.authProvider === 'qq' ? 'QQ' : '微信';
      wangSocialStatus.textContent = `${wangProvider}登录暂未开通，请使用用户名和密码登录。`;
    });
  }

  const wangUsername = wangForm.elements.namedItem('username');
  const wangPassword = wangForm.elements.namedItem('password');
  const wangConfirm = wangForm.elements.namedItem('confirm');
  const wangName = wangForm.elements.namedItem('name');
  const wangButton = wangForm.querySelector('button[type="submit"]');
  async function wangAuthRequest(wangPath, wangCredentials) {
    const wangAbort = new AbortController();
    const wangTimer = setTimeout(() => wangAbort.abort(), 12000);
    try {
      return await wangService(wangPath, {
        method: 'POST',
        body: wangCredentials,
        signal: wangAbort.signal,
      });
    } finally {
      clearTimeout(wangTimer);
    }
  }

  function wangInvalid(wangField, wangMessage) {
    wangStatus.textContent = wangMessage;
    wangField.setAttribute('aria-invalid', 'true');
    wangField.focus();
  }

  wangForm.addEventListener('input', (wangEvent) => {
    if (wangEvent.target.getAttribute('aria-invalid') === 'true') {
      wangEvent.target.removeAttribute('aria-invalid');
      wangStatus.textContent = '';
    }
  });

  wangForm.addEventListener('submit', async (wangEvent) => {
    wangEvent.preventDefault();
    if (wangButton.disabled) return;
    for (const wangField of [wangUsername, wangPassword, wangConfirm])
      wangField?.removeAttribute('aria-invalid');
    const username = wangUsername.value.trim();
    const password = wangPassword.value;
    if (!username) return wangInvalid(wangUsername, '请输入用户名。');
    if (!/^[\p{L}\p{N}_-]{3,32}$/u.test(username) || username.length > 32) {
      return wangInvalid(wangUsername, '用户名须为 3–32 个文字、数字、横线或下划线。');
    }
    if (!password.trim()) return wangInvalid(wangPassword, '请输入密码。');
    if (password.trim().length < 8 || password.trim().length > 128) {
      return wangInvalid(wangPassword, '密码须为 8–128 个字符。');
    }
    if (wangConfirm && !wangConfirm.value) return wangInvalid(wangConfirm, '请再次输入密码。');
    if (wangConfirm && password !== wangConfirm.value)
      return wangInvalid(wangConfirm, '两次输入的密码不一致。');

    wangButton.disabled = true;
    wangForm.setAttribute('aria-busy', 'true');
    wangStatus.textContent = wangIsRegister ? '正在创建账号…' : '正在验证账号…';
    try {
      const wangMethod = wangIsRegister ? 'register' : 'login';
      const wangCredentials = { username, password, name: wangName?.value.trim() };
      if (window.wangLocalAccountMode) {
        const wangLocalAuth = await window.wangLoadLocalAuth();
        await wangLocalAuth[wangMethod](wangCredentials);
      } else {
        await wangAuthRequest(`/api/auth/${wangMethod}`, wangCredentials);
      }
      wangStatus.textContent = wangIsRegister ? '账号创建成功，正在进入网站…' : '登录成功，正在进入…';
      location.assign(wangNext);
    } catch (wangError) {
      if (wangError.name === 'AbortError')
        wangStatus.textContent = '请求超时。注册时可先尝试登录，以确认账号是否已创建。';
      else if (wangError.status === 409)
        wangInvalid(wangUsername, '这个用户名已注册。可以直接登录，或换一个用户名。');
      else wangStatus.textContent = wangError.message || '暂时无法完成操作，请重试。';
    } finally {
      wangButton.disabled = false;
      wangForm.removeAttribute('aria-busy');
    }
  });
})();
