/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 用户和会话数据访问 */

const { wangTransaction } = require('./database');

function wangCreateAuthModel(wangDb) {
  const wangCountUsers = wangDb.prepare('SELECT COUNT(*) AS total FROM wang_users');
  const wangInsertUser = wangDb.prepare(`
    INSERT INTO wang_users (id, username, name, password_hash, password_salt, role, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const wangFindCredentials = wangDb.prepare(`
    SELECT id, username, name, role, password_hash, password_salt FROM wang_users WHERE username = ?
  `);
  const wangFindSessionUser = wangDb.prepare(`
    SELECT u.id, u.username, u.name, u.role
    FROM wang_sessions AS s JOIN wang_users AS u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ?
  `);
  const wangDeleteExpired = wangDb.prepare('DELETE FROM wang_sessions WHERE expires_at <= ?');
  const wangInsertSession = wangDb.prepare(`
    INSERT INTO wang_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)
  `);
  const wangDeleteSession = wangDb.prepare('DELETE FROM wang_sessions WHERE token_hash = ?');

  function wangCreateUser(wangUser) {
    wangInsertUser.run(
      wangUser.id,
      wangUser.username,
      wangUser.name,
      wangUser.passwordHash,
      wangUser.salt,
      wangUser.role,
      wangUser.createdAt
    );
  }

  function wangCreateSession(wangTokenHash, wangUserId, wangTime, wangDuration) {
    wangDeleteExpired.run(wangTime);
    wangInsertSession.run(
      wangTokenHash,
      wangUserId,
      wangTime + wangDuration,
      new Date(wangTime).toISOString()
    );
  }

  return {
    wangWrite: (wangOperation) => wangTransaction(wangDb, wangOperation),
    wangCreateUser,
    wangCreateSession,
    wangUserCount: () => wangCountUsers.get().total,
    wangCredentials: (wangUsername) => wangFindCredentials.get(wangUsername),
    wangSessionUser: (wangHash, wangTime) => wangFindSessionUser.get(wangHash, wangTime),
    wangRemoveSession: (wangHash) => wangDeleteSession.run(wangHash),
  };
}

module.exports = { wangCreateAuthModel };
