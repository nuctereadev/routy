import { t, getLang, setLang } from '../i18n.js?v=35';
import { getTheme, setTheme } from '../theme.js?v=35';
import { getData, resetData, exportData, importData } from '../store.js?v=35';
import { currentUser, updateProfile, logout } from '../auth.js?v=35';
import { openModal, toast, confirmDialog } from '../ui.js?v=35';
import { downloadJSON, escapeHtml as eh } from '../util.js?v=35';

export function render(mount){
  const u = currentUser();
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <h1 class="view__title">${t('settings.title')}</h1>
      <section class="card">
        <h2 class="card__title">${t('settings.profile')}</h2>
        <form id="profile-form" class="form-grid">
          <div class="field"><label>${t('settings.name')}</label><input name="name" value="${eh(u?.name||'')}"></div>
          <div class="field"><label>${t('settings.email')}</label><input name="email" value="${eh(u?.email||'')}"></div>
          <button type="submit" class="btn btn--primary">${t('settings.saveProfile')}</button>
        </form>
      </section>
      <section class="card">
        <h2 class="card__title">${t('settings.language')}</h2>
        <div class="seg">
          <button class="seg__btn ${getLang()==='fa'?'is-active':''}" data-lang="fa">${t('settings.fa')}</button>
          <button class="seg__btn ${getLang()==='en'?'is-active':''}" data-lang="en">${t('settings.en')}</button>
        </div>
      </section>
      <section class="card">
        <h2 class="card__title">${t('settings.theme')}</h2>
        <div class="seg">
          <button class="seg__btn ${getTheme()==='light'?'is-active':''}" data-theme="light">${t('settings.light')}</button>
          <button class="seg__btn ${getTheme()==='dark'?'is-active':''}" data-theme="dark">${t('settings.dark')}</button>
        </div>
      </section>
      <section class="card">
        <h2 class="card__title">${t('settings.notifications')}</h2>
        <p class="meta">${t('settings.notifPref')}</p>
        <button class="btn btn--ghost" id="enable-notif">${t('settings.enableNotif')}</button>
      </section>
      <section class="card">
        <h2 class="card__title">${t('settings.data')}</h2>
        <div class="row gap">
          <button class="btn btn--ghost" id="export-btn">${t('settings.export')}</button>
          <label class="btn btn--ghost">${t('settings.import')}<input type="file" id="import-file" accept="application/json" hidden></label>
          <button class="btn btn--danger" id="reset-btn">Reset data</button>
        </div>
      </section>
      <section class="card">
        <button class="btn btn--danger" id="logout-btn">${t('settings.logout')}</button>
      </section>
    </div>`;

  mount.querySelector('#profile-form').onsubmit = async e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    await updateProfile({ name: fd.get('name'), email: fd.get('email') });
    toast(t('common.success'));
  };
  mount.querySelectorAll('[data-lang]').forEach(b=> b.onclick = ()=>{
    setLang(b.dataset.lang);
    // also update html select in topbar
    const ls = document.getElementById('lang-select'); if(ls) ls.value = b.dataset.lang;
    // trigger main apply
    import('../main.js?v=35').then(()=>{});
    // apply
    import('../theme.js?v=35').then(m=>{ m.applyLang(); });
    import('../i18n.js?v=35').then(m=>{ m.applyLangToHtml? (m.applyLangToHtml()):null; });
    location.reload();
  });
  mount.querySelectorAll('[data-theme]').forEach(b=> b.onclick = ()=>{
    setTheme(b.dataset.theme);
    toast(t('common.success'));
  });
  mount.querySelector('#enable-notif').onclick = async ()=>{
    if('Notification' in window){
      const perm = await Notification.requestPermission();
      if(perm==='granted'){ toast('Notifications enabled'); import('../store.js?v=35').then(async s=>{ s.getData().settings.notifications=true; await s.saveSettingsData(s.getData().settings); }); }
      else toast('Permission denied','error');
    } else toast('Not supported','error');
  };
  mount.querySelector('#export-btn').onclick = ()=>{
    downloadJSON(exportData(), 'routy-data.json');
    toast(t('common.success'));
  };
  mount.querySelector('#import-file').onchange = async e=>{
    const file = e.target.files[0]; if(!file) return;
    const text = await file.text();
    try {
      const obj = JSON.parse(text);
      if(await confirmDialog(t('common.deleteConfirm'))){
        await importData(obj);
        toast(t('common.success'));
        location.reload();
      }
    } catch(err){ toast(t('common.error'),'error'); }
  };
  mount.querySelector('#reset-btn').onclick = async ()=>{
    if(await confirmDialog(t('common.deleteConfirm'))){ resetData(); toast(t('common.success')); location.reload(); }
  };
  mount.querySelector('#logout-btn').onclick = ()=>{ logout(); location.reload(); };
}