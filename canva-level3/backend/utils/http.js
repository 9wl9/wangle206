/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 原生 HTTP 请求、响应与异常处理 */
function wangError(wangStatus, wangMessage) {
  return Object.assign(new Error(wangMessage), { status: wangStatus });
}

function wangSend(wangRes, wangStatus, wangData = null, wangMessage = 'ok') {
  wangRes.writeHead(wangStatus, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  wangRes.end(
    JSON.stringify({
      code: wangStatus < 400 ? 0 : wangStatus,
      message: wangMessage,
      data: wangData,
    })
  );
}

function wangRedirect(wangRes, wangLocation) {
  wangRes.writeHead(302, { 'Cache-Control': 'no-store', Location: wangLocation });
  wangRes.end();
}

// 同时约束声明长度和实际读取的字节数，超限时不再将数据缓存到内存。
async function wangBody(wangReq, wangLimit = 64 * 1024) {
  if (Number(wangReq.headers['content-length']) > wangLimit) {
    wangReq.resume();
    throw wangError(413, '请求体超过接口大小限制');
  }
  const wangChunks = [];
  let wangSize = 0;
  for await (const wangChunk of wangReq.iterator({ destroyOnReturn: false })) {
    wangSize += wangChunk.length;
    if (wangSize > wangLimit) {
      wangReq.resume();
      throw wangError(413, '请求体超过接口大小限制');
    }
    wangChunks.push(wangChunk);
  }

  let wangData;
  try {
    wangData = JSON.parse(Buffer.concat(wangChunks).toString('utf8') || '{}');
  } catch {
    throw wangError(400, '请求体须为JSON对象');
  }
  if (!wangData || typeof wangData !== 'object' || Array.isArray(wangData)) {
    throw wangError(400, '请求体须为JSON对象');
  }
  return wangData;
}

function wangHandleError(wangRes, wangProblem) {
  if (wangRes.headersSent) return wangRes.destroy();
  // SQLite 扩展错误码的低八位为主错误码，8 表示只读。
  if ((wangProblem.errcode & 255) === 8) {
    return wangSend(wangRes, 503, null, '项目数据库目前不可写。请使用可写目录中的数据库并重启项目服务。');
  }
  if (wangProblem.status) return wangSend(wangRes, wangProblem.status, null, wangProblem.message);
  console.error('服务器内部错误', wangProblem.message);
  return wangSend(wangRes, 500, null, '服务器内部错误，请稍后重试');
}

module.exports = { wangBody, wangError, wangSend, wangRedirect, wangHandleError };
