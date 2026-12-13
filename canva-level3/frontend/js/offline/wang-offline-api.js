/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — 文件直开的公开目录和本地作品 */
(() => {
  if (location.protocol !== 'file:') return;

  const wangDatabaseName = `inspiration-studio-designs:${new URL('.', location.href).href}`;
  let wangDatabase;

  function wangError(wangStatus, wangMessage) {
    return Object.assign(new Error(wangMessage), { status: wangStatus });
  }

  function wangOpenDesigns() {
    if (!wangDatabase) {
      wangDatabase = new Promise((wangResolve, wangReject) => {
        const wangOpen = indexedDB.open(wangDatabaseName, 1);
        wangOpen.onupgradeneeded = () => {
          const wangStore = wangOpen.result.createObjectStore('designs', { keyPath: ['user_id', 'id'] });
          wangStore.createIndex('owner', 'user_id');
        };
        wangOpen.onerror = () => wangReject(wangError(503, '浏览器无法打开本地作品存储，请检查存储权限。'));
        wangOpen.onsuccess = () => {
          const wangDb = wangOpen.result;
          wangDb.onversionchange = () => {
            wangDb.close();
            wangDatabase = undefined;
          };
          wangResolve(wangDb);
        };
      }).catch((wangProblem) => {
        wangDatabase = undefined;
        throw wangProblem;
      });
    }
    return wangDatabase;
  }

  function wangRequest(wangOperation) {
    return new Promise((wangResolve, wangReject) => {
      wangOperation.onsuccess = () => wangResolve(wangOperation.result);
      wangOperation.onerror = () => wangReject(wangOperation.error);
    });
  }

  async function wangUseDesigns(wangMode, wangOperation) {
    const wangDb = await wangOpenDesigns();
    const wangTransaction = wangDb.transaction('designs', wangMode);
    const wangComplete = new Promise((wangResolve, wangReject) => {
      wangTransaction.oncomplete = wangResolve;
      wangTransaction.onabort = () => wangReject(wangTransaction.error);
    });
    try {
      const wangValue = await wangOperation(wangTransaction.objectStore('designs'));
      await wangComplete;
      return wangValue;
    } catch (wangProblem) {
      try {
        wangTransaction.abort();
      } catch {
        /* 事务可能已结束。 */
      }
      await wangComplete.catch(() => {});
      if (wangProblem?.status) throw wangProblem;
      if (wangProblem?.name === 'QuotaExceededError')
        throw wangError(507, '浏览器存储空间不足，请导出或删除部分本地作品后重试。');
      throw wangError(503, '本地作品读写失败，请检查浏览器的存储权限。');
    }
  }

  function wangList(wangItems, wangKind, wangParams) {
    const wangPage = Number(wangParams.get('page') || 1);
    const wangSize = Number(wangParams.get('size') || 20);
    if (
      !Number.isInteger(wangPage) ||
      wangPage < 1 ||
      wangPage > 1000000 ||
      !Number.isInteger(wangSize) ||
      wangSize < 1 ||
      wangSize > 100
    ) {
      throw wangError(400, '页码须为正整数，每页须为 1 至 100 条。');
    }
    const wangSearch = (wangParams.get('q') || '').trim().toLowerCase();
    if (wangSearch.length > 200) throw wangError(400, '搜索词不能超过 200 字。');
    const wangCategory = wangParams.get('category');
    const wangType = wangParams.get('type');
    const wangFiltered = wangItems.filter((wangItem) => {
      if (wangKind === 'categories' && wangType && wangItem.type !== wangType && wangItem.type !== 'all')
        return false;
      if (
        wangKind !== 'categories' &&
        wangCategory &&
        wangCategory !== 'all' &&
        wangItem.category !== wangCategory
      )
        return false;
      return (
        !wangSearch ||
        [
          wangItem.id,
          wangItem.title,
          wangItem.name,
          wangItem.subtitle,
          wangItem.alt,
          wangItem.description,
        ].some((wangValue) =>
          String(wangValue || '')
            .toLowerCase()
            .includes(wangSearch)
        )
      );
    });
    if (wangKind === 'designs')
      wangFiltered.sort((wangLeft, wangRight) => wangRight.updated_at.localeCompare(wangLeft.updated_at));
    // 离线目录按导入顺序保存，没有实时修改时间。后导入的模板排在前面。
    if (wangKind === 'templates' && ['newest', 'recent'].includes(wangParams.get('sort')))
      wangFiltered.reverse();
    const wangOffset = (wangPage - 1) * wangSize;
    let wangRows = wangFiltered.slice(wangOffset, wangOffset + wangSize);
    if (wangKind === 'templates' && wangParams.get('view') === 'card') {
      wangRows = wangRows.map(({ id, title, subtitle, alt, image, category, categoryLabel }) => ({
        id,
        title,
        subtitle,
        alt,
        image,
        category,
        categoryLabel,
      }));
    }
    return { items: wangRows, total: wangFiltered.length, page: wangPage, size: wangSize };
  }

  function wangBuildDesign(wangInput, wangOwner, wangOld) {
    const wangValue = { ...wangOld, ...wangInput };
    const wangTitle = String(wangValue.title || '').trim();
    if (!wangTitle || wangTitle.length > 150) throw wangError(400, '作品标题须为 1 至 150 字。');
    const wangWidth = Number(wangValue.width ?? 1080);
    const wangHeight = Number(wangValue.height ?? 1440);
    if (
      ![wangWidth, wangHeight].every(
        (wangSide) => Number.isInteger(wangSide) && wangSide >= 1 && wangSide <= 4096
      )
    ) {
      throw wangError(400, '画布宽高须为 1 至 4096 的整数。');
    }
    let wangCanvas = wangValue.canvas_json;
    if (typeof wangCanvas === 'string') {
      try {
        wangCanvas = JSON.parse(wangCanvas);
      } catch {
        throw wangError(400, '画布内容不是有效 JSON。');
      }
    }
    if (!wangCanvas || typeof wangCanvas !== 'object' || Array.isArray(wangCanvas))
      throw wangError(400, '画布内容不是有效对象。');
    if (JSON.stringify(wangCanvas).length > 8 * 1024 * 1024) throw wangError(413, '画布数据超过 8MB。');
    const wangImage =
      String(wangValue.image || '').match(/^(?:images\/)?(?:photo-)?(\d{3,8})(?:\.jpg)?$/i)?.[1] || '1024';
    const wangTime = new Date().toISOString();
    return {
      id: wangOld?.id || crypto.randomUUID(),
      user_id: wangOwner,
      title: wangTitle,
      subtitle: String(wangValue.subtitle || '').slice(0, 500),
      image: wangImage,
      category: String(wangValue.category || 'poster').slice(0, 80),
      width: wangWidth,
      height: wangHeight,
      canvas_json: wangCanvas,
      created_at: wangOld?.created_at || wangTime,
      updated_at: wangTime,
    };
  }

  function wangDesignRequest(wangOwner, wangMethod, wangId, wangInput, wangParams) {
    if (!wangId) {
      if (wangMethod === 'GET')
        return wangUseDesigns('readonly', async (wangStore) =>
          wangList(await wangRequest(wangStore.index('owner').getAll(wangOwner)), 'designs', wangParams)
        );
      if (wangMethod === 'POST')
        return wangUseDesigns('readwrite', async (wangStore) => {
          const wangItem = wangBuildDesign(wangInput, wangOwner);
          await wangRequest(wangStore.add(wangItem));
          return { item: wangItem };
        });
      throw wangError(405, '本地作品接口不支持此操作。');
    }
    if (!['GET', 'PUT', 'PATCH', 'DELETE'].includes(wangMethod))
      throw wangError(405, '本地作品接口不支持此操作。');
    return wangUseDesigns(wangMethod === 'GET' ? 'readonly' : 'readwrite', async (wangStore) => {
      const wangKey = [wangOwner, wangId];
      const wangExisting = await wangRequest(wangStore.get(wangKey));
      if (!wangExisting) throw wangError(404, '本地作品不存在。');
      if (wangMethod === 'GET') return { item: wangExisting };
      if (wangMethod === 'DELETE') {
        await wangRequest(wangStore.delete(wangKey));
        return null;
      }
      const wangItem = wangBuildDesign(wangInput, wangOwner, wangExisting);
      await wangRequest(wangStore.put(wangItem));
      return { item: wangItem };
    });
  }

  window.wangOfflineService = async (wangPath, wangOptions, wangGetCatalog) => {
    wangOptions.signal?.throwIfAborted();
    // URL 只用于解析本地操作名，不发送网络请求。
    const wangUrl = new URL(wangPath, 'http://127.0.0.1:8206/');
    const wangMethod = (wangOptions.method || 'GET').toUpperCase();
    const wangAuth = await window.wangLoadLocalAuth();
    if (wangUrl.pathname === '/api/auth/logout' && wangMethod === 'POST') {
      await wangAuth.logout();
      return null;
    }
    const wangUser = await wangAuth.currentUser();
    wangOptions.signal?.throwIfAborted();
    if (!wangUser) throw wangError(401, '请先注册或登录本地账号。');
    if (wangUrl.pathname === '/api/auth/me' && wangMethod === 'GET') return { user: wangUser };
    const wangMatch = wangUrl.pathname.match(/^\/api\/(templates|categories|assets|designs)(?:\/([^/]+))?$/);
    if (!wangMatch) throw wangError(503, '此功能需要项目服务，直接打开 HTML 时仅可使用本地功能。');
    const [, wangKind, wangEncodedId] = wangMatch;
    const wangId = wangEncodedId ? decodeURIComponent(wangEncodedId) : '';
    if (wangKind === 'designs')
      return wangDesignRequest(wangUser.id, wangMethod, wangId, wangOptions.body, wangUrl.searchParams);
    if (wangMethod !== 'GET') throw wangError(405, '离线目录仅供浏览。');
    const wangCatalog = await wangGetCatalog();
    wangOptions.signal?.throwIfAborted();
    const wangItems = wangCatalog[wangKind];
    if (!wangId) return wangList(wangItems, wangKind, wangUrl.searchParams);
    const wangItem = wangItems.find((wangValue) => wangValue.id === wangId);
    if (!wangItem) throw wangError(404, '本地目录中没有这个条目。');
    return { item: wangItem };
  };
})();
