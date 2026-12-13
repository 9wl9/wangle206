/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 通用参数校验 */
const { randomUUID } = require('node:crypto');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { wangFrontendRoot } = require('../config');
const { wangError } = require('./http');

function wangText(wangValue, wangLabel, wangMax = 200, wangRequired = true) {
  if (typeof wangValue !== 'string') {
    if (!wangRequired && wangValue == null) return '';
    throw wangError(400, `${wangLabel}必须是文本`);
  }
  const wangResult = wangValue.trim();
  if ((wangRequired && !wangResult) || wangResult.length > wangMax) {
    throw wangError(400, `${wangLabel}不能为空且不能超过${wangMax}字`);
  }
  return wangResult;
}

function wangNumber(wangValue, wangLabel, wangFallback) {
  const wangResult = wangValue == null ? wangFallback : Number(wangValue);
  if (!Number.isInteger(wangResult) || wangResult < 1 || wangResult > 4096) {
    throw wangError(400, `${wangLabel}须为1至4096的整数`);
  }
  return wangResult;
}

function wangImage(wangValue) {
  const wangNumber = wangText(wangValue, '图片', 100)
    .replace(/^images\//, '')
    .replace(/^photo-/, '')
    .replace(/\.jpe?g$/i, '');
  if (!/^\d{3,8}$/.test(wangNumber)) throw wangError(400, '图片须使用本地编号或photo-编号.jpg');
  if (!existsSync(join(wangFrontendRoot, 'images', `photo-${wangNumber}.jpg`))) {
    throw wangError(400, '本地图片不存在');
  }
  return wangNumber;
}

function wangId() {
  return randomUUID();
}

function wangPage(wangParams) {
  const wangPageValue = Number(wangParams.get('page') || 1);
  const wangSize = Number(wangParams.get('size') || 20);
  if (
    !Number.isInteger(wangPageValue) ||
    wangPageValue < 1 ||
    wangPageValue > 1000000 ||
    !Number.isInteger(wangSize) ||
    wangSize < 1 ||
    wangSize > 100
  ) {
    throw wangError(400, 'page须为正整数，size须为1至100');
  }
  return { page: wangPageValue, size: wangSize };
}

module.exports = { wangText, wangNumber, wangImage, wangId, wangPage };
