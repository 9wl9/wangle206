/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 个人作品数据模型 */
const { wangTransaction } = require('./database');

function wangCreateDesignModel(wangDb) {
  const wangSelect = wangDb.prepare('SELECT * FROM wang_designs WHERE id = ? AND user_id = ?');
  const wangExists = wangDb.prepare('SELECT 1 FROM wang_designs WHERE id = ? AND user_id = ?');
  const wangInsert = wangDb.prepare(`
    INSERT INTO wang_designs (
      id, user_id, title, subtitle, image, category, width, height, canvas_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    RETURNING *
  `);
  const wangReplace = wangDb.prepare(`
    UPDATE wang_designs
    SET title = ?, subtitle = ?, image = ?, category = ?, width = ?, height = ?, canvas_json = ?, updated_at = ?
    WHERE id = ? AND user_id = ?
    RETURNING *
  `);
  const wangDelete = wangDb.prepare('DELETE FROM wang_designs WHERE id = ? AND user_id = ?');

  function wangList(wangOwner, { page: wangPage, size: wangSize, query: wangQuery, category: wangCategory }) {
    const wangConditions = ['user_id = ?'];
    const wangValues = [wangOwner];
    if (wangQuery) {
      wangConditions.push(`(
        instr(lower(id), lower(?)) > 0 OR
        instr(lower(title), lower(?)) > 0 OR
        instr(lower(subtitle), lower(?)) > 0
      )`);
      wangValues.push(wangQuery, wangQuery, wangQuery);
    }
    if (wangCategory) {
      wangConditions.push('category = ?');
      wangValues.push(wangCategory);
    }
    const wangWhere = wangConditions.join(' AND ');
    const { total: wangTotal } = wangDb
      .prepare(`SELECT COUNT(*) AS total FROM wang_designs WHERE ${wangWhere}`)
      .get(...wangValues);
    const wangRows = wangDb
      .prepare(
        `
      SELECT * FROM wang_designs WHERE ${wangWhere}
      ORDER BY updated_at DESC LIMIT ? OFFSET ?
    `
      )
      .all(...wangValues, wangSize, (wangPage - 1) * wangSize);
    return { items: wangRows, total: wangTotal, page: wangPage, size: wangSize };
  }

  function wangFind(wangOwner, wangDesignId) {
    return wangSelect.get(wangDesignId, wangOwner);
  }

  function wangCreate(wangRecord) {
    return wangInsert.get(
      wangRecord.id,
      wangRecord.user_id,
      wangRecord.title,
      wangRecord.subtitle,
      wangRecord.image,
      wangRecord.category,
      wangRecord.width,
      wangRecord.height,
      wangRecord.canvas_json,
      wangRecord.created_at,
      wangRecord.updated_at
    );
  }

  function wangUpdate(wangOwner, wangDesignId, wangBuildRecord) {
    // 在同一事务中读取旧内容和合并更新，确保旧字段来自本次提交所对应的记录。
    return wangTransaction(wangDb, () => {
      const wangPrevious = wangFind(wangOwner, wangDesignId);
      if (!wangPrevious) return null;
      const wangRecord = wangBuildRecord(wangPrevious);
      return wangReplace.get(
        wangRecord.title,
        wangRecord.subtitle,
        wangRecord.image,
        wangRecord.category,
        wangRecord.width,
        wangRecord.height,
        wangRecord.canvas_json,
        wangRecord.updated_at,
        wangDesignId,
        wangOwner
      );
    });
  }

  function wangRemove(wangOwner, wangDesignId) {
    return wangDelete.run(wangDesignId, wangOwner).changes > 0;
  }

  return {
    wangList,
    wangFind,
    wangCreate,
    wangUpdate,
    wangRemove,
    wangOwns: (wangOwner, wangDesignId) => Boolean(wangExists.get(wangDesignId, wangOwner)),
  };
}

module.exports = { wangCreateDesignModel };
