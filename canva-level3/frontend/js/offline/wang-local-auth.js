/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — HTML 文件的浏览器本地账号 */
(() => {
  if (!window.wangLocalAccountMode) return;

  const wangDatabaseName = `inspiration-studio-local:${new URL('.', location.href).href}`;
  const wangIterations = 600000;
  const wangSessionKey = 'current';
  let wangConnection;

  function wangLocalError(wangStatus, wangMessage) {
    return Object.assign(new Error(wangMessage), { status: wangStatus });
  }

  function wangOpenDatabase() {
    if (!wangConnection) {
      wangConnection = new Promise((wangResolve, wangReject) => {
        const wangRequest = indexedDB.open(wangDatabaseName, 1);
        wangRequest.onupgradeneeded = () => {
          wangRequest.result.createObjectStore('accounts', { keyPath: 'key' });
          wangRequest.result.createObjectStore('session');
        };
        wangRequest.onsuccess = () => {
          const wangDb = wangRequest.result;
          wangDb.onversionchange = () => {
            wangDb.close();
            wangConnection = null;
          };
          wangResolve(wangDb);
        };
        wangRequest.onerror = () => wangReject(wangRequest.error);
      }).catch(() => {
        wangConnection = null;
        throw wangLocalError(503, '此浏览器无法打开本地账号存储，请检查站点的存储权限。');
      });
    }
    return wangConnection;
  }

  async function wangUseStores(wangStores, wangMode, wangOperation) {
    const wangDb = await wangOpenDatabase();
    return new Promise((wangResolve, wangReject) => {
      const wangTransaction = wangDb.transaction(wangStores, wangMode);
      const wangResult = wangOperation(wangTransaction);
      wangTransaction.oncomplete = () => wangResolve(wangResult?.result);
      wangTransaction.onabort = () => {
        const wangCause = wangResult?.error || wangTransaction.error;
        wangReject(
          wangCause?.name === 'ConstraintError'
            ? wangLocalError(409, '这个用户名已注册。可以直接登录，或换一个用户名。')
            : wangLocalError(503, '本地账号数据读写失败，请检查浏览器的存储设置。')
        );
      };
    });
  }

  function wangRequireCrypto() {
    if (!window.crypto?.subtle) {
      throw wangLocalError(503, '此浏览器无法验证本地密码。请用 Edge 或 Chrome 的普通窗口直接打开 HTML。');
    }
  }

  async function wangPasswordHash(wangPassword, wangSalt) {
    wangRequireCrypto();
    const wangKey = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(wangPassword),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    return new Uint8Array(
      await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: wangSalt, iterations: wangIterations },
        wangKey,
        256
      )
    );
  }

  function wangPublicUser(wangRecord) {
    const { id, username, name } = wangRecord;
    return { id, username, name, role: 'user', local: true };
  }

  async function wangRegister({ username, password, name }) {
    wangRequireCrypto();
    const wangKey = username.trim().toLowerCase();
    const wangSalt = crypto.getRandomValues(new Uint8Array(16));
    const wangRecord = {
      key: wangKey,
      id: crypto.randomUUID(),
      username: username.trim(),
      name: name || username.trim(),
      salt: wangSalt,
      hash: await wangPasswordHash(password.trim(), wangSalt),
    };
    await wangUseStores(['accounts', 'session'], 'readwrite', (wangTransaction) => {
      const wangInsert = wangTransaction.objectStore('accounts').add(wangRecord);
      wangTransaction.objectStore('session').put(wangKey, wangSessionKey);
      return wangInsert;
    });
    return { user: wangPublicUser(wangRecord) };
  }

  async function wangLogin({ username, password }) {
    const wangKey = username.trim().toLowerCase();
    const wangRecord = await wangUseStores('accounts', 'readonly', (wangTransaction) =>
      wangTransaction.objectStore('accounts').get(wangKey)
    );
    if (!wangRecord) throw wangLocalError(401, '此浏览器中没有这个本地账号，请先注册。');
    const wangHash = await wangPasswordHash(password.trim(), wangRecord.salt);
    let wangDifference = 0;
    for (let wangIndex = 0; wangIndex < wangHash.length; wangIndex++) {
      wangDifference |= wangHash[wangIndex] ^ wangRecord.hash[wangIndex];
    }
    if (wangDifference) throw wangLocalError(401, '用户名或密码不正确。');
    await wangUseStores('session', 'readwrite', (wangTransaction) =>
      wangTransaction.objectStore('session').put(wangKey, wangSessionKey)
    );
    return { user: wangPublicUser(wangRecord) };
  }

  function wangCurrentUser() {
    return wangUseStores(['session', 'accounts'], 'readonly', (wangTransaction) => {
      const wangUser = { result: null };
      const wangSession = wangTransaction.objectStore('session').get(wangSessionKey);
      wangSession.onsuccess = () => {
        if (!wangSession.result) return;
        const wangAccount = wangTransaction.objectStore('accounts').get(wangSession.result);
        wangAccount.onsuccess = () => {
          if (wangAccount.result) wangUser.result = wangPublicUser(wangAccount.result);
        };
      };
      return wangUser;
    });
  }

  function wangLogout() {
    return wangUseStores('session', 'readwrite', (wangTransaction) =>
      wangTransaction.objectStore('session').delete(wangSessionKey)
    );
  }

  window.wangLocalAuth = {
    register: wangRegister,
    login: wangLogin,
    currentUser: wangCurrentUser,
    logout: wangLogout,
  };
})();
