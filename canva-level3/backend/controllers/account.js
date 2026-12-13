/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 账户设置、团队、兑换和通知 */
const { wangBody, wangError, wangSend } = require('../utils/http');
const { wangCreateAccountService } = require('../services/account');

function wangCreateAccountController(wangDb, wangAuth) {
  const wangAccount = wangCreateAccountService(wangDb);

  function wangSettings(wangReq, wangRes, wangUser) {
    return wangSend(wangRes, 200, wangAccount.wangSettings(wangUser));
  }

  async function wangNewTeam(wangReq, wangRes, wangUser) {
    const wangTeam = wangAccount.wangNewTeam(wangUser.id, await wangBody(wangReq));
    return wangSend(wangRes, 201, { team: wangTeam }, '团队创建成功');
  }

  async function wangRedeem(wangReq, wangRes, wangUser) {
    const wangReward = wangAccount.wangRedeem(wangUser.id, await wangBody(wangReq));
    return wangSend(wangRes, 201, { reward: wangReward }, '已领取暮紫配色');
  }

  function wangReadNotices(wangReq, wangRes, wangUser) {
    wangAccount.wangReadNotices(wangUser.id);
    return wangSend(wangRes, 200, {});
  }

  const wangActions = new Map([
    ['/api/account/settings', ['GET', wangSettings]],
    ['/api/account/teams', ['POST', wangNewTeam]],
    ['/api/account/redeem', ['POST', wangRedeem]],
    ['/api/account/notifications/read', ['POST', wangReadNotices]],
  ]);
  return function wangHandleAccount(wangReq, wangRes, wangPath) {
    const wangAction = wangActions.get(wangPath);
    if (!wangAction) throw wangError(404, '接口不存在');
    const wangUser = wangAuth.wangRequireUser(wangReq);
    const [wangMethod, wangHandler] = wangAction;
    if (wangReq.method !== wangMethod) throw wangError(405, '请求方法不支持');
    return wangHandler(wangReq, wangRes, wangUser);
  };
}

module.exports = { wangCreateAccountController };
