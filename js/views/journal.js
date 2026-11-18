import { t } from '../i18n.js?v=31';
import { getData, addItem, updateItem, deleteItem } from '../store.js?v=31';
import { openModal, confirmDialog, toast } from '../ui.js?v=31';
import { escapeHtml as eh, fmtDate } from '../util.js?v=31';
import { getLang } from '../i18n.js?v=31';

export function render(mount){
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <header class="view__head">
        <h1 class="view__title">${t('journal.title')}</h1>
        <button class="btn btn--primary" id="btn-new-note">${t('common.add')} +</button>
      </header>
      <div class="toolbar">
        <input class="input" id="note-search" placeholder="${t('journal.searchPh')}">
        <select class="input" id="note-cat-filter"><option value="">${t('common.all')}</option></select>
      </div>
      <div class="list" id="notes-list"></div>
    </div>`;

  const catSel = mount.querySelector('#note-cat-filter');
  (d.categories.notes||[]).forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; catSel.appendChild(o); });

  function draw(){
    const q = mount.querySelector('#note-search').value.toLowerCase();
    const cf = mount.querySelector('#note-cat-filter').value;
    let list = d.notes.filter(n=>{
      if(q && !n.title.toLowerCase().includes(q) && !(n.content||'').toLowerCase().includes(q)) return false;
      if(cf && n.category!==cf) return false;
      return true;
    }).sort((a,b)=> (b.createdAt||'').localeCompare(a.createdAt||''));
    const el = mount.querySelector('#notes-list');
    if(list.length===0){ el.innerHTML = `<div class="empty-state"><p>${t('common.empty')}</p></div>`; return; }
    el.innerHTML='';
    list.forEach(n=>{
      const row = document.createElement('div');
      row.className='note-row';
      row.innerHTML = `
        <div class="note-row__body">
          <h3>${eh(n.title||t('journal.title'))}</h3>
          <p>${eh((n.content||'').slice(0,140))}</p>
          <div class="meta">${eh(n.category||'')} · ${fmtDate(n.createdAt, getLang())}</div>
        </div>
        <div class="task-row__actions">
          <button class="icon-btn" data-edit="${n.id}"><svg class="icon"><use href="#i-pencil"/></svg></button>
          <button class="icon-btn" data-del="${n.id}"><svg class="icon"><use href="#i-trash"/></svg></button>
        </div>`;
      row.querySelector('[data-edit]').onclick = ()=> openNoteForm(n.id);
      row.querySelector('[data-del]').onclick = async ()=>{ if(await confirmDialog(t('common.deleteConfirm'))){ await deleteItem('notes', n.id); toast(t('common.success')); render(mount); } };
      el.appendChild(row);
    });
  }
  mount.querySelector('#btn-new-note').onclick = ()=> openNoteForm();
  mount.querySelector('#note-search').addEventListener('input', draw);
  mount.querySelector('#note-cat-filter').addEventListener('change', draw);
  draw();

  function openNoteForm(id){
    const n = id ? d.notes.find(x=>x.id===id) : null;
    const cats = d.categories.notes||[];
    const html = `
      <h2 class="modal__title">${id?t('journal.edit'):t('journal.new')}</h2>
      <form id="note-form" class="form-grid">
        <div class="field"><label>${t('journal.titleField')}</label><input name="title" value="${eh(n?.title||'')}" required></div>
        <div class="field"><label>${t('journal.content')}</label><textarea name="content" rows="6">${eh(n?.content||'')}</textarea></div>
        <div class="field"><label>${t('journal.category')}</label>
          <select name="category">${cats.map(c=>`<option value="${eh(c)}" ${n?.category===c?'selected':''}>${eh(c)}</option>`).join('')}</select>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button>
          <button type="submit" class="btn btn--primary">${t('common.save')}</button>
        </div>
      </form>`;
    openModal(html, (ov, closeModal)=>{
      const form = ov.querySelector('#note-form');
      form.onsubmit = async e=>{
        e.preventDefault();
        const fd = new FormData(form);
        const payload = { title: fd.get('title'), content: fd.get('content'), category: fd.get('category') };
        if(!payload.title){ toast(t('common.error'),'error'); return; }
        if(id){ await updateItem('notes', id, payload); } else { await addItem('notes', payload); }
        toast(t('common.success'));
        closeModal();
        render(mount);
      };
    });
  }
}