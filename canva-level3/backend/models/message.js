/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 留言数据模型 */
function wangCreateMessageModel(wangDb) {
  const wangInsert = wangDb.prepare(`
    INSERT INTO wang_messages (id, name, email, content, created_at) VALUES (?, ?, ?, ?, ?)
  `);

  function wangCreate(wangRecord) {
    wangInsert.run(
      wangRecord.id,
      wangRecord.name,
      wangRecord.email,
      wangRecord.content,
      wangRecord.createdAt
    );
  }

  return { wangCreate };
}

module.exports = { wangCreateMessageModel };
