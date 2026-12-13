/* 学号：24002120206 姓名：王乐 —— 个人设置本地保存脚本 日期：2026-12-02 */
(() => {
  const wangProfileForm = document.querySelector('#wang-profile-form');
  const wangPreferencesForm = document.querySelector('#wang-preferences-form');
  const wangNavLinks = [...document.querySelectorAll('[data-profile-nav]')];
  const wangPanels = [...document.querySelectorAll('.wang-settings-panel')];
  if (!wangProfileForm || !wangPreferencesForm) return;

  const wangSavedSettings = JSON.parse(localStorage.getItem('inspirationStudioSettings') || '{}');
  wangProfileForm.elements.name.value = wangSavedSettings.name || '';
  wangProfileForm.elements.email.value = wangSavedSettings.email || '';
  wangProfileForm.elements.bio.value = wangSavedSettings.bio || '';
  wangPreferencesForm.elements.category.value = wangSavedSettings.category || 'poster';
  wangPreferencesForm.elements.digest.checked = Boolean(wangSavedSettings.digest);

  const wangSetActiveLink = (id) => {
    wangNavLinks.forEach((link) => {
      const active = link.dataset.profileNav === id;
      link.classList.toggle('wang-active', active);
      link.setAttribute('aria-current', active ? 'page' : 'false');
    });
  };

  wangNavLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const targetId = link.dataset.profileNav;
      const target = document.getElementById(targetId);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      wangSetActiveLink(targetId);
    });
  });

  const wangObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          wangSetActiveLink(entry.target.id);
        }
      });
    },
    { rootMargin: '-10% 0px -25% 0px', threshold: 0.2 }
  );

  wangPanels.forEach((panel) => wangObserver.observe(panel));

  wangProfileForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const current = JSON.parse(localStorage.getItem('inspirationStudioSettings') || '{}');
    Object.assign(current, Object.fromEntries(new FormData(wangProfileForm)));
    localStorage.setItem('inspirationStudioSettings', JSON.stringify(current));
    document.querySelector('#wang-profile-status').textContent = '资料已保存在此浏览器中。';
  });

  wangPreferencesForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const current = JSON.parse(localStorage.getItem('inspirationStudioSettings') || '{}');
    current.category = wangPreferencesForm.elements.category.value;
    current.digest = wangPreferencesForm.elements.digest.checked;
    localStorage.setItem('inspirationStudioSettings', JSON.stringify(current));
    document.querySelector('#wang-preferences-status').textContent = '偏好已保存在此浏览器中。';
  });
})();
