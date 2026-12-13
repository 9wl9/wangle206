/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 团队、通知与兑换数据访问 */

const { wangTransaction } = require('./database');

function wangCreateAccountModel(wangDb) {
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

  return {
    wangWrite: (wangOperation) => wangTransaction(wangDb, wangOperation),
    wangListTeams: (wangOwner) => wangTeams.all(wangOwner),
    wangListNotices: (wangOwner) => wangNotifications.all(wangOwner),
    wangListRewards: (wangOwner) => wangRewards.all(wangOwner),
    wangCreateTeam: (wangTeam) =>
      wangInsertTeam.run(wangTeam.id, wangTeam.owner, wangTeam.name, wangTeam.createdAt).changes,
    wangCreateReward: (wangReward) =>
      wangInsertReward.run(
        wangReward.owner,
        wangReward.code,
        wangReward.name,
        JSON.stringify(wangReward.colors),
        wangReward.createdAt
      ).changes,
    wangCreateNotice: (wangNotice) =>
      wangInsertNotification.run(
        wangNotice.id,
        wangNotice.owner,
        wangNotice.title,
        wangNotice.message,
        wangNotice.createdAt
      ),
    wangReadNotices: (wangOwner, wangTime) => wangReadAll.run(wangTime, wangOwner),
  };
}

module.exports = { wangCreateAccountModel };
