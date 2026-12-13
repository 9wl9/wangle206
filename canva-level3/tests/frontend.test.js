/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 静态入口和离线目录回归测试 */
const { test: wangTest } = require('node:test');
const wangAssert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { resolve, relative, dirname, sep } = require('node:path');
const { runInNewContext } = require('node:vm');

const wangRoot = resolve(__dirname, '..', 'frontend');
const wangFiles = new Set(readdirSync(wangRoot, { recursive: true }));
const wangRead = (wangFile) => readFileSync(resolve(wangRoot, wangFile), 'utf8');

wangTest('前端页面和样式表只引用存在的本地脚本与样式', () => {
  for (const wangFile of wangFiles) {
    if (!/\.(html|css)$/.test(wangFile)) continue;
    const wangLinks = wangFile.endsWith('.html')
      ? /<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi
      : /@import\s+["']([^"']+)["']/gi;
    for (const [, wangLink] of wangRead(wangFile).matchAll(wangLinks)) {
      const wangName = relative(wangRoot, resolve(wangRoot, dirname(wangFile), wangLink));
      wangAssert.ok(wangFiles.has(wangName), wangFile + ' 找不到 ' + wangLink);
    }
  }
});

wangTest('直开版在无网络环境下提供首页卡片、完整详情和本地图片', async () => {
  const wangWindow = {
    wangLoadLocalAuth: async () => ({ currentUser: async () => ({ id: 'offline-test' }) }),
  };
  const wangContext = {
    window: wangWindow,
    location: { protocol: 'file:', href: 'file:///frontend/index.html' },
    URL,
  };
  for (const wangFile of ['wang-offline-catalog.js', 'wang-offline-api.js']) {
    runInNewContext(wangRead('js/offline/' + wangFile), wangContext, { filename: wangFile });
  }
  const wangCatalog = wangWindow.wangOfflineCatalog;
  const wangGet = (wangPath) => wangWindow.wangOfflineService(wangPath, {}, () => wangCatalog);
  const wangData = await wangGet('/api/templates?page=1&size=100&sort=recent&view=card');
  wangAssert.equal(wangData.total, wangCatalog.templates.length);
  const wangOrder = [...wangCatalog.templates].reverse().slice(0, 100);
  wangAssert.deepEqual(
    Array.from(wangData.items, (wangItem) => wangItem.id),
    wangOrder.map((wangItem) => wangItem.id)
  );
  for (const wangCard of wangData.items) {
    wangAssert.equal(Object.keys(wangCard).length, 7);
    wangAssert.ok(wangFiles.has('images' + sep + 'photo-' + wangCard.image + '.jpg'));
    const { item: wangDetail } = await wangGet('/api/templates/' + encodeURIComponent(wangCard.id));
    wangAssert.equal(wangDetail.title, wangCard.title);
    wangAssert.ok(wangDetail.size);
  }
});
