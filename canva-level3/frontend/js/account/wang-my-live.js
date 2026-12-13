/* 姓名：王乐 学号：24002120206 日期：2026-12-02 — 个人页账户卡片 */
(async () => {
  const wangCard = document.querySelector('[data-my-account]');
  if (!wangCard) return;

  const wangStatus = wangCard.querySelector('[data-my-status]');
  try {
    const wangUser = await wangGetCurrentUser();
    if (wangUser) {
      const wangName = wangUser.name || wangUser.username;
      wangCard.querySelector('[data-my-avatar]').textContent = Array.from(wangName)[0] || '我';
      wangCard.querySelector('[data-my-name]').textContent = wangName;
      wangCard.querySelector('[data-my-username]').textContent = wangUser.username;
      wangCard.querySelector('[data-my-role]').textContent = wangUser.local
        ? '本地账号'
        : wangUser.role === 'admin'
          ? '管理员'
          : '创作者';
    }
    wangCard.querySelector(wangUser ? '[data-my-member]' : '[data-my-guest]').hidden = false;
    wangStatus.hidden = true;
  } catch (wangError) {
    wangStatus.textContent = wangError.message;
  }
})();
