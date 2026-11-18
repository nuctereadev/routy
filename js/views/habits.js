import { t } from '../i18n.js?v=28';
import { getData, addItem, updateItem, deleteItem } from '../store.js?v=28';
import { openModal, confirmDialog, toast } from '../ui.js?v=28';
import { escapeHtml as eh } from '../util.js?v=28';

export function render(mount){
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <header class="view__head">
        <h1 class="view__title">${t('habits.title')}</h1>
        <button class="btn btn--primary" id="btn-new-habit">${t('common.add')} +</button>
      </header>
      <div class="cards-grid" id="habits-list"></div>
    </div>`;

  const el = mount.querySelector('#habits-list');
  if(d.habits.length===0){
    el.innerHTML = `<div class="empty-state"><p>${t('common.empty')}</p><button class="btn btn--primary" id="empty-add">${t('common.createFirst')}</button></div>`;
    mount.querySelector('#empty-add').onclick = ()=> openForm();
  }
  d.habits.forEach(h=>{
    const dates = h.completedDates || [];
    const today = new Date().toLocaleDateString('en-CA');
    const doneToday = dates.includes(today);
    // streak
    let streak=0; let cur=new Date();
    for(;;){ const ds=cur.toLocaleDateString('en-CA'); if(dates.includes(ds)){ streak++; cur.setDate(cur.getDate()-1);} else break; if(streak>365) break; }
    const card = document.createElement('div');
    card.className='item-card';
    card.innerHTML = `
      <div class="item-card__head"><h3>${eh(h.name)}</h3><span class="badge">${h.freq==='weekly'?t('habits.weekly'):t('habits.daily')}</span></div>
      <div class="habit-week" id="hw-${h.id}"></div>
      <div class="item-card__meta">
        <span>${t('habits.streak')}: ${streak}</span>
        <span>${t('habits.completion')}: ${dates.length}</span>
      </div>
      <div class="item-card__actions">
        <button class="btn btn--sm ${doneToday?'btn--primary':''}" data-toggle="${h.id}">${doneToday?'✓':'+'}</button>
        <button class="btn btn--sm" data-edit="${h.id}">${t('common.edit')}</button>
        <button class="btn btn--sm btn--danger" data-del="${h.id}">${t('common.delete')}</button>
      </div>`;
    el.appendChild(card);
    // week overview
    const hw = card.querySelector('.habit-week');
    const start = new Date(); start.setDate(start.getDate()-start.getDay());
    for(let i=0;i<7;i++){
      const dd=new Date(start); dd.setDate(start.getDate()+i); const ds=dd.toLocaleDateString('en-CA');
      const dot=document.createElement('span'); dot.className='habit-dot'+(dates.includes(ds)?' is-done':'');
      hw.appendChild(dot);
    }
    card.querySelector('[data-toggle]').onclick = async ()=>{
      const idx = dates.indexOf(today);
      if(idx>=0) dates.splice(idx,1); else dates.push(today);
      await updateItem('habits', h.id, { completedDates: dates });
      render(mount);
    };
    card.querySelector('[data-edit]').onclick = ()=> openForm(h.id);
    card.querySelector('[data-del]').onclick = async ()=>{ if(await confirmDialog(t('common.deleteConfirm'))){ await deleteItem('habits', h.id); toast(t('common.success')); render(mount); } };
  });

  mount.querySelector('#btn-new-habit').onclick = ()=> openForm();

  function openForm(id){
    const h = id ? d.habits.find(x=>x.id===id) : null;
    const html = `
      <h2 class="modal__title">${id?t('common.edit'):t('habits.new')}</h2>
      <form id="habit-form" class="form-grid">
        <div class="field"><label>${t('habits.name')}</label><input name="name" value="${eh(h?.name||'')}" required></div>
        <div class="field"><label>${t('habits.freq')}</label>
          <select name="freq">
            <option value="daily" ${h?.freq==='daily'?'selected':''}>${t('habits.daily')}</option>
            <option value="weekly" ${h?.freq==='weekly'?'selected':''}>${t('habits.weekly')}</option>
          </select>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button>
          <button type="submit" class="btn btn--primary">${t('common.save')}</button>
        </div>
      </form>`;
    openModal(html, (ov, closeModal)=>{
      const form = ov.querySelector('#habit-form');
      form.onsubmit = async e=>{
        e.preventDefault();
        const fd = new FormData(form);
        const payload = { name: fd.get('name'), freq: fd.get('freq'), completedDates: h?.completedDates||[] };
        if(!payload.name){ toast(t('common.error'),'error'); return; }
        if(id){ await updateItem('habits', id, payload); } else { await addItem('habits', payload); }
        toast(t('common.success'));
        closeModal();
        render(mount);
      };
    });
  }
}