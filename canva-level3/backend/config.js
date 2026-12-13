/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 项目路径与服务端环境 */
const { existsSync, readFileSync } = require('node:fs');
const { join, resolve } = require('node:path');

const wangRoot = resolve(__dirname, '..');
const wangFrontendRoot = join(wangRoot, 'frontend');

function wangLoadEnvironment() {
  const wangFiles = [join(__dirname, '.env'), join(wangRoot, '.env')];
  for (const wangFile of wangFiles) {
    if (!existsSync(wangFile)) continue;
    for (const wangLine of readFileSync(wangFile, 'utf8').split(/\r?\n/)) {
      const wangVariable = wangLine.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (wangVariable && !process.env[wangVariable[1]]) {
        process.env[wangVariable[1]] = wangVariable[2].replace(/^(['"])(.*)\1$/, '$2');
      }
    }
  }
}

function wangGetDatabasePath() {
  return process.env.WANG_DB_PATH || join(__dirname, 'data', 'wang-canva.sqlite');
}

module.exports = { wangRoot, wangFrontendRoot, wangLoadEnvironment, wangGetDatabasePath };
