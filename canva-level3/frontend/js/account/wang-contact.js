/* 学号：24002120206 姓名：王乐 —— 联系表单提交提示脚本 日期：2026-12-02 */
(() => {
  const wangContactForm = document.querySelector('#wang-contact-form');
  if (!wangContactForm) return;
  const wangStatus = document.querySelector('#wang-form-status');
  const wangButton = wangContactForm.querySelector('[type=submit]');

  if (window.wangLocalAccountMode) {
    wangButton.disabled = true;
    wangStatus.textContent = '直接打开 HTML 时可查看联系信息。提交留言需访问运行中的服务版。';
    return;
  }

  wangContactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      wangButton.disabled = true;
      const wangData = Object.fromEntries(new FormData(wangContactForm));
      await wangService('/api/messages', { method: 'POST', body: wangData });
      wangStatus.textContent = '留言已保存，感谢你的建议！';
      wangContactForm.reset();
    } catch (wangError) {
      wangStatus.textContent = wangError.message;
    } finally {
      wangButton.disabled = false;
    }
  });
})();
