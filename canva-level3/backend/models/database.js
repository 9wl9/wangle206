/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — SQLite 初始化 */
const { mkdirSync, readFileSync } = require('node:fs');
const { dirname, join } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { wangRoot } = require('../config');
const { wangSeed } = require('../seed');

function wangOpenDatabase(wangDbPath) {
  if (wangDbPath !== ':memory:') mkdirSync(dirname(wangDbPath), { recursive: true });
  const wangDb = new DatabaseSync(wangDbPath);
  try {
    wangDb.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
    wangDb.exec(readFileSync(join(__dirname, '..', 'schema.sql'), 'utf8'));
    wangSeed(wangDb, wangRoot);
    return wangDb;
  } catch (wangProblem) {
    wangDb.close();
    throw wangProblem;
  }
}

function wangCheckDatabase(wangDb) {
  // 空更新可检测只读数据库，不改变记录。
  wangDb.exec('UPDATE wang_meta SET value=value WHERE 0');
}

// 同步执行一组写入，任一操作失败时一并回滚。耗时的异步工作在进入事务前完成。
function wangTransaction(wangDb, wangOperation) {
  wangDb.exec('BEGIN IMMEDIATE');
  try {
    const wangValue = wangOperation();
    wangDb.exec('COMMIT');
    return wangValue;
  } catch (wangProblem) {
    if (wangDb.isTransaction) wangDb.exec('ROLLBACK');
    throw wangProblem;
  }
}

module.exports = { wangOpenDatabase, wangCheckDatabase, wangTransaction };
