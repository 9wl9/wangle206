/* 姓名：王乐 学号：24002120206 日期：2026-12-09 */
const { readFileSync: wangRead, writeFileSync: wangWrite } = require('node:fs');
const { join: wangJoin, resolve: wangResolve } = require('node:path');
const { DatabaseSync: WangDatabase } = require('node:sqlite');
const { wangSeed } = require('./seed');

const wangDestination = wangResolve(process.argv[2] || wangJoin(__dirname, 'database-export.sql'));
const wangSchema = wangRead(wangJoin(__dirname, 'schema.sql'), 'utf8').trimEnd();
const wangDb = new WangDatabase(':memory:');
try {
  wangDb.exec(wangSchema);
  wangSeed(wangDb, wangJoin(__dirname, '..'));
  const wangTables = ['wang_categories', 'wang_templates', 'wang_assets', 'wang_meta'];
  const wangQuote = wangDb.prepare('SELECT quote(?) AS literal');
  const wangRows = wangTables.flatMap((wangTable) =>
    wangDb
      .prepare(`SELECT * FROM ${wangTable} ORDER BY rowid`)
      .all()
      .map((wangRow) => {
        const wangFields = Object.keys(wangRow);
        const wangValues = wangFields.map((wangField) => {
          const wangValue = wangField === 'updated_at' ? '2026-12-02T00:00:00.000Z' : wangRow[wangField];
          return wangQuote.get(wangValue).literal;
        });
        return `INSERT OR IGNORE INTO ${wangTable} (${wangFields.join(', ')}) VALUES (${wangValues.join(', ')});`;
      })
  );
  const wangHeader =
    '-- 姓名：王乐 学号：24002120206 日期：2026-12-02\n-- 由公开种子数据导出。在新的 SQLite 数据库中执行，不读取本机运行数据库。';
  const wangScript = [wangHeader, wangSchema, 'BEGIN;', ...wangRows, 'COMMIT;', ''].join('\n');
  wangWrite(wangDestination, wangScript, 'utf8');
  console.log(`已导出表结构与 ${wangRows.length} 行种子数据：${wangDestination}`);
} finally {
  wangDb.close();
}
