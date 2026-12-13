/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 模板、分类与素材的 SQLite 模型 */

const { wangTransaction } = require('./database');

const wangTables = {
  templates: 'wang_templates',
  categories: 'wang_categories',
  assets: 'wang_assets',
};

function wangCreateCatalogModel(wangDb) {
  function wangFind(wangKind, wangId) {
    return wangDb.prepare(`SELECT * FROM ${wangTables[wangKind]} WHERE id=?`).get(wangId);
  }

  function wangList(wangKind, wangOptions, wangAdmin) {
    const wangTable = wangTables[wangKind];
    const { page: wangPage, size: wangSize } = wangOptions;
    const wangConditions = [];
    const wangValues = [];
    if (wangKind === 'templates' && !wangAdmin) wangConditions.push("status='published'");

    if (wangOptions.q) {
      const wangColumns = {
        templates: ['id', 'title', 'subtitle'],
        categories: ['id', 'name', 'description'],
        assets: ['id', 'name', 'alt'],
      }[wangKind];
      const wangMatches = wangColumns.map((wangColumn) => `instr(lower(${wangColumn}), lower(?)) > 0`);
      wangConditions.push(`(${wangMatches.join(' OR ')})`);
      wangValues.push(...wangColumns.map(() => wangOptions.q));
    }
    if (wangKind === 'categories' && wangOptions.type) {
      wangConditions.push("(type=? OR type='all')");
      wangValues.push(wangOptions.type);
    }
    if (wangKind !== 'categories' && wangOptions.category && wangOptions.category !== 'all') {
      wangConditions.push('category=?');
      wangValues.push(wangOptions.category);
    }

    const wangWhere = wangConditions.length ? ` WHERE ${wangConditions.join(' AND ')}` : '';
    // 首页按最近编辑顺序读取，模板库沿用原来的新增顺序。排序字段仅取固定 SQL 片段。
    let wangOrder = 'rowid ASC';
    if (wangKind === 'templates') {
      if (wangOptions.sort === 'recent') wangOrder = 'updated_at DESC, rowid DESC';
      if (wangOptions.sort === 'newest') wangOrder = 'rowid DESC';
    }
    const { total: wangTotal } = wangDb
      .prepare(`SELECT COUNT(*) AS total FROM ${wangTable}${wangWhere}`)
      .get(...wangValues);
    // 轮播与卡片不需要画布、详情等元数据，直接在数据库中裁剪字段。
    const wangProjection = wangOptions.cardOnly ? 'id,title,subtitle,image,alt,category,category_label' : '*';
    const wangItems = wangDb
      .prepare(
        `
      SELECT ${wangProjection} FROM ${wangTable}${wangWhere} ORDER BY ${wangOrder} LIMIT ? OFFSET ?
    `
      )
      .all(...wangValues, wangSize, (wangPage - 1) * wangSize);
    return { items: wangItems, total: wangTotal, page: wangPage, size: wangSize };
  }

  function wangInsert(wangKind, wangData) {
    const wangFields = Object.keys(wangData);
    const wangParameters = wangFields.map(() => '?').join(',');
    wangDb
      .prepare(`INSERT INTO ${wangTables[wangKind]}(${wangFields.join(',')}) VALUES(${wangParameters})`)
      .run(...wangFields.map((wangField) => wangData[wangField]));
  }

  function wangUpdateRow(wangKind, wangData) {
    const { id: wangRecordId, ...wangChanges } = wangData;
    const wangFields = Object.keys(wangChanges);
    const wangAssignments = wangFields.map((wangField) => `${wangField}=?`).join(',');
    wangDb
      .prepare(`UPDATE ${wangTables[wangKind]} SET ${wangAssignments} WHERE id=?`)
      .run(...wangFields.map((wangField) => wangChanges[wangField]), wangRecordId);
  }

  function wangUpdate(wangKind, wangData, wangPrevious) {
    if (wangKind !== 'categories' || wangData.name === wangPrevious.name) {
      wangUpdateRow(wangKind, wangData);
      return;
    }

    // 分类改名时一起更新仍在使用原分类名的模板和素材，保留自定义标签。
    wangTransaction(wangDb, () => {
      wangUpdateRow(wangKind, wangData);
      const wangUpdatedAt = new Date().toISOString();
      for (const wangTable of [wangTables.templates, wangTables.assets]) {
        wangDb
          .prepare(
            `
          UPDATE ${wangTable} SET category_label=?,updated_at=?
          WHERE category=? AND (category_label=? OR category_label='')
        `
          )
          .run(wangData.name, wangUpdatedAt, wangData.id, wangPrevious.name);
      }
    });
  }

  function wangDelete(wangKind, wangId) {
    wangDb.prepare(`DELETE FROM ${wangTables[wangKind]} WHERE id=?`).run(wangId);
  }

  function wangCounts() {
    return wangDb
      .prepare(
        `
      SELECT
        (SELECT COUNT(*) FROM wang_users) AS users,
        (SELECT COUNT(*) FROM wang_templates) AS templates,
        (SELECT COUNT(*) FROM wang_categories) AS categories,
        (SELECT COUNT(*) FROM wang_assets) AS assets,
        (SELECT COUNT(*) FROM wang_designs) AS designs,
        (SELECT COUNT(*) FROM wang_messages) AS messages
    `
      )
      .get();
  }

  return { wangFind, wangList, wangInsert, wangUpdate, wangDelete, wangCounts };
}

module.exports = { wangCreateCatalogModel };
