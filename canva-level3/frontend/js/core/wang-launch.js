/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 项目服务入口 */
const wangBase =
  document.documentElement.dataset.wangRuntime === 'server'
    ? new URL('/', location.href).href
    : 'http://127.0.0.1:8206/';
const wangRequested = new URLSearchParams(location.search).get('next') || '';
const wangValid =
  /^(?:admin\/|[a-z-]+\.html)(?:\?[^#\r\n]*)?$/.test(wangRequested) && !/^launch\.html/.test(wangRequested);
const wangLink = document.getElementById('wang-launch-link');
const wangStatus = document.getElementById('wang-launch-status');
const wangCheck = document.getElementById('wang-launch-check');
const wangAdmin = /^admin\/(?:\?|$)/.test(wangRequested);
wangLink.href = new URL(wangValid ? wangRequested : './', wangBase).href;
if (wangAdmin) {
  document.title = '打开 PC 数据管理后台 · 灵感工坊';
  document.getElementById('wang-launch-heading').textContent = '打开 PC 数据管理后台';
  document.getElementById('wang-launch-intro').textContent =
    '后台数据由本机 8206 服务提供。请启动服务后使用管理员账号登录。';
  wangLink.textContent = '打开 PC 后台';
}
wangCheck.hidden = false;

// 只有项目服务正常响应时才离开启动说明页。
async function wangOpenWhenReady() {
  wangCheck.disabled = true;
  wangStatus.textContent = '正在检查本机服务…';
  try {
    const wangResponse = await fetch(new URL('api/health', wangBase), {
      cache: 'no-store',
      credentials: 'omit',
      signal: AbortSignal.timeout(2200),
    });
    const wangResult = await wangResponse.json();
    if (wangResponse.status === 503 && wangResult.code === 503 && wangResult.message) {
      wangStatus.textContent = wangResult.message;
      return;
    }
    if (!wangResponse.ok || wangResult.data?.service !== 'canva-level3') throw new Error('项目服务不可用');
    location.replace(wangLink.href);
  } catch {
    wangStatus.textContent = '尚未连接到项目服务。启动后可重新检查或直接打开入口。';
  } finally {
    wangCheck.disabled = false;
  }
}
wangCheck.addEventListener('click', wangOpenWhenReady);
wangOpenWhenReady();
