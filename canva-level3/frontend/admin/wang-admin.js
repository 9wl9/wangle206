/* 姓名：王乐 学号：24002120206 日期：2026-12-10 — PC 数据表与管理员会话 */
(async () => {
  const wangRoot = document.querySelector('[data-admin-live]');
  if (!wangRoot) return;
  const wangEscape = wangEscapeHtml;
  const wangStatus = document.querySelector('[data-admin-status]');
  const wangRows = document.querySelector('[data-admin-rows]');
  const wangHeadings = document.querySelector('[data-admin-headings]');
  const wangPrev = document.querySelector('[data-admin-prev]');
  const wangNext = document.querySelector('[data-admin-next]');
  const wangState = { entity: 'templates', page: 1, size: 10, q: '' };
  const wangLabels = { templates: '模板', categories: '分类', assets: '素材' };
  const wangColumns = {
    templates: ['标识', '名称与说明', '分类', '发布状态', '更新时间', '操作'],
    categories: ['分类标识', '名称与说明', '适用范围', '操作'],
    assets: ['素材标识', '名称与说明', '分类', '图片编号', '更新时间', '操作'],
  };
  const wangSchemas = {
    templates: [
      ['id', '唯一标识', 'text', true],
      ['title', '模板名称', 'text', true],
      ['category', '分类标识', 'text', true],
      ['categoryLabel', '分类显示名', 'text'],
      ['image', '本地图片编号', 'text', true],
      ['alt', '图片替代说明', 'text'],
      ['subtitle', '副标题', 'text'],
      ['size', '建议尺寸', 'text'],
      ['badge', '推荐标记', 'text'],
      ['kicker', '详情页眉题', 'text'],
      ['summary', '模板介绍', 'textarea'],
      ['guide', '使用步骤', 'textarea'],
      ['use', '适用场景', 'textarea'],
      ['status', '发布状态', 'status'],
    ],
    categories: [
      ['id', '分类标识', 'text', true],
      ['name', '分类名称', 'text', true],
      ['type', '适用范围', 'type'],
      ['description', '分类说明', 'textarea'],
    ],
    assets: [
      ['id', '素材标识', 'text', true],
      ['name', '素材名称', 'text', true],
      ['category', '分类标识', 'text', true],
      ['categoryLabel', '分类显示名', 'text'],
      ['image', '本地图片编号', 'text', true],
      ['alt', '图片替代说明', 'text'],
    ],
  };
  const wangOptions = {
    status: { published: '已发布', draft: '草稿' },
    type: { template: '模板', asset: '素材', all: '模板和素材' },
  };
  const wangLimits = {
    title: 150,
    name: 120,
    category: 64,
    categoryLabel: 100,
    image: 8,
    alt: 300,
    subtitle: 300,
    size: 100,
  };
  const wangDialog = document.querySelector('[data-admin-dialog]');
  const wangForm = wangDialog.querySelector('form');
  let wangCanManage = false;
  let wangEditing;
  let wangListRequest = 0;

  const wangLoginView = document.querySelector('[data-admin-login-view]');
  const wangDeniedView = document.querySelector('[data-admin-denied-view]');
  const wangLoginForm = document.querySelector('[data-admin-login-form]');
  const wangLoginStatus = document.querySelector('[data-admin-login-status]');
  const wangLoginButton = wangLoginForm.querySelector('[type="submit"]');
  let wangEpoch = 0;

  // 清除旧版窗口凭证，管理操作使用服务端 HttpOnly Cookie。
  try {
    sessionStorage.removeItem('wangAdminToken');
  } catch {
    /* 管理登录不依赖浏览器存储。 */
  }

  // 退出、页面恢复和会话失效时立即丢弃管理数据及未完成请求的显示结果。
  function wangClearData() {
    wangEpoch++;
    wangCanManage = false;
    wangEditing = null;
    wangRows.replaceChildren();
    wangRows.setAttribute('aria-busy', 'false');
    wangStatus.textContent = '';
    document.querySelector('[data-admin-page]').textContent = '';
    document.querySelector('[data-admin-user]').textContent = '管理员';
    if (wangDialog.open) wangDialog.close();
    document.querySelector('[data-admin-fields]').replaceChildren();
  }
  function wangShowLogin(wangMessage = '') {
    wangClearData();
    wangRoot.hidden = true;
    wangDeniedView.hidden = true;
    wangLoginView.hidden = false;
    wangLoginStatus.textContent = wangMessage;
    wangLoginForm.elements.password.value = '';
  }
  function wangShowDenied() {
    wangShowLogin();
    wangRoot.hidden = true;
    wangLoginView.hidden = true;
    wangDeniedView.hidden = false;
  }
  // 同一站点的 Cookie 由浏览器发送，切换会话后忽略旧请求的成功或失败。
  async function wangAdminService(wangPath, wangRequestOptions = {}) {
    const wangRequestEpoch = wangEpoch;
    try {
      return await window.wangService(wangPath, {
        ...wangRequestOptions,
        auth: false,
        credentials: 'same-origin',
        cache: 'no-store',
      });
    } finally {
      if (wangRequestEpoch !== wangEpoch) {
        const wangError = new Error('管理会话已切换。');
        wangError.stale = true;
        throw wangError;
      }
    }
  }
  const wangHandleAccess = (wangError) => {
    if (wangError.stale) return true;
    if (wangError.status === 401) {
      wangShowLogin('管理登录已失效，请重新登录。');
      return true;
    }
    if (wangError.status === 403) {
      wangShowDenied();
      return true;
    }
    return false;
  };

  function wangRenderHeadings() {
    wangHeadings.replaceChildren(
      ...wangColumns[wangState.entity].map((wangTitle) => {
        const wangCell = document.createElement('th');
        wangCell.scope = 'col';
        wangCell.textContent = wangTitle;
        return wangCell;
      })
    );
  }

  function wangRenderRows(wangItems) {
    const wangEntity = wangState.entity;
    if (!wangItems.length) {
      wangRows.innerHTML = `<tr><td colspan="${wangColumns[wangEntity].length}" class="wang-empty-state">未找到记录</td></tr>`;
      return;
    }
    wangRows.innerHTML = wangItems
      .map((wangItem) => {
        const wangId = wangEscape(wangItem.id);
        const wangName = wangEscape(wangItem.title || wangItem.name);
        const wangDetails = wangEscape(wangItem.subtitle || wangItem.description || wangItem.alt || '');
        const wangActions = `<td><div class="wang-admin-row-actions"><button type="button" data-edit="${wangId}">编辑</button><button type="button" data-delete="${wangId}">删除</button></div></td>`;
        const wangIdentity = `<td>${wangId}</td><td><strong>${wangName}</strong>${wangDetails ? `<small>${wangDetails}</small>` : ''}</td>`;
        if (wangEntity === 'categories') {
          const wangType = wangEscape(wangOptions.type[wangItem.type] || '—');
          return `<tr>${wangIdentity}<td>${wangType}</td>${wangActions}</tr>`;
        }
        const wangCategory = wangEscape(wangItem.categoryLabel || wangItem.category || '—');
        const wangDate = wangItem.updated_at ? new Date(wangItem.updated_at) : null;
        const wangDateText =
          wangDate && !Number.isNaN(wangDate.getTime())
            ? wangDate.toLocaleString('zh-CN', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false,
              })
            : '—';
        const wangDetailColumn =
          wangEntity === 'templates'
            ? `<span class="wang-badge wang-badge-${wangItem.status === 'published' ? 'published' : 'draft'}">${wangItem.status === 'published' ? '已发布' : '草稿'}</span>`
            : wangEscape(wangItem.image || '—');
        return `<tr>${wangIdentity}<td>${wangCategory}</td><td>${wangDetailColumn}</td><td>${wangEscape(wangDateText)}</td>${wangActions}</tr>`;
      })
      .join('');
  }

  const wangLoad = async () => {
    if (!wangCanManage) return;
    const wangRequest = ++wangListRequest;
    const { entity: wangEntity, q: wangQuery, page: wangPage, size: wangSize } = wangState;
    wangRows.setAttribute('aria-busy', 'true');
    wangPrev.disabled = true;
    wangNext.disabled = true;
    wangStatus.textContent = '正在载入…';
    try {
      const wangParams = new URLSearchParams({ q: wangQuery, page: wangPage, size: wangSize });
      const wangData = await wangAdminService(`/api/admin/${wangEntity}?${wangParams}`);
      if (wangRequest !== wangListRequest) return;
      const wangPages = Math.max(1, Math.ceil(wangData.total / wangSize));
      if (wangPage > wangPages) {
        wangState.page = wangPages;
        return wangLoad();
      }
      wangRenderRows(wangData.items);
      document.querySelector('[data-admin-page]').textContent =
        `共 ${wangData.total} 条 · ${wangPage} / ${wangPages} 页`;
      wangPrev.disabled = wangPage <= 1;
      wangNext.disabled = wangPage >= wangPages;
      wangStatus.textContent = '';
    } catch (wangError) {
      if (wangRequest === wangListRequest && !wangHandleAccess(wangError)) {
        wangRows.replaceChildren();
        document.querySelector('[data-admin-page]').textContent = '';
        wangStatus.textContent = wangError.message;
      }
    } finally {
      if (wangRequest === wangListRequest) wangRows.setAttribute('aria-busy', 'false');
    }
  };
  const wangOpenForm = (wangEntity, wangItem = null) => {
    if (!wangCanManage || wangDialog.open) return;
    wangEditing = { entity: wangEntity, id: wangItem?.id || null };
    document.querySelector('[data-admin-form-title]').textContent =
      `${wangItem ? '编辑' : '新增'}${wangLabels[wangEntity]}`;
    document.querySelector('[data-admin-fields]').innerHTML = wangSchemas[wangEntity]
      .map(([wangKey, wangLabel, wangType, wangRequired]) => {
        const wangValue = wangItem?.[wangKey] || '';
        let wangControl;
        if (wangType === 'textarea')
          wangControl = `<textarea name="${wangKey}" id="wang-field-${wangKey}" rows="3" maxlength="${wangKey === 'description' ? 500 : 2000}">${wangEscape(wangValue)}</textarea>`;
        else if (wangOptions[wangType])
          wangControl = `<select name="${wangKey}" id="wang-field-${wangKey}">${Object.entries(
            wangOptions[wangType]
          )
            .map(
              ([wangOption, wangText]) =>
                `<option value="${wangOption}" ${wangValue === wangOption ? 'selected' : ''}>${wangText}</option>`
            )
            .join('')}</select>`;
        else {
          const wangLimit =
            wangKey === 'id'
              ? wangEntity === 'categories'
                ? 64
                : 100
              : wangKey === 'name' && wangEntity === 'categories'
                ? 80
                : wangLimits[wangKey] || 2000;
          wangControl = `<input id="wang-field-${wangKey}" name="${wangKey}" value="${wangEscape(wangValue)}" ${wangRequired ? 'required' : ''} ${wangKey === 'id' ? 'pattern="[A-Za-z0-9_\\-]+"' : ''} ${wangKey === 'image' ? 'pattern="[0-9]{3,8}" inputmode="numeric"' : ''} ${wangKey === 'id' && wangItem ? 'readonly' : ''} maxlength="${wangLimit}">`;
        }
        return `<div class="wang-form-item"><label for="wang-field-${wangKey}">${wangLabel}${wangRequired ? ' *' : ''}</label>${wangControl}</div>`;
      })
      .join('');
    wangForm.elements.namedItem('category')?.addEventListener('input', () => {
      wangForm.elements.namedItem('categoryLabel').value = '';
    });
    wangForm.querySelector('[data-admin-form-status]').textContent =
      wangEntity === 'categories'
        ? '分类标识用于列表筛选和内容关联。'
        : '分类显示名留空会沿用分类名称。填写现有本地图片编号，例如 1018。';
    wangDialog.showModal();
  };
  document.querySelector('[data-admin-tabs]').addEventListener('click', (wangEvent) => {
    const wangButton = wangEvent.target.closest('[data-entity]');
    if (!wangButton) return;
    wangState.entity = wangButton.dataset.entity;
    wangState.page = 1;
    wangState.q = '';
    document.querySelector('[data-admin-search]').value = '';
    document.querySelectorAll('[data-entity]').forEach((wangTab) => {
      const wangActive = wangTab === wangButton;
      wangTab.classList.toggle('wang-active', wangActive);
      wangTab.setAttribute('aria-pressed', String(wangActive));
    });
    const wangLabel = `${wangLabels[wangState.entity]}管理`;
    document.querySelector('[data-admin-content-title]').textContent = wangLabel;
    document.querySelector('[data-admin-add]').textContent = `新增${wangLabels[wangState.entity]}`;
    wangRows.replaceChildren();
    wangRenderHeadings();
    wangLoad();
  });
  document.querySelector('[data-admin-search-form]').addEventListener('submit', (wangEvent) => {
    wangEvent.preventDefault();
    wangState.q = document.querySelector('[data-admin-search]').value.trim();
    wangState.page = 1;
    wangLoad();
  });
  document.querySelector('[data-admin-add]').addEventListener('click', () => wangOpenForm(wangState.entity));
  wangPrev.addEventListener('click', () => {
    wangState.page--;
    wangLoad();
  });
  wangNext.addEventListener('click', () => {
    wangState.page++;
    wangLoad();
  });
  wangRows.addEventListener('click', async (wangEvent) => {
    if (!wangCanManage || wangRows.getAttribute('aria-busy') === 'true') return;
    const wangEntity = wangState.entity;
    const wangEdit = wangEvent.target.closest('[data-edit]');
    const wangDelete = wangEvent.target.closest('[data-delete]');
    if (!wangEdit && !wangDelete) return;
    const wangButton = wangEdit || wangDelete;
    const wangPath = `/api/admin/${wangEntity}/${encodeURIComponent(wangButton.dataset.edit || wangButton.dataset.delete)}`;
    wangButton.disabled = true;
    try {
      if (wangEdit) {
        const { item: wangItem } = await wangAdminService(wangPath);
        if (wangEntity === wangState.entity) wangOpenForm(wangEntity, wangItem);
      } else if (confirm('确定删除这条记录？')) {
        await wangAdminService(wangPath, { method: 'DELETE' });
        await wangLoad();
      }
    } catch (wangError) {
      if (!wangHandleAccess(wangError)) wangStatus.textContent = wangError.message;
    } finally {
      wangButton.disabled = false;
    }
  });
  wangDialog
    .querySelectorAll('[data-admin-cancel]')
    .forEach((wangButton) => wangButton.addEventListener('click', () => wangDialog.close()));
  wangForm.addEventListener('submit', async (wangEvent) => {
    wangEvent.preventDefault();
    if (!wangCanManage || !wangEditing || !wangForm.reportValidity()) return;
    const { entity: wangEntity, id: wangEditingId } = wangEditing;
    const wangButton = wangForm.querySelector('[type="submit"]');
    wangButton.disabled = true;
    try {
      const wangBody = Object.fromEntries(new FormData(wangForm));
      await wangAdminService(
        `/api/admin/${wangEntity}${wangEditingId ? '/' + encodeURIComponent(wangEditingId) : ''}`,
        { method: wangEditingId ? 'PUT' : 'POST', body: wangBody }
      );
      wangDialog.close();
      await wangLoad();
    } catch (wangError) {
      if (!wangHandleAccess(wangError))
        wangForm.querySelector('[data-admin-form-status]').textContent = wangError.message;
    } finally {
      wangButton.disabled = false;
    }
  });
  // 服务端确认管理员角色后才显示表格和请求管理数据。
  async function wangAuthorize() {
    const { user: wangUser } = await wangAdminService('/api/auth/me');
    if (wangUser.role !== 'admin') {
      wangShowDenied();
      return;
    }
    wangCanManage = true;
    wangLoginView.hidden = true;
    wangDeniedView.hidden = true;
    wangRoot.hidden = false;
    document.querySelector('[data-admin-user]').textContent = wangUser.name || wangUser.username;
    await wangLoad();
  }
  wangLoginForm.addEventListener('submit', async (wangEvent) => {
    wangEvent.preventDefault();
    if (wangLoginButton.disabled || !wangLoginForm.reportValidity()) return;
    wangLoginButton.disabled = true;
    wangLoginStatus.textContent = '正在验证管理账号…';
    try {
      const wangInput = Object.fromEntries(new FormData(wangLoginForm));
      await wangAdminService('/api/admin/login', { method: 'POST', body: wangInput });
      await wangAuthorize();
      wangLoginForm.elements.password.value = '';
    } catch (wangError) {
      if (!wangError.stale) wangLoginStatus.textContent = wangError.message;
    } finally {
      wangLoginButton.disabled = false;
    }
  });
  document.querySelector('[data-admin-relogin]').addEventListener('click', () => wangShowLogin());
  document.querySelector('[data-admin-logout]').addEventListener('click', async (wangEvent) => {
    const wangButton = wangEvent.currentTarget;
    wangButton.disabled = true;
    try {
      await wangAdminService('/api/auth/logout', { method: 'POST' });
      wangShowLogin('已退出管理账号。');
    } catch (wangError) {
      if (!wangHandleAccess(wangError)) wangStatus.textContent = `退出未完成。${wangError.message}`;
    } finally {
      wangButton.disabled = false;
    }
  });
  document.querySelector('[data-admin-size]').addEventListener('change', (wangEvent) => {
    wangState.size = Number(wangEvent.target.value);
    wangState.page = 1;
    wangLoad();
  });
  document.querySelector('[data-admin-refresh]').addEventListener('click', async (wangEvent) => {
    const wangButton = wangEvent.currentTarget;
    wangButton.disabled = true;
    try {
      await wangLoad();
    } finally {
      wangButton.disabled = false;
    }
  });
  // 首次打开和从浏览器历史恢复时都从服务端重新确认角色。
  async function wangCheckSession() {
    wangShowLogin();
    wangLoginButton.disabled = true;
    wangLoginStatus.textContent = '正在检查管理登录状态…';
    try {
      await wangAuthorize();
    } catch (wangError) {
      if (wangError.status === 401) wangShowLogin();
      else if (!wangHandleAccess(wangError)) wangShowLogin(wangError.message);
    } finally {
      wangLoginButton.disabled = false;
    }
  }
  window.addEventListener('pagehide', () => wangShowLogin());
  window.addEventListener('pageshow', (wangEvent) => {
    if (wangEvent.persisted) wangCheckSession();
  });
  wangCheckSession();
})();
