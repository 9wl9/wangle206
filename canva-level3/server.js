/* 姓名：王乐 学号：24002120206 日期：2026-12-09 */
if (Number(process.versions.node.split('.')[0]) < 24) {
  console.error('启动需要 Node.js 24 或更高版本，当前版本为 ' + process.version);
  process.exit(1);
}

const { execFile: wangExecFile } = require('node:child_process');
const { wangCreateServer } = require('./backend/app');
const wangOpen = process.argv.includes('--open');
const wangDefaultPort = 8206;
const wangHost = wangOpen ? '127.0.0.1' : (process.env.HOST || '127.0.0.1');
const wangServer = wangCreateServer();

if (process.env.PORT && process.env.PORT !== String(wangDefaultPort)) {
  console.log(`项目端口固定为 ${wangDefaultPort}，已忽略 PORT 环境变量。`);
}

function wangOpenBrowser(wangUrl) {
  const wangCommand = process.platform === 'win32' ? 'rundll32.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  const wangArguments = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', wangUrl] : [wangUrl];
  wangExecFile(wangCommand, wangArguments, { windowsHide: true }, wangError => {
    if (wangError) console.log(`请在浏览器打开 ${wangUrl}`);
  });
}

function wangListen(wangPort) {
  function wangOnListen() {
    wangServer.removeListener('error', wangOnError);
    const wangUrl = `http://${wangHost === '0.0.0.0' ? '127.0.0.1' : wangHost}:${wangPort}/`;
    console.log(`可画课程项目已启动：${wangUrl}`);
    console.log(`PC管理后台：${wangUrl}admin/`);
    if (wangOpen) {
      console.log('浏览网站时请保持此窗口打开。按 Ctrl+C 可以停止服务。');
      wangOpenBrowser(wangUrl);
    }
  }

  function wangOnError(wangError) {
    wangServer.removeListener('listening', wangOnListen);
    console.error(`启动失败：${wangError.code === 'EADDRINUSE' ? `端口 ${wangPort} 已占用，请关闭旧服务后重试。` : wangError.message}`);
    process.exitCode = 1;
  }

  wangServer.once('error', wangOnError);
  wangServer.once('listening', wangOnListen);
  wangServer.listen(wangPort, wangHost);
}

wangListen(wangDefaultPort);
