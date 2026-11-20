import { t } from '../i18n.js?v=36';
import { getData, addItem, updateItem, deleteItem } from '../store.js?v=36';
import { openModal, confirmDialog, toast } from '../ui.js?v=36';
import { escapeHtml as eh } from '../util.js?v=36';
import { getLang } from '../i18n.js?v=36';

export function render(mount){
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <header class="view__head">
        <div>
          <h1 class="view__title">${t('routines.title')}</h1>
          <p class="view__sub">${t('routines.sub')}</p>
        </div>
        <button class="btn btn--primary" id="btn-new-routine">+ ${t('routines.new')}</button>
      </header>
      <div class="cards-grid" id="routines-list"></div>
    </div>`;

  const el = mount.querySelector('#routines-list');
  const newBtn = mount.querySelector('#btn-new-routine');
  if(newBtn) newBtn.onclick = ()=> openForm();
  if((d.routines||[]).length===0){
    el.innerHTML = `<div class="empty-state"><p>${t('common.empty')}</p><button class="btn btn--primary" id="empty-add">${t('routines.new')}</button></div>`;
    const eb = el.querySelector('#empty-add'); if(eb) eb.onclick = ()=> openForm();
    return;
  }
  (d.routines||[]).forEach(r=>{
    const card = document.createElement('div');
    card.className = 'item-card';
    const items = r.items||[];
    card.innerHTML = `
      <div class="item-card__head">
        <h3>${eh(r.name)}</h3>
        <span class="badge ${r.active?'badge--active':'badge--paused'}">${r.active?'فعال':'غیرفعال'}</span>
      </div>
      <p class="meta">${eh(r.description||'')}</p>
      <ul class="simple-list">${items.map(it=>`<li class="simple-item"><span>${eh(it.title)}</span><span class="meta">${it.priority||'med'} · ${it.category||'-'}</span></li>`).join('') || '<li class="empty">'+t('common.empty')+'</li>'}</ul>
      <div class="item-card__actions">
        <button class="btn btn--sm btn--primary" data-run="${r.id}">${t('routines.run')}</button>
        <button class="btn btn--sm" data-edit="${r.id}">${t('common.edit')}</button>
        <button class="btn btn--sm btn--danger" data-del="${r.id}">${t('common.delete')}</button>
        <button class="btn btn--sm btn--ghost" data-toggle="${r.id}">${r.active?'غیرفعال':'فعال'}</button>
      </div>`;
    el.appendChild(card);
    card.querySelector('[data-run]').onclick = async ()=>{ await runRoutine(r, mount); };
    card.querySelector('[data-edit]').onclick = ()=> openForm(r.id);
    card.querySelector('[data-del]').onclick = async ()=>{ if(await confirmDialog(t('common.deleteConfirm'))){ await deleteItem('routines', r.id); toast(t('common.success')); render(mount); } };
    card.querySelector('[data-toggle]').onclick = async ()=>{ await updateItem('routines', r.id, { active: !r.active }); render(mount); };
  });
}

async function runRoutine(r, mount){
  const d = getData();
  const today = new Date().toLocaleDateString('en-CA');
  let added = 0;
  for(const it of (r.items||[])){
    // avoid duplicates: skip if a task with same title+due exists
    const exists = d.tasks.some(tsk => tsk.title === it.title && tsk.due === today && tsk.routineId === r.id);
    if(exists) continue;
    await addItem('tasks', {
      title: it.title,
      desc: it.desc||'',
      priority: it.priority||'med',
      status: 'todo',
      due: today,
      category: it.category||'',
      goalId: r.goalId||null,
      notes: '',
      repeat: it.repeat||'none',
      repeatDays: it.repeatDays||[],
      completions: [],
      routineId: r.id
    });
    added++;
  }
  toast(added + ' ' + t('routines.run') + ' ✓');
  render(mount);
}

function openForm(id){
  const d = getData();
  const r = id ? (d.routines||[]).find(x=>x.id===id) : null;
  const goals = d.goals||[];
  const html = `
    <div class="modal__header"><h2 class="modal__title">${id?t('routines.edit'):t('routines.new')}</h2><button class="icon-btn" data-close>✕</button></div>
    <form id="routine-form" class="form-grid">
      <div class="field field--full"><label>${t('routines.name')}</label><input name="name" value="${eh(r?.name||'')}" required placeholder="${t('routines.name')}"></div>
      <div class="field field--full"><label>${t('routines.desc')}</label><textarea name="description" rows="2">${eh(r?.description||'')}</textarea></div>
      <div class="field field--full"><label>${t('tasks.goal')}</label><select name="goalId"><option value="">-</option>${goals.map(g=>`<option value="${g.id}" ${r?.goalId===g.id?'selected':''}>${eh(g.title)}</option>`).join('')}</select></div>
      <div class="field field--full"><label>${t('routines.items')}</label>
        <textarea name="items" rows="4" placeholder="عنوان | اولویت | دسته&#10;مثلاً: مطالعه انگلیسی 1 ساعت | high | Study">${eh((r?.items||[]).map(it=>`${it.title} | ${it.priority||'med'} | ${it.category||''}`).join('\n'))}</textarea>
        <p class="meta" style="margin-top:0.25rem">${t('routines.itemsHint')}</p>
      </div>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button>
        <button type="submit" class="btn btn--primary">${t('common.save')}</button>
      </div>
    </form>`;
  openModal(html, async (ov, closeModal)=>{
    const form = ov.querySelector('#routine-form');
    form.onsubmit = async e=>{
      e.preventDefault();
      const fd = new FormData(form);
      const items = String(fd.get('items')||'').split('\n').map(line=>{
        const parts = line.split('|').map(s=>s.trim());
        if(!parts[0]) return null;
        return { title: parts[0], priority: parts[1]||'med', category: parts[2]||'', repeat: 'daily', repeatDays: [], desc: '' };
      }).filter(Boolean);
      const payload = {
        name: fd.get('name'),
        description: fd.get('description'),
        goalId: fd.get('goalId')||null,
        items,
        active: r?.active !== false
      };
      if(!payload.name){ toast(t('common.error'),'error'); return; }
      if(id){ await updateItem('routines', id, payload); } else { await addItem('routines', payload); }
      toast(t('common.success'));
      closeModal();
      render(mount);
    };
  });
}
