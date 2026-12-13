/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 首页模板与后台数据联动测试 */
const wangAssert = require('node:assert/strict');
const { once: wangOnce } = require('node:events');
const { test: wangTest, before: wangBefore, after: wangAfter } = require('node:test');

// 只操作本进程的内存库，避免触碰正在使用的账号、模板和设计。
process.env.WANG_DB_PATH = ':memory:';
const { wangCreateServer } = require('../backend/app');
const wangServer = wangCreateServer();
const wangOrigin = 'http://127.0.0.9:8206';
const wangRecent = '/api/templates?sort=recent&size=4';
const wangAdminPath = '/api/admin/templates';
let wangAdmin;
let wangMember;

async function wangRequest(wangPath, wangStatus, wangToken, wangMethod = 'GET', wangBody) {
  const wangHeaders = {};
  if (wangToken) wangHeaders.Authorization = `Bearer ${wangToken}`;
  if (wangBody) wangHeaders['Content-Type'] = 'application/json';
  const wangResponse = await fetch(wangOrigin + wangPath, {
    method: wangMethod,
    headers: wangHeaders,
    body: JSON.stringify(wangBody),
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  });
  const wangLabel = `${wangMethod} ${wangPath}`;
  wangAssert.equal(wangResponse.status, wangStatus, wangLabel);
  const wangResult = await wangResponse.json();
  wangAssert.equal(wangResult.code, wangStatus < 400 ? 0 : wangStatus, wangLabel);
  return wangResult.data;
}

wangBefore(async () => {
  wangServer.listen(8206, '127.0.0.9');
  await wangOnce(wangServer, 'listening');
  const wangRegister = (wangUsername) =>
    wangRequest('/api/auth/register', 201, null, 'POST', {
      username: wangUsername,
      password: 'test-only-8206',
    });
  wangAdmin = (await wangRegister('catalog_admin')).token;
  wangMember = (await wangRegister('catalog_member')).token;
});

wangAfter(async () => {
  if (!wangServer.listening) return;
  wangServer.close();
  await wangOnce(wangServer, 'close');
});

wangTest('未登录无法读取模板，普通账号不能查看或修改后台数据', async () => {
  await wangRequest(wangRecent, 401);
  await wangRequest(wangAdminPath, 403, wangMember);
  await wangRequest(wangAdminPath, 403, wangMember, 'POST', {});
  await wangRequest(wangAdminPath, 200, wangAdmin);
});

wangTest('服务版不公开新旧目录中的直开版数据脚本', async () => {
  for (const wangPath of ['/js/offline/wang-offline-catalog.js', '/js/wang-offline-catalog.js']) {
    await wangRequest(wangPath, 404, wangAdmin);
  }
});

wangTest('首页卡片仅包含七个展示字段，默认列表与详情仍保留完整模板', async () => {
  const wangPath = '/api/templates?size=100&sort=recent';
  const wangCards = await wangRequest(wangPath + '&view=card', 200, wangMember);
  const wangFull = await wangRequest(wangPath, 200, wangMember);
  const wangFields = ['id', 'title', 'subtitle', 'image', 'alt', 'category', 'categoryLabel'];
  const wangExpected = wangFull.items.map((wangItem) =>
    Object.fromEntries(wangFields.map((wangKey) => [wangKey, wangItem[wangKey]]))
  );
  wangAssert.deepEqual(wangCards, { ...wangFull, items: wangExpected });
  const wangFirst = wangFull.items[0];
  wangAssert.ok(wangFirst.size);
  const wangDetail = await wangRequest(`/api/templates/${wangFirst.id}`, 200, wangMember);
  wangAssert.deepEqual(wangDetail.item, wangFirst);
});

wangTest('发布、下架、重新发布和删除会同步影响首页、搜索与详情', async (wangContext) => {
  // 控制更新时间，验证同一毫秒按插入顺序排序，重新发布则按更新时间置顶。
  wangContext.mock.timers.enable({ apis: ['Date'], now: Date.now() + 1000 });
  const { category: wangCategory, image: wangImage } = (await wangRequest(wangRecent, 200, wangMember))
    .items[0];
  const wangCreate = (wangId) =>
    wangRequest(wangAdminPath, 201, wangAdmin, 'POST', {
      id: wangId,
      title: wangId,
      category: wangCategory,
      image: wangImage,
      status: 'published',
    });
  const wangFirst = 'qa-release-first';
  const wangSecond = 'qa-release-second';
  const wangEditPath = `${wangAdminPath}/${wangFirst}`;
  const wangDetail = `/api/templates/${wangFirst}`;
  const wangSearch = () => wangRequest(`/api/templates?q=${wangFirst}`, 200, wangMember);
  const wangHome = async () => (await wangRequest(wangRecent, 200, wangMember)).items;
  await wangCreate(wangFirst);
  await wangCreate(wangSecond);
  const wangCards = await wangHome();
  wangAssert.deepEqual(
    wangCards.slice(0, 2).map((wangItem) => wangItem.id),
    [wangSecond, wangFirst]
  );
  for (const wangCard of wangCards) {
    for (const wangField of ['status', 'metadata_json', 'updated_at', 'category_label', 'rowid']) {
      wangAssert.ok(!Object.hasOwn(wangCard, wangField), `前台不应返回 ${wangField}`);
    }
  }

  await wangRequest(wangEditPath, 200, wangAdmin, 'PATCH', { status: 'draft' });
  wangAssert.ok(!(await wangHome()).some((wangItem) => wangItem.id === wangFirst));
  wangAssert.equal((await wangSearch()).total, 0);
  await wangRequest(wangDetail, 404, wangMember);

  wangContext.mock.timers.tick(1000);
  await wangRequest(wangEditPath, 200, wangAdmin, 'PATCH', { status: 'published', title: '重新发布' });
  const wangTop = (await wangHome())[0];
  wangAssert.equal(wangTop.id, wangFirst);
  wangAssert.equal(wangTop.title, '重新发布');
  wangAssert.deepEqual((await wangSearch()).items, [wangTop]);
  wangAssert.deepEqual((await wangRequest(wangDetail, 200, wangMember)).item, wangTop);

  await wangRequest(wangEditPath, 200, wangAdmin, 'DELETE');
  wangAssert.equal((await wangHome())[0].id, wangSecond);
  wangAssert.equal((await wangSearch()).total, 0);
  await wangRequest(wangDetail, 404, wangMember);
});
