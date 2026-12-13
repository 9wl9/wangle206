/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 原生 Node.js 服务装配 */
const { createServer } = require('node:http');
const { wangLoadEnvironment, wangGetDatabasePath } = require('./config');
const { wangOpenDatabase } = require('./models/database');
const { wangCreateAuthService } = require('./services/auth');
const { wangCreateApi } = require('./routes/api');
const { wangCreateFrontend } = require('./routes/frontend');
const { wangError, wangHandleError } = require('./utils/http');

function wangCreateHandler(wangDb) {
  const wangAuth = wangCreateAuthService(wangDb);
  const wangApi = wangCreateApi(wangDb, wangAuth);
  const wangFrontend = wangCreateFrontend(wangAuth);

  return async function wangRoute(wangReq, wangRes) {
    let wangUrl, wangPath;
    try {
      wangUrl = new URL(wangReq.url, 'http://localhost');
      wangPath = decodeURIComponent(wangUrl.pathname);
    } catch {
      throw wangError(400, '地址编码无效');
    }
    const wangHandle = wangPath.startsWith('/api/') ? wangApi : wangFrontend;
    return wangHandle(wangReq, wangRes, wangPath, wangUrl);
  };
}

function wangCreateServer() {
  wangLoadEnvironment();
  const wangDb = wangOpenDatabase(wangGetDatabasePath());
  try {
    const wangRoute = wangCreateHandler(wangDb);
    const wangServer = createServer((wangReq, wangRes) => {
      wangRoute(wangReq, wangRes).catch((wangProblem) => wangHandleError(wangRes, wangProblem));
    });
    wangServer.once('close', () => wangDb.close());
    return wangServer;
  } catch (wangProblem) {
    wangDb.close();
    throw wangProblem;
  }
}

module.exports = { wangCreateServer };
