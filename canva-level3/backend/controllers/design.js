/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 个人作品的查询与保存 */
const { wangBody, wangError, wangSend } = require('../utils/http');
const { wangCreateDesignService } = require('../services/design');

function wangCreateDesignController(wangDb, wangAuth) {
  const wangDesigns = wangCreateDesignService(wangDb);
  const wangLimit = 8 * 1024 * 1024;

  return async function wangHandleDesign(wangReq, wangRes, wangQuery, wangId) {
    // 所有作品操作都从会话取拥有者，忽略前端传入的用户 ID。
    const wangOwner = wangAuth.wangRequireUser(wangReq).id;
    if (wangReq.method === 'GET') {
      const wangData = wangId
        ? { item: wangDesigns.wangGet(wangOwner, wangId) }
        : wangDesigns.wangList(wangOwner, wangQuery);
      return wangSend(wangRes, 200, wangData);
    }
    if (!wangId && wangReq.method === 'POST') {
      const wangItem = wangDesigns.wangCreate(wangOwner, await wangBody(wangReq, wangLimit));
      return wangSend(wangRes, 201, { item: wangItem }, '作品已保存');
    }
    if (wangId && ['PUT', 'PATCH'].includes(wangReq.method)) {
      // 先用主键验证权限，再上传和解析画布。事务中仍会复核所属账号。
      wangDesigns.wangRequireOwner(wangOwner, wangId);
      const wangInput = await wangBody(wangReq, wangLimit);
      const wangItem = wangDesigns.wangUpdate(wangOwner, wangId, wangInput);
      return wangSend(wangRes, 200, { item: wangItem }, '作品已更新');
    }
    if (wangId && wangReq.method === 'DELETE') {
      wangDesigns.wangRemove(wangOwner, wangId);
      return wangSend(wangRes, 200, null, '作品已删除');
    }
    if (wangId) wangDesigns.wangRequireOwner(wangOwner, wangId);
    throw wangError(405, '请求方法不支持');
  };
}

module.exports = { wangCreateDesignController };
