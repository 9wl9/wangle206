/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 静态资源、页面会话及 PC 后台入口 */
const { realpathSync } = require('node:fs');
const { readFile, realpath } = require('node:fs/promises');
const { extname, isAbsolute, relative, resolve, sep } = require('node:path');
const { wangFrontendRoot } = require('../config');
const { wangError, wangRedirect } = require('../utils/http');

const wangPublicPages = new Set(['login.html', 'register.html', 'admin/manage.html']);
const wangAdminAliases = new Set(['/admin', '/admin.html', '/admin/index.html']);
const wangAllowedFiles = [
  /^[\w-]+\.html$/,
  /^css\/[\w-]+\.css$/,
  /^js\/(?:(?:core|home|catalog|studio|account)\/)?[\w-]+\.js$/,
  /^images\/[\w.-]+\.(?:jpe?g|png|gif|webp|svg)$/,
  /^admin\/[\w-]+\.(?:html|css|js)$/,
];
const wangContentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};
const wangPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
].join('; ');

// 直开版目录及旧版同名脚本均不可通过 HTTP 获取。
function wangCheckFile(wangName) {
  if (/^js\/(?:offline\/|wang-(?:local-auth|offline-(?:api|catalog|images))\.js$)/i.test(wangName)) {
    throw wangError(404, '资源不存在');
  }
  if (wangName.includes('..') || !wangAllowedFiles.some((wangPattern) => wangPattern.test(wangName))) {
    throw wangError(403, '资源访问被拒绝');
  }
}

async function wangReadFile(wangRoot, wangName) {
  try {
    const wangFile = await realpath(resolve(wangRoot, wangName));
    const wangActual = relative(wangRoot, wangFile).split(sep).join('/');
    if (isAbsolute(wangActual) || wangActual.toLowerCase() !== wangName.toLowerCase()) {
      throw wangError(403, '资源访问被拒绝');
    }
    return await readFile(wangFile);
  } catch (wangProblem) {
    if (wangProblem.status) throw wangProblem;
    throw wangError(404, '资源不存在');
  }
}

function wangCreateFrontend(wangAuth) {
  const wangRoot = realpathSync(wangFrontendRoot);
  return async function wangServeFrontend(wangReq, wangRes, wangPath, wangUrl) {
    if (wangReq.method !== 'GET' && wangReq.method !== 'HEAD') {
      throw wangError(405, '资源仅支持GET和HEAD');
    }
    if (wangAdminAliases.has(wangPath)) return wangRedirect(wangRes, '/admin/' + wangUrl.search);

    const wangName =
      wangPath === '/' ? 'index.html' : wangPath === '/admin/' ? 'admin/manage.html' : wangPath.slice(1);
    wangCheckFile(wangName);
    const wangExtension = extname(wangName);
    const wangIsPage = wangExtension === '.html';
    const wangIsImage = wangName.startsWith('images/');
    let wangUser;
    if (wangIsPage && !wangPublicPages.has(wangName)) {
      try {
        wangUser = wangAuth.wangRequireUser(wangReq, { cookieOnly: true });
      } catch (wangProblem) {
        if (wangProblem.status !== 401) throw wangProblem;
        const wangNext = encodeURIComponent(wangName + wangUrl.search);
        return wangRedirect(wangRes, `/login.html?next=${wangNext}`);
      }
    }
    if (wangIsImage) wangAuth.wangRequireUser(wangReq);

    let wangBuffer = await wangReadFile(wangRoot, wangName);
    if (wangIsPage) {
      // 只有通过服务端返回的页面才使用 SQLite 账号模式。
      const wangAccount = wangUser ? ` data-wang-user="${wangUser.id.replace(/[^a-zA-Z0-9_-]/g, '')}"` : '';
      const wangAttr = `$& data-wang-runtime="server"${wangAccount}`;
      wangBuffer = Buffer.from(wangBuffer.toString('utf8').replace(/<html(?=[\s>])/i, wangAttr));
      wangRes.setHeader('Content-Security-Policy', wangPolicy);
    }

    wangRes.writeHead(200, {
      'Content-Type': wangContentTypes[wangExtension],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': wangIsPage || wangIsImage ? 'private, no-store' : 'no-cache',
      'Referrer-Policy': 'same-origin',
    });
    wangRes.end(wangReq.method === 'HEAD' ? undefined : wangBuffer);
  };
}

module.exports = { wangCreateFrontend };
