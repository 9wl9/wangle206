/* 姓名：王乐 学号：24002120206 日期：2026-12-13 — 留言提交业务 */
const { wangCreateMessageModel } = require('../models/message');
const { wangError } = require('../utils/http');
const { wangId, wangText } = require('../utils/validation');

function wangCreateMessageService(wangDb) {
  const wangModel = wangCreateMessageModel(wangDb);

  function wangSubmit(wangInput) {
    const wangName = wangText(wangInput.name, '姓名', 80);
    const wangEmail = wangText(wangInput.email, '邮箱', 150);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wangEmail)) throw wangError(400, '邮箱格式不正确');
    const wangContent = wangText(wangInput.content || wangInput.message, '留言', 3000);
    const wangMessageId = wangId();
    wangModel.wangCreate({
      id: wangMessageId,
      name: wangName,
      email: wangEmail,
      content: wangContent,
      createdAt: new Date().toISOString(),
    });
    return { id: wangMessageId };
  }

  return { wangSubmit };
}

module.exports = { wangCreateMessageService };
