/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — REST 接口入口 */
const { wangBody, wangError, wangSend } = require('../utils/http');
const { wangCheckDatabase } = require('../models/database');
const { wangCreateAuthController } = require('../controllers/auth');
const { wangCreateAccountController } = require('../controllers/account');
const { wangCreateCatalogController } = require('../controllers/catalog');
const { wangCreateDesignController } = require('../controllers/design');
const { wangCreateMessageService } = require('../services/message');
const { wangRequestDesignBrief } = require('../services/ai');

function wangCreateApi(wangDb, wangAuth) {
  const wangSession = wangCreateAuthController(wangAuth);
  const wangAccount = wangCreateAccountController(wangDb, wangAuth);
  const wangCatalog = wangCreateCatalogController(wangDb, wangAuth);
  const wangDesign = wangCreateDesignController(wangDb, wangAuth);
  const wangMessages = wangCreateMessageService(wangDb);

  function wangHealth(wangReq, wangRes) {
    // 启动说明页只需读取健康状态，其他接口保持同源。
    wangRes.setHeader('Access-Control-Allow-Origin', '*');
    wangCheckDatabase(wangDb);
    return wangSend(wangRes, 200, { status: 'ok', service: 'canva-level3' });
  }

  async function wangPostMessage(wangReq, wangRes) {
    wangAuth.wangRequireUser(wangReq);
    const wangData = wangMessages.wangSubmit(await wangBody(wangReq));
    return wangSend(wangRes, 201, wangData, '留言已保存');
  }

  async function wangAi(wangReq, wangRes) {
    wangAuth.wangRequireUser(wangReq);
    const wangBrief = await wangRequestDesignBrief(await wangBody(wangReq));
    return wangSend(wangRes, 200, wangBrief);
  }

  const wangActions = new Map([
    ['GET /api/health', wangHealth],
    ['POST /api/auth/register', wangSession.wangRegister],
    ['POST /api/auth/login', wangSession.wangLogin],
    ['POST /api/admin/login', (wangReq, wangRes) => wangSession.wangLogin(wangReq, wangRes, true)],
    ['GET /api/auth/me', wangSession.wangCurrentUser],
    ['POST /api/auth/logout', wangSession.wangLogout],
    ['GET /api/admin/stats', wangCatalog.wangStats],
    ['GET /api/dashboard/stats', wangCatalog.wangStats],
    ['POST /api/messages', wangPostMessage],
    ['POST /api/ai/design', wangAi],
  ]);

  return function wangHandleApi(wangReq, wangRes, wangPath, wangUrl) {
    const wangAction = wangActions.get(`${wangReq.method} ${wangPath}`);
    if (wangAction) return wangAction(wangReq, wangRes);
    if (wangPath.startsWith('/api/account/')) return wangAccount(wangReq, wangRes, wangPath);

    // 明确允许的集合名称，禁止直接用地址中的任意字符串拼接表名。
    const wangContent = wangPath.match(/^\/api\/(admin\/)?(templates|categories|assets)(?:\/([^/]+))?$/);
    if (wangContent)
      return wangCatalog.wangHandleCatalog(wangReq, wangRes, wangUrl.searchParams, wangContent);
    const wangProject = wangPath.match(/^\/api\/designs(?:\/([^/]+))?$/);
    if (wangProject) return wangDesign(wangReq, wangRes, wangUrl.searchParams, wangProject[1]);

    throw wangError(404, '接口不存在');
  };
}

module.exports = { wangCreateApi };
