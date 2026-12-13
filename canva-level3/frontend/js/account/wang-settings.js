/* 王乐 24002120206 2026-12-09 — 账户中心、创作设置与课堂福利 */
(() => {
  const wangOne = (wangSelector) => document.querySelector(wangSelector);
  const wangGuest = wangOne('[data-account-guest]');
  const wangContent = wangOne('[data-account-content]');
  const wangPageStatus = wangOne('[data-account-status]');
  const wangLogin = wangOne('[data-account-login]');
  const wangLocalMode = window.wangLocalAccountMode;
  const wangDraftKey = () => 'wangCurrentDesign:' + document.documentElement.dataset.wangUser;
  const wangSettingsKey = 'wangAppSettings';
  const wangPaletteKeys = ['primary', 'secondary', 'accent', 'background', 'text'];
  const wangThemeNames = { light: '浅色', dark: '深色', system: '跟随系统' };
  const wangPrivateDialogs = new Set([
    'wang-account-menu',
    'wang-account-teams',
    'wang-account-redeem',
    'wang-account-notifications',
    'wang-account-logout',
  ]);
  const wangDateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });
  let wangAccount = null;
  let wangAccountRequest = 0;
  let wangCheckingAccount = false;

  if (wangLocalMode) {
    for (const wangControl of document.querySelectorAll('[data-account-server-only]'))
      wangControl.hidden = true;
    wangOne('[data-account-guest-note]').textContent = '本地账号保存在此浏览器中。';
  }

  function wangRead(wangKey, wangDefault) {
    try {
      return JSON.parse(localStorage.getItem(wangKey) || 'null') ?? wangDefault;
    } catch {
      return wangDefault;
    }
  }

  function wangDate(wangValue) {
    const wangTime = new Date(wangValue);
    return Number.isFinite(wangTime.getTime()) ? wangDateFormat.format(wangTime) : '';
  }

  function wangText(wangTag, wangContent) {
    const wangNode = document.createElement(wangTag);
    wangNode.textContent = wangContent;
    return wangNode;
  }

  function wangRecord(wangTitle, wangDetail) {
    const wangRecordNode = document.createElement('div');
    wangRecordNode.className = 'wang-account-record';
    wangRecordNode.append(wangText('strong', wangTitle));
    if (wangDetail) wangRecordNode.append(wangText('p', wangDetail));
    return wangRecordNode;
  }

  function wangShowGuest(wangHint = '') {
    wangAccountRequest++;
    wangAccount = null;
    wangContent.hidden = true;
    wangGuest.hidden = false;
    wangPageStatus.textContent = wangHint;
  }

  function wangRenderTeams() {
    const wangList = wangOne('[data-account-teams]');
    if (!wangList) return;
    const wangCount = wangOne('[data-account-team-count]');
    if (wangCount) wangCount.textContent = `${wangAccount.teams.length} 个`;
    wangList.replaceChildren(
      ...wangAccount.teams.map((wangTeam) => wangRecord(wangTeam.name, wangDate(wangTeam.createdAt)))
    );
    wangList.hidden = !wangAccount.teams.length;
  }

  function wangRenderNotifications() {
    const wangList = wangOne('[data-account-notifications]');
    const wangReadAll = wangOne('[data-account-read-all]');
    const wangUnread = wangAccount.notifications.filter((wangItem) => !wangItem.read).length;
    for (const wangBadge of document.querySelectorAll('[data-notification-count]')) {
      wangBadge.textContent = wangUnread > 99 ? '99+' : String(wangUnread);
      wangBadge.hidden = !wangUnread;
    }
    const wangTrigger = wangOne('[data-account-open="wang-account-notifications"]');
    if (wangTrigger)
      wangTrigger.setAttribute('aria-label', wangUnread ? `通知，${wangUnread} 条未读` : '通知');
    wangReadAll.disabled = !wangUnread;
    if (!wangAccount.notifications.length) {
      wangList.replaceChildren(wangText('p', '目前没有账户通知。'));
      return;
    }
    wangList.replaceChildren(
      ...wangAccount.notifications.map((wangItem) => {
        const wangNode = wangRecord(`${wangItem.read ? '' : '未读 · '}${wangItem.title}`, wangItem.message);
        wangNode.append(wangText('small', wangDate(wangItem.createdAt)));
        return wangNode;
      })
    );
  }

  function wangSaveReward(wangReward, wangStatus) {
    try {
      const wangCurrentKit = wangRead('wangBrandKit', {});
      const wangColors = Object.fromEntries(
        wangPaletteKeys
          .map((wangKey) => [wangKey, wangReward.colors?.[wangKey]])
          .filter(([, wangColor]) => typeof wangColor === 'string' && /^#[\da-f]{6}$/i.test(wangColor))
      );
      if (Object.keys(wangColors).length !== wangPaletteKeys.length) throw Error();
      const { text: wangInk, ...wangBrandColors } = wangColors;
      localStorage.setItem(
        'wangBrandKit',
        JSON.stringify({ ...wangCurrentKit, ...wangBrandColors, ink: wangInk })
      );
      wangStatus.textContent = `已将${wangReward.name}保存到此浏览器的品牌套件。`;
    } catch {
      wangStatus.textContent = '配色保存失败，请检查浏览器存储设置。';
    }
  }

  function wangRenderRewards() {
    const wangList = wangOne('[data-account-rewards]');
    const wangStatus = wangOne('[data-redeem-status]');
    wangList.hidden = !wangAccount.rewards.length;
    wangList.replaceChildren(
      ...wangAccount.rewards.map((wangReward) => {
        const wangNode = wangRecord(wangReward.name, '已领取的课堂配色');
        const wangButton = wangText('button', '保存到品牌套件');
        wangButton.type = 'button';
        wangButton.className = 'wang-btn-outline';
        wangButton.addEventListener('click', () => wangSaveReward(wangReward, wangStatus));
        const wangLink = wangText('a', '打开品牌套件');
        wangLink.href = 'brand.html';
        wangLink.className = 'wang-account-record-link';
        wangNode.append(wangButton, wangLink);
        return wangNode;
      })
    );
  }

  function wangRenderAccount() {
    const wangUser = wangAccount.user;
    const wangName = wangUser.name || wangUser.username;
    for (const wangLabel of document.querySelectorAll('[data-account-name]'))
      wangLabel.textContent = wangName;
    for (const wangAvatar of document.querySelectorAll('[data-account-avatar]'))
      wangAvatar.textContent = [...wangName][0] || '我';
    for (const wangRole of document.querySelectorAll('[data-account-role]')) {
      wangRole.textContent = wangUser.local
        ? '本地账号'
        : wangUser.role === 'admin'
          ? '项目管理员'
          : '创作者';
    }
    for (const wangUsername of document.querySelectorAll('[data-account-username]'))
      wangUsername.textContent = wangUser.username;
    wangContent.hidden = false;
    wangGuest.hidden = true;
    wangPageStatus.textContent = '';
    if (!wangLocalMode) {
      wangRenderTeams();
      wangRenderNotifications();
      wangRenderRewards();
    }
  }

  async function wangLoadAccount() {
    const wangRequest = ++wangAccountRequest;
    const wangResult = wangLocalMode
      ? { user: await wangGetCurrentUser() }
      : await wangService('/api/account/settings');
    if (wangRequest !== wangAccountRequest) return;
    if (!wangResult.user) {
      wangShowGuest();
      return;
    }
    wangAccount = wangResult;
    wangRenderAccount();
    wangUpdateDraftCount();
  }

  for (const wangTrigger of document.querySelectorAll('[data-account-open]')) {
    wangTrigger.addEventListener('click', () => {
      const wangId = wangTrigger.dataset.accountOpen;
      if (!wangAccount && wangPrivateDialogs.has(wangId)) {
        if (wangCheckingAccount) return;
        location.assign(wangLogin.href);
        return;
      }
      const wangDialog = document.getElementById(wangId);
      if (wangDialog && !wangDialog.open) wangDialog.showModal();
    });
  }
  for (const wangButton of document.querySelectorAll('[data-account-close]')) {
    wangButton.addEventListener('click', () => wangButton.closest('dialog').close());
  }

  async function wangAccountAction(wangButton, wangStatus, wangPendingText, wangAction) {
    if (wangButton.disabled) return;
    wangButton.disabled = true;
    wangStatus.textContent = wangPendingText;
    try {
      await wangAction();
    } catch (wangError) {
      wangStatus.textContent =
        wangError.status === 401 ? '登录已过期，请重新登录后再试。' : wangError.message;
      if (wangError.status === 401) wangShowGuest('登录已过期，请重新登录。');
    } finally {
      wangButton.disabled = false;
    }
  }

  const wangTeamForm = wangOne('[data-account-team-form]');
  wangTeamForm.addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    const wangName = wangTeamForm.elements.name.value.trim();
    const wangStatus = wangOne('[data-team-status]');
    if (!wangName) {
      wangStatus.textContent = '请输入团队名称。';
      wangTeamForm.elements.name.focus();
      return;
    }
    wangAccountAction(wangTeamForm.querySelector('[type=submit]'), wangStatus, '正在创建团队…', async () => {
      const { team: wangTeam } = await wangService('/api/account/teams', {
        method: 'POST',
        body: { name: wangName },
      });
      if (!wangAccount) return;
      wangAccount.teams.unshift(wangTeam);
      wangRenderTeams();
      wangTeamForm.reset();
      wangStatus.textContent = `已创建「${wangTeam.name}」。`;
      try {
        await wangLoadAccount();
      } catch {
        /* The team is already saved and visible. */
      }
    });
  });

  const wangRedeemForm = wangOne('[data-account-redeem-form]');
  wangRedeemForm.addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    const wangCode = wangRedeemForm.elements.code.value.trim();
    const wangStatus = wangOne('[data-redeem-status]');
    if (!wangCode) {
      wangStatus.textContent = '请输入兑换码。';
      wangRedeemForm.elements.code.focus();
      return;
    }
    wangAccountAction(wangRedeemForm.querySelector('[type=submit]'), wangStatus, '正在兑换…', async () => {
      const { reward: wangReward } = await wangService('/api/account/redeem', {
        method: 'POST',
        body: { code: wangCode },
      });
      if (!wangAccount) return;
      wangAccount.rewards.unshift(wangReward);
      wangRenderRewards();
      wangRedeemForm.reset();
      wangStatus.textContent = `已领取${wangReward.name}。`;
      try {
        await wangLoadAccount();
      } catch {
        /* The reward is already saved and visible. */
      }
    });
  });

  const wangReadButton = wangOne('[data-account-read-all]');
  wangReadButton.addEventListener('click', () => {
    const wangStatus = wangOne('[data-notification-status]');
    wangAccountAction(wangReadButton, wangStatus, '正在更新通知…', async () => {
      await wangService('/api/account/notifications/read', { method: 'POST' });
      for (const wangItem of wangAccount?.notifications || []) wangItem.read = true;
      wangStatus.textContent = '通知已全部标为已读。';
    }).then(() => {
      if (wangAccount) wangRenderNotifications();
    });
  });

  function wangSignout(wangButton, wangStatus) {
    wangAccountAction(wangButton, wangStatus, '正在退出…', async () => {
      await wangLogout();
      location.replace('login.html?next=settings.html');
    });
  }
  const wangSignoutButton = wangOne('[data-account-signout]');
  wangSignoutButton.addEventListener('click', () =>
    wangSignout(wangSignoutButton, wangOne('[data-signout-status]'))
  );
  const wangSwitch = wangOne('[data-account-switch]');
  wangSwitch.addEventListener('click', () =>
    wangSignout(wangSwitch, wangOne('[data-account-switch-status]') || wangPageStatus)
  );

  const wangThemeForm = wangOne('[data-account-theme-form]');
  function wangSyncTheme() {
    const wangTheme = window.wangTheme.get();
    wangThemeForm.elements.theme.value = wangTheme;
    for (const wangLabel of document.querySelectorAll('[data-account-theme-label]'))
      wangLabel.textContent = wangThemeNames[wangTheme];
  }
  wangSyncTheme();
  wangThemeForm.addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    const wangStatus = wangOne('[data-theme-status]');
    try {
      window.wangTheme.set(wangThemeForm.elements.theme.value);
      wangSyncTheme();
      wangStatus.textContent = `已应用${wangThemeNames[window.wangTheme.get()]}主题。`;
    } catch {
      wangStatus.textContent = '主题保存失败，请检查浏览器存储设置。';
    }
  });

  function wangUpdateDraftCount() {
    const wangCount = Number(Boolean(wangRead(wangDraftKey(), null)));
    wangOne('[data-draft-count]').textContent = `${wangCount} 份`;
    wangOne('[data-storage-fill]').style.width = `${Math.min(100, wangCount * 10)}%`;
  }

  const wangPrefs = wangOne('[data-app-settings-form]');
  const wangPrefsStatus = wangOne('[data-settings-status]');
  const wangSaved = wangRead(wangSettingsKey, {});
  const wangFormats = ['png', 'jpg', 'pdf', 'svg'];
  wangPrefs.elements.exportFormat.value = wangFormats.includes(wangSaved.exportFormat)
    ? wangSaved.exportFormat
    : 'svg';
  wangPrefs.elements.saveFeedback.checked = wangSaved.saveFeedback !== false;
  wangPrefs.elements.reduceMotion.checked = Boolean(wangSaved.reduceMotion);
  wangPrefs.addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    const wangFields = wangPrefs.elements;
    try {
      localStorage.setItem(
        wangSettingsKey,
        JSON.stringify({
          exportFormat: wangFields.exportFormat.value,
          saveFeedback: wangFields.saveFeedback.checked,
          reduceMotion: wangFields.reduceMotion.checked,
        })
      );
      window.wangTheme.refresh();
      wangPrefsStatus.textContent = '偏好已保存在此浏览器中。';
    } catch {
      wangPrefsStatus.textContent = '保存失败，请检查浏览器存储设置。';
    }
  });

  const wangDataStatus = wangOne('[data-data-status]');
  wangOne('[data-backup-data]').addEventListener('click', () => {
    const wangKeys = ['wangBrandKit', wangSettingsKey, 'inspirationStudioSettings'];
    const wangData = Object.fromEntries(
      wangKeys
        .map((wangKey) => [wangKey, wangRead(wangKey, null)])
        .filter(([, wangValue]) => wangValue !== null)
    );
    const wangDraft = wangRead(wangDraftKey(), null);
    if (wangDraft) wangData.wangCurrentDesign = wangDraft;
    wangData.wangColorTheme = window.wangTheme.get();
    const wangUrl = URL.createObjectURL(
      new Blob([JSON.stringify(wangData, null, 2)], { type: 'application/json' })
    );
    const wangLink = document.createElement('a');
    wangLink.href = wangUrl;
    wangLink.download = 'inspiration-studio-backup.json';
    wangLink.click();
    setTimeout(() => URL.revokeObjectURL(wangUrl), 1000);
    wangDataStatus.textContent = '本地数据备份已开始下载。';
  });
  wangOne('[data-clear-drafts]').addEventListener('click', () => {
    if (!window.confirm('确定清空此浏览器的作品草稿吗？此操作无法撤销。')) return;
    try {
      localStorage.removeItem(wangDraftKey());
      wangUpdateDraftCount();
      wangDataStatus.textContent = '本机草稿已清空。';
    } catch {
      wangDataStatus.textContent = '无法清空，请检查浏览器存储设置。';
    }
  });

  (async () => {
    try {
      wangPageStatus.textContent = '正在读取账户信息…';
      wangCheckingAccount = true;
      await wangLoadAccount();
    } catch (wangError) {
      wangShowGuest(wangError.status === 401 ? '登录已过期，请重新登录。' : wangError.message);
    } finally {
      wangCheckingAccount = false;
    }
  })();
})();
