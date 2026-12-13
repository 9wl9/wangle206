/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 账户设置、团队、通知与课程兑换 */

const { wangCreateAccountModel } = require('../models/account');
const { wangError } = require('../utils/http');
const { wangId, wangText } = require('../utils/validation');

const wangCourseReward = {
  code: 'WANGLE-2026',
  name: '暮紫配色',
  colors: {
    primary: '#6745C2',
    secondary: '#E8DDFF',
    accent: '#2D2440',
    background: '#FAF7FF',
    text: '#25183B',
  },
};

function wangCreateAccountService(wangDb) {
  const wangAccounts = wangCreateAccountModel(wangDb);

  function wangSettings(wangUser) {
    const wangOwner = wangUser.id;
    return {
      user: wangUser,
      teams: wangAccounts.wangListTeams(wangOwner),
      notifications: wangAccounts
        .wangListNotices(wangOwner)
        .map((wangNotice) => ({ ...wangNotice, read: Boolean(wangNotice.read) })),
      rewards: wangAccounts.wangListRewards(wangOwner).map((wangReward) => ({
        code: wangReward.code,
        name: wangReward.name,
        colors: JSON.parse(wangReward.colors_json),
      })),
    };
  }

  function wangNewTeam(wangOwner, wangInput) {
    const wangTeam = {
      id: wangId(),
      name: wangText(wangInput.name, '团队名称', 40),
      createdAt: new Date().toISOString(),
    };
    wangAccounts.wangWrite(() => {
      if (!wangAccounts.wangCreateTeam({ ...wangTeam, owner: wangOwner })) {
        throw wangError(409, '同名团队已存在');
      }
      wangAccounts.wangCreateNotice({
        id: wangId(),
        owner: wangOwner,
        title: '团队已创建',
        message: `「${wangTeam.name}」已加入团队列表。`,
        createdAt: wangTeam.createdAt,
      });
    });
    return wangTeam;
  }

  function wangRedeem(wangOwner, wangInput) {
    const wangCode = wangText(wangInput.code, '兑换码', 32).toUpperCase();
    if (wangCode !== wangCourseReward.code) throw wangError(404, '这个兑换码无效');
    const wangTime = new Date().toISOString();
    wangAccounts.wangWrite(() => {
      if (!wangAccounts.wangCreateReward({ ...wangCourseReward, owner: wangOwner, createdAt: wangTime })) {
        throw wangError(409, '这个兑换码已使用');
      }
      wangAccounts.wangCreateNotice({
        id: wangId(),
        owner: wangOwner,
        title: '兑换成功',
        message: `已领取「${wangCourseReward.name}」，可在品牌套件中使用。`,
        createdAt: wangTime,
      });
    });
    return wangCourseReward;
  }

  function wangReadNotices(wangOwner) {
    wangAccounts.wangReadNotices(wangOwner, new Date().toISOString());
  }

  return { wangSettings, wangNewTeam, wangRedeem, wangReadNotices };
}

module.exports = { wangCreateAccountService };
