/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 目录内容校验、发布和响应字段 */

const { wangError } = require('../utils/http');
const { wangText, wangImage, wangId, wangPage } = require('../utils/validation');
const { wangCreateCatalogModel } = require('../models/catalog');

const wangMetaFields = ['badge', 'kicker', 'summary', 'guide', 'use'];
const wangPublicFields = {
  templates: [
    'id',
    'title',
    'subtitle',
    'image',
    'alt',
    'category',
    'categoryLabel',
    'size',
    ...wangMetaFields,
    'design',
  ],
  categories: ['id', 'name', 'description', 'type'],
  assets: ['id', 'name', 'category', 'categoryLabel', 'image', 'alt'],
};

function wangItem(wangKind, wangRow) {
  const wangResult =
    wangKind === 'templates' && wangRow.metadata_json
      ? { ...wangRow, ...JSON.parse(wangRow.metadata_json) }
      : { ...wangRow };
  delete wangResult.metadata_json;
  if (wangResult.category_label != null) {
    wangResult.categoryLabel = wangResult.category_label;
    delete wangResult.category_label;
  }
  return wangResult;
}

function wangFormatItem(wangKind, wangRow, wangAdmin) {
  const wangItemValue = wangItem(wangKind, wangRow);
  if (wangAdmin) return wangItemValue;

  const wangFields = wangPublicFields[wangKind].filter((wangField) =>
    Object.hasOwn(wangItemValue, wangField)
  );
  const wangPublic = Object.fromEntries(wangFields.map((wangField) => [wangField, wangItemValue[wangField]]));
  if (wangPublic.design) {
    const wangDesignFields = ['style', 'accent', 'ink'].filter(
      (wangField) => typeof wangPublic.design[wangField] === 'string'
    );
    wangPublic.design = Object.fromEntries(
      wangDesignFields.map((wangField) => [wangField, wangPublic.design[wangField]])
    );
  }
  return wangPublic;
}

function wangContentId(wangValue, wangLimit) {
  const wangResult = wangText(wangValue || wangId(), '标识', wangLimit);
  if (!/^[a-zA-Z0-9_-]+$/.test(wangResult)) {
    throw wangError(400, '标识仅允许英文、数字、横线和下划线');
  }
  return wangResult;
}

function wangCategoryValues(wangValue, wangOld) {
  const wangType = wangValue.type || 'template';
  if (!['template', 'asset', 'all'].includes(wangType)) {
    throw wangError(400, '分类类型无效');
  }
  return {
    id: wangOld?.id || wangContentId(wangValue.id, 64),
    name: wangText(wangValue.name, '分类名称', 80),
    description: wangText(wangValue.description, '分类说明', 500, false),
    type: wangType,
  };
}

function wangTemplateValues(wangValue, wangOld) {
  const wangStatus = wangValue.status || 'published';
  if (!['published', 'draft'].includes(wangStatus)) {
    throw wangError(400, '状态须为published或draft');
  }
  const wangMetadata = Object.fromEntries(
    wangMetaFields.map((wangField) => [wangField, wangText(wangValue[wangField], wangField, 2000, false)])
  );
  const wangPreviousDesign = JSON.parse(wangOld?.metadata_json || '{}').design;
  if (wangPreviousDesign) wangMetadata.design = wangPreviousDesign;

  return {
    title: wangText(wangValue.title, '模板名称', 150),
    subtitle: wangText(wangValue.subtitle, '副标题', 300, false),
    size: wangText(wangValue.size || '竖版 1080 × 1440', '画布规格', 100),
    status: wangStatus,
    metadata_json: JSON.stringify(wangMetadata),
  };
}

function wangCreateCatalogService(wangDb) {
  const wangModel = wangCreateCatalogModel(wangDb);

  function wangFindRecord(wangKind, wangId, wangAdmin) {
    const wangRecord = wangModel.wangFind(wangKind, wangId);
    if (!wangRecord || (wangKind === 'templates' && !wangAdmin && wangRecord.status !== 'published')) {
      throw wangError(404, '内容不存在');
    }
    return wangRecord;
  }

  function wangValues(wangKind, wangInput, wangOld) {
    const wangValue = { ...(wangOld ? wangItem(wangKind, wangOld) : {}), ...wangInput };
    if (wangKind === 'categories') return wangCategoryValues(wangValue, wangOld);

    const wangCategoryId = wangText(wangValue.category, '分类', 64);
    const wangCategory = wangModel.wangFind('categories', wangCategoryId);
    if (!wangCategory) throw wangError(400, '指定分类不存在');
    const wangKeepLabel = Object.hasOwn(wangInput, 'categoryLabel') || wangOld?.category === wangCategoryId;
    const wangLabel = wangText(wangKeepLabel ? wangValue.categoryLabel : '', '分类标签', 100, false);
    const wangCommon = {
      id: wangOld?.id || wangContentId(wangValue.id, 100),
      image: wangImage(wangValue.image || '1024'),
      category: wangCategoryId,
      category_label: wangLabel || wangCategory.name,
      alt: wangText(wangValue.alt, '图片描述', 300, false),
      updated_at: new Date().toISOString(),
    };
    if (wangKind === 'assets') {
      return { ...wangCommon, name: wangText(wangValue.name, '素材名称', 120) };
    }
    return { ...wangCommon, ...wangTemplateValues(wangValue, wangOld) };
  }

  function wangList(wangKind, wangSearchParams, wangAdmin) {
    const wangOptions = {
      ...wangPage(wangSearchParams),
      q: wangText(wangSearchParams.get('q') || '', '搜索词', 200, false),
      category: wangSearchParams.get('category'),
      type: wangSearchParams.get('type'),
      sort: wangSearchParams.get('sort'),
      cardOnly: !wangAdmin && wangKind === 'templates' && wangSearchParams.get('view') === 'card',
    };
    const { items: wangItems, ...wangPageInfo } = wangModel.wangList(wangKind, wangOptions, wangAdmin);
    return {
      items: wangItems.map((wangRow) => wangFormatItem(wangKind, wangRow, wangAdmin)),
      ...wangPageInfo,
    };
  }

  function wangGet(wangKind, wangId, wangAdmin) {
    return wangFormatItem(wangKind, wangFindRecord(wangKind, wangId, wangAdmin), wangAdmin);
  }

  function wangCreate(wangKind, wangInput) {
    const wangData = wangValues(wangKind, wangInput);
    try {
      wangModel.wangInsert(wangKind, wangData);
    } catch (wangProblem) {
      if (wangProblem.message.includes('UNIQUE')) throw wangError(409, 'ID已存在');
      throw wangProblem;
    }
    return wangGet(wangKind, wangData.id, true);
  }

  function wangUpdate(wangKind, wangId, wangInput) {
    const wangOld = wangFindRecord(wangKind, wangId, true);
    const wangData = wangValues(wangKind, wangInput, wangOld);
    wangModel.wangUpdate(wangKind, wangData, wangOld);
    return wangGet(wangKind, wangId, true);
  }

  function wangRemove(wangKind, wangId) {
    wangFindRecord(wangKind, wangId, true);
    try {
      wangModel.wangDelete(wangKind, wangId);
    } catch (wangProblem) {
      if (wangProblem.message.includes('FOREIGN KEY')) {
        throw wangError(409, '分类仍被模板或素材使用，不能删除');
      }
      throw wangProblem;
    }
  }

  return {
    wangFindRecord,
    wangList,
    wangGet,
    wangCreate,
    wangUpdate,
    wangRemove,
    wangCounts: wangModel.wangCounts,
  };
}

module.exports = { wangCreateCatalogService };
