/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 注册、登录及会话规则 */

const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { wangCreateAuthModel } = require('../models/auth');
const { wangError } = require('../utils/http');
const { wangId, wangText } = require('../utils/validation');

const wangSessionCookie = 'wangSession';
const wangSessionSeconds = 7 * 86400;
// 将密码派生交给 Node 工作线程，避免登录、注册时阻塞其他页面请求。
const wangScrypt = promisify(scrypt);

function wangCookieToken(wangReq) {
  const wangPrefix = `${wangSessionCookie}=`;
  const wangCookie = (wangReq.headers.cookie || '')
    .split(';')
    .map((wangPart) => wangPart.trim())
    .find((wangPart) => wangPart.startsWith(wangPrefix));
  if (!wangCookie) return null;
  try {
    const wangToken = decodeURIComponent(wangCookie.slice(wangPrefix.length));
    return /^[a-f0-9]{64}$/.test(wangToken) ? wangToken : null;
  } catch {
    return null;
  }
}

function wangRequestToken(wangReq) {
  return (wangReq.headers.authorization || '').match(/^Bearer (\S+)$/)?.[1] || wangCookieToken(wangReq);
}

function wangTokenHash(wangToken) {
  return createHash('sha256').update(wangToken).digest('hex');
}

function wangPublicUser(wangUser) {
  return { id: wangUser.id, username: wangUser.username, name: wangUser.name, role: wangUser.role };
}

function wangCreateAuthService(wangDb) {
  const wangUsers = wangCreateAuthModel(wangDb);

  function wangOpenSession(wangUserId) {
    const wangToken = randomBytes(32).toString('hex');
    wangUsers.wangCreateSession(wangTokenHash(wangToken), wangUserId, Date.now(), wangSessionSeconds * 1000);
    return wangToken;
  }

  function wangRequireUser(wangReq, wangOptions = {}) {
    const wangToken = wangOptions.cookieOnly ? wangCookieToken(wangReq) : wangRequestToken(wangReq);
    if (!wangToken) throw wangError(401, '请先注册或登录');
    const wangAccount = wangUsers.wangSessionUser(wangTokenHash(wangToken), Date.now());
    if (!wangAccount) throw wangError(401, '登录已失效，请重新登录');
    if (wangOptions.admin && wangAccount.role !== 'admin') throw wangError(403, '仅管理员可以执行此操作');
    return wangAccount;
  }

  async function wangRegister(wangInput) {
    const wangUsername = wangText(wangInput.username, '用户名', 32);
    const wangPassword = wangText(wangInput.password, '密码', 128);
    if (!/^[\p{L}\p{N}_-]{3,32}$/u.test(wangUsername)) {
      throw wangError(400, '用户名须为3至32个文字、数字、横线或下划线');
    }
    if (wangPassword.length < 8) throw wangError(400, '密码至少8位');
    const wangName = wangText(wangInput.name || wangUsername, '显示名称', 80);
    const wangSalt = randomBytes(16).toString('hex');
    const wangPasswordHash = (await wangScrypt(wangPassword, wangSalt, 64)).toString('hex');
    const wangUserId = wangId();

    try {
      // 首个账户的角色分配、用户写入和初始会话在同一个事务内完成。
      return wangUsers.wangWrite(() => {
        const wangRole = wangUsers.wangUserCount() === 0 ? 'admin' : 'user';
        const wangAccount = { id: wangUserId, username: wangUsername, name: wangName, role: wangRole };
        wangUsers.wangCreateUser({
          ...wangAccount,
          passwordHash: wangPasswordHash,
          salt: wangSalt,
          createdAt: new Date().toISOString(),
        });
        return { token: wangOpenSession(wangUserId), user: wangAccount };
      });
    } catch (wangProblem) {
      if (wangProblem.errcode === 2067 && wangProblem.message.includes('wang_users.username')) {
        throw wangError(409, '用户名已被注册');
      }
      throw wangProblem;
    }
  }

  async function wangLogin(wangInput, wangOptions = {}) {
    const wangUsername = wangText(wangInput.username, '用户名', 32);
    const wangPassword = wangText(wangInput.password, '密码', 128);
    const wangRecord = wangUsers.wangCredentials(wangUsername);
    const wangCandidate = await wangScrypt(
      wangPassword,
      wangRecord?.password_salt || 'invalid-user-salt',
      64
    );
    const wangSavedHash = Buffer.from(wangRecord?.password_hash || '', 'hex');
    if (
      !wangRecord ||
      wangSavedHash.length !== wangCandidate.length ||
      !timingSafeEqual(wangCandidate, wangSavedHash)
    ) {
      throw wangError(401, '用户名或密码不正确');
    }
    if (wangOptions.admin && wangRecord.role !== 'admin')
      throw wangError(403, '此账号没有管理权限，请使用管理员账号登录');
    const wangToken = wangUsers.wangWrite(() => wangOpenSession(wangRecord.id));
    return { token: wangToken, user: wangPublicUser(wangRecord) };
  }

  function wangLogout(wangReq) {
    const wangTokens = new Set([wangRequestToken(wangReq), wangCookieToken(wangReq)].filter(Boolean));
    if (!wangTokens.size) return;
    wangUsers.wangWrite(() => {
      for (const wangToken of wangTokens) wangUsers.wangRemoveSession(wangTokenHash(wangToken));
    });
  }

  return { wangRegister, wangLogin, wangLogout, wangRequireUser };
}

module.exports = { wangCreateAuthService, wangSessionCookie, wangSessionSeconds };
