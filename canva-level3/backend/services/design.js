/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 作品的校验、分页与业务操作 */
const { wangCreateDesignModel } = require('../models/design');
const { wangError } = require('../utils/http');
const { wangId, wangImage, wangNumber, wangPage, wangText } = require('../utils/validation');

const wangCanvasLimit = 8 * 1024 * 1024;

function wangDesignResponse(wangRecord) {
  let wangCanvas;
  try {
    wangCanvas = JSON.parse(wangRecord.canvas_json);
  } catch {
    wangCanvas = {};
  }
  return { ...wangRecord, canvas_json: wangCanvas };
}

function wangSerializeCanvas(wangInput) {
  let wangCanvas = wangInput || {};
  if (typeof wangCanvas === 'string') {
    try {
      wangCanvas = JSON.parse(wangCanvas);
    } catch {
      throw wangError(400, 'canvas_json不是有效JSON');
    }
  }
  if (!wangCanvas || typeof wangCanvas !== 'object' || Array.isArray(wangCanvas)) {
    throw wangError(400, 'canvas_json须为对象');
  }
  const wangCanvasJson = JSON.stringify(wangCanvas);
  if (wangCanvasJson.length > wangCanvasLimit) throw wangError(413, '画布数据超过8MB');
  return wangCanvasJson;
}

function wangValidateDesign(wangOwner, wangInput, wangPrevious) {
  const wangValue = { ...(wangPrevious ? wangDesignResponse(wangPrevious) : {}), ...wangInput };
  const wangCanvasJson = wangSerializeCanvas(wangValue.canvas_json);
  const wangImageValue = wangValue.image || '1024';
  const wangPreviewImage =
    typeof wangImageValue === 'string' && /^data:image\/(?:png|jpeg|webp);base64,/i.test(wangImageValue)
      ? '1024'
      : wangImageValue;
  const wangNow = new Date().toISOString();
  return {
    id: wangPrevious?.id || wangId(),
    user_id: wangOwner,
    title: wangText(wangValue.title, '作品标题', 150),
    subtitle: wangText(wangValue.subtitle, '副标题', 500, false),
    image: wangImage(wangPreviewImage),
    category: wangText(wangValue.category || 'poster', '作品分类', 80),
    width: wangNumber(wangValue.width, '画布宽度', 1080),
    height: wangNumber(wangValue.height, '画布高度', 1440),
    canvas_json: wangCanvasJson,
    created_at: wangPrevious?.created_at || wangNow,
    updated_at: wangNow,
  };
}

function wangCreateDesignService(wangDb) {
  const wangModel = wangCreateDesignModel(wangDb);

  function wangList(wangOwner, wangParams) {
    const wangPagination = wangPage(wangParams);
    const wangQuery = wangText(wangParams.get('q') || '', '搜索词', 200, false);
    const wangCategory = wangParams.get('category');
    const wangResult = wangModel.wangList(wangOwner, {
      ...wangPagination,
      query: wangQuery,
      category: wangCategory === 'all' ? null : wangCategory,
    });
    return { ...wangResult, items: wangResult.items.map(wangDesignResponse) };
  }

  function wangGet(wangOwner, wangDesignId) {
    const wangRecord = wangModel.wangFind(wangOwner, wangDesignId);
    if (!wangRecord) throw wangError(404, '作品不存在或无权访问');
    return wangDesignResponse(wangRecord);
  }

  function wangCreate(wangOwner, wangInput) {
    return wangDesignResponse(wangModel.wangCreate(wangValidateDesign(wangOwner, wangInput)));
  }

  function wangUpdate(wangOwner, wangDesignId, wangInput) {
    const wangRecord = wangModel.wangUpdate(wangOwner, wangDesignId, (wangPrevious) =>
      wangValidateDesign(wangOwner, wangInput, wangPrevious)
    );
    if (!wangRecord) throw wangError(404, '作品不存在或无权访问');
    return wangDesignResponse(wangRecord);
  }

  function wangRemove(wangOwner, wangDesignId) {
    if (!wangModel.wangRemove(wangOwner, wangDesignId)) throw wangError(404, '作品不存在或无权访问');
  }

  function wangRequireOwner(wangOwner, wangDesignId) {
    if (!wangModel.wangOwns(wangOwner, wangDesignId)) throw wangError(404, '作品不存在或无权访问');
  }

  return { wangList, wangGet, wangCreate, wangUpdate, wangRemove, wangRequireOwner };
}

module.exports = { wangCreateDesignService };
