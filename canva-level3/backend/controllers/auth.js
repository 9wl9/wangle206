/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 认证接口与浏览器会话 */
const { wangBody, wangSend } = require('../utils/http');
const { wangSessionCookie, wangSessionSeconds } = require('../services/auth');

function wangSetSessionCookie(wangReq, wangRes, wangToken = '') {
  const wangSecure = wangReq.socket.encrypted ? '; Secure' : '';
  const wangMaxAge = wangToken ? wangSessionSeconds : 0;
  wangRes.setHeader(
    'Set-Cookie',
    `${wangSessionCookie}=${wangToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${wangMaxAge}${wangSecure}`
  );
}

function wangCreateAuthController(wangAuth) {
  async function wangRegister(wangReq, wangRes) {
    const wangAccount = await wangAuth.wangRegister(await wangBody(wangReq));
    wangSetSessionCookie(wangReq, wangRes, wangAccount.token);
    return wangSend(wangRes, 201, wangAccount, '注册成功');
  }

  async function wangLogin(wangReq, wangRes, wangAdmin = false) {
    const wangAccount = await wangAuth.wangLogin(await wangBody(wangReq), { admin: wangAdmin });
    wangSetSessionCookie(wangReq, wangRes, wangAccount.token);
    return wangSend(wangRes, 200, wangAccount, '登录成功');
  }

  function wangCurrentUser(wangReq, wangRes) {
    return wangSend(wangRes, 200, { user: wangAuth.wangRequireUser(wangReq) });
  }

  function wangLogout(wangReq, wangRes) {
    wangAuth.wangLogout(wangReq);
    wangSetSessionCookie(wangReq, wangRes);
    return wangSend(wangRes, 200, null, '已退出');
  }

  return { wangRegister, wangLogin, wangCurrentUser, wangLogout };
}

module.exports = { wangCreateAuthController };
