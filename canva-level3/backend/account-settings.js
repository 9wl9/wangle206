/* 姓名：王乐 学号：24002120206 日期：2026-12-02 — 账户设置、团队、通知与课程兑换 */

const wangCourseReward = {
  code: 'WANGLE-2026',
  name: '暮紫配色',
  colors: {
    primary: '#6745C2', secondary: '#E8DDFF', accent: '#2D2440',
    background: '#FAF7FF', text: '#25183B'
  }
};

function wangCreateAccountRoutes({wangDb, wangUser, wangError, wangSend, wangBody, wangText, wangId}) {
  const wangTeams = wangDb.prepare(`
    SELECT id, name, created_at AS createdAt FROM wang_account_teams
    WHERE user_id = ? ORDER BY created_at DESC, rowid DESC
  `);
  const wangNotifications = wangDb.prepare(`
    SELECT id, title, message, created_at AS createdAt, read_at IS NOT NULL AS read
    FROM wang_account_notifications WHERE user_id = ? ORDER BY created_at DESC, rowid DESC
  `);
  const wangRewards = wangDb.prepare(`
    SELECT code, name, colors_json FROM wang_account_rewards
    WHERE user_id = ? ORDER BY redeemed_at DESC, rowid DESC
  `);
  const wangInsertTeam = wangDb.prepare(`
    INSERT INTO wang_account_teams (id, user_id, name, created_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, name) DO NOTHING
  `);
  const wangInsertNotification = wangDb.prepare(`
    INSERT INTO wang_account_notifications (id, user_id, title, message, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  const wangInsertReward = wangDb.prepare(`
    INSERT INTO wang_account_rewards (user_id, code, name, colors_json, redeemed_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_id, code) DO NOTHING
  `);
  const wangReadAll = wangDb.prepare(`
    UPDATE wang_account_notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL
  `);

  function wangAccountWrite(wangOperation) {
    wangDb.exec('BEGIN IMMEDIATE');
    try {
      const wangValue = wangOperation();
      wangDb.exec('COMMIT');
      return wangValue;
    } catch (wangProblem) {
      wangDb.exec('ROLLBACK');
      throw wangProblem;
    }
  }

  function wangListAccountSettings(wangReq, wangRes, wangAccount) {
    const wangOwner = wangAccount.id;
    const wangNoticeList = wangNotifications.all(wangOwner).map(wangNotice => ({...wangNotice, read: Boolean(wangNotice.read)}));
    const wangRewardList = wangRewards.all(wangOwner).map(wangReward => ({
      code: wangReward.code, name: wangReward.name, colors: JSON.parse(wangReward.colors_json)
    }));
    return wangSend(wangRes, 200, {
      user: wangAccount,
      teams: wangTeams.all(wangOwner),
      notifications: wangNoticeList,
      rewards: wangRewardList
    });
  }

  async function wangNewTeam(wangReq, wangRes, wangAccount) {
    const wangInput = await wangBody(wangReq);
    const wangTeam = {
      id: wangId(), name: wangText(wangInput.name, '团队名称', 40), createdAt: new Date().toISOString()
    };
    wangAccountWrite(() => {
      const wangResult = wangInsertTeam.run(wangTeam.id, wangAccount.id, wangTeam.name, wangTeam.createdAt);
      if (!wangResult.changes) throw wangError(409, '同名团队已存在');
      wangInsertNotification.run(wangId(), wangAccount.id, '团队已创建', `「${wangTeam.name}」已加入团队列表。`, wangTeam.createdAt);
    });
    return wangSend(wangRes, 201, {team: wangTeam}, '团队创建成功');
  }

  async function wangRedeemCourseReward(wangReq, wangRes, wangAccount) {
    const wangInput = await wangBody(wangReq);
    const wangCode = wangText(wangInput.code, '兑换码', 32).toUpperCase();
    if (wangCode !== wangCourseReward.code) throw wangError(404, '这个兑换码无效');
    const wangTime = new Date().toISOString();
    wangAccountWrite(() => {
      const wangResult = wangInsertReward.run(wangAccount.id, wangCode, wangCourseReward.name, JSON.stringify(wangCourseReward.colors), wangTime);
      if (!wangResult.changes) throw wangError(409, '这个兑换码已使用');
      wangInsertNotification.run(wangId(), wangAccount.id, '兑换成功', `已领取「${wangCourseReward.name}」，可在品牌套件中使用。`, wangTime);
    });
    return wangSend(wangRes, 201, {reward: wangCourseReward}, '已领取暮紫配色');
  }

  function wangReadAccountNotices(wangReq, wangRes, wangAccount) {
    wangReadAll.run(new Date().toISOString(), wangAccount.id);
    return wangSend(wangRes, 200, {});
  }

  const wangAccountEndpoints = new Map([
    ['/api/account/settings', ['GET', wangListAccountSettings]],
    ['/api/account/teams', ['POST', wangNewTeam]],
    ['/api/account/redeem', ['POST', wangRedeemCourseReward]],
    ['/api/account/notifications/read', ['POST', wangReadAccountNotices]]
  ]);

  return (wangReq, wangRes, wangPathname) => {
    const wangEndpoint = wangAccountEndpoints.get(wangPathname);
    if (!wangEndpoint) throw wangError(404, '接口不存在');
    const wangAccount = wangUser(wangReq);
    const [wangMethod, wangHandler] = wangEndpoint;
    if (wangReq.method !== wangMethod) throw wangError(405, '请求方法不支持');
    return wangHandler(wangReq, wangRes, wangAccount);
  };
}

module.exports = {wangCreateAccountRoutes};
