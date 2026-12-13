/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 前台目录与后台数据管理 */
const { wangBody, wangError, wangSend } = require('../utils/http');
const { wangCreateCatalogService } = require('../services/catalog');

function wangCreateCatalogController(wangDb, wangAuth) {
  const wangCatalog = wangCreateCatalogService(wangDb);

  function wangStats(wangReq, wangRes) {
    wangAuth.wangRequireUser(wangReq, { admin: true });
    return wangSend(wangRes, 200, wangCatalog.wangCounts());
  }

  async function wangHandleCatalog(wangReq, wangRes, wangQuery, wangMatch) {
    const [, wangAdminSegment, wangKind, wangId] = wangMatch;
    const wangAdmin = Boolean(wangAdminSegment);
    wangAuth.wangRequireUser(wangReq, { admin: wangAdmin });

    if (wangReq.method === 'GET') {
      const wangData = wangId
        ? { item: wangCatalog.wangGet(wangKind, wangId, wangAdmin) }
        : wangCatalog.wangList(wangKind, wangQuery, wangAdmin);
      return wangSend(wangRes, 200, wangData);
    }
    if (!wangAdmin) {
      if (wangId) wangCatalog.wangFindRecord(wangKind, wangId, false);
      throw wangError(405, '公共接口只支持GET');
    }

    if (!wangId && wangReq.method === 'POST') {
      const wangItem = wangCatalog.wangCreate(wangKind, await wangBody(wangReq));
      return wangSend(wangRes, 201, { item: wangItem }, '创建成功');
    }
    if (wangId && wangReq.method === 'DELETE') {
      wangCatalog.wangRemove(wangKind, wangId);
      return wangSend(wangRes, 200, null, '删除成功');
    }
    if (wangId) wangCatalog.wangFindRecord(wangKind, wangId, true);
    if (wangId && ['PUT', 'PATCH'].includes(wangReq.method)) {
      const wangItem = wangCatalog.wangUpdate(wangKind, wangId, await wangBody(wangReq));
      return wangSend(wangRes, 200, { item: wangItem }, '更新成功');
    }
    throw wangError(405, '请求方法不支持');
  }

  return { wangStats, wangHandleCatalog };
}

module.exports = { wangCreateCatalogController };
