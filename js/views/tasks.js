import { t, getLang } from '../i18n.js?v=35';
import { getData, addItem, updateItem, deleteItem } from '../store.js?v=35';
import { openModal, confirmDialog, toast } from '../ui.js?v=35';
import { escapeHtml as eh, fmtDate, shamsiToGregorian, gregorianToShamsi } from '../util.js?v=35';
import { attachDatePicker } from '../datepicker.js?v=35';

/**
 * Full task editor. Can be opened from anywhere (dashboard quick add, planner,
 * tasks list). `defaults` lets callers prefill fields such as `due`.
 */
export function openTaskForm(id, onSaved, defaults = {}){
  const d = getData();
  const tsk = id ? d.tasks.find(x=>x.id===id) : null;
  const cats = d.categories.tasks||[];
  const goals = d.goals;
  const dueValue = tsk?.due || defaults.due || '';
  const html = `
    <div class="modal__header">
      <h2 class="modal__title">${id?t('tasks.edit'):t('tasks.new')}</h2>
      <button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button>
    </div>
    <form id="task-form" class="form-grid">
      <div class="field field--full"><label>${t('tasks.name')}</label><input name="title" value="${eh(tsk?.title||'')}" required placeholder="${t('tasks.name')}"></div>
      <div class="field field--full"><label>${t('tasks.desc')}</label><textarea name="desc" rows="2">${eh(tsk?.desc||'')}</textarea></div>
      <div class="field"><label>${t('tasks.priority')}</label>
        <select name="priority">
          ${['low','med','high'].map(p=>`<option value="${p}" ${tsk?.priority===p?'selected':''}>${t('tasks.priorities.'+p)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>${t('tasks.status')}</label>
        <select name="status">
          ${['todo','inprogress','done'].map(s=>`<option value="${s}" ${tsk?.status===s?'selected':''}>${t('tasks.statuses.'+s)}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>${t('tasks.due')}</label><input type="text" name="due" value="${dueValue ? (getLang()==='fa' ? gregorianToShamsi(dueValue) : dueValue) : ''}" placeholder="${getLang()==='fa'?'1403/08/15':'YYYY-MM-DD'}"></div>
      <div class="field"><label>تکرار</label>
        <select name="repeat">
          <option value="none" ${tsk?.repeat==='none'?'selected':''}>بدون تکرار</option>
          <option value="daily" ${tsk?.repeat==='daily'?'selected':''}>روزانه</option>
          <option value="weekdays" ${tsk?.repeat==='weekdays'?'selected':''}>شنبه تا پنجشنبه</option>
          <option value="weekly" ${tsk?.repeat==='weekly'?'selected':''}>هفتگی</option>
        </select>
      </div>
      <div class="field"><label>${t('tasks.category')}</label>
        <select name="category">${cats.map(c=>`<option value="${eh(c)}" ${tsk?.category===c?'selected':''}>${eh(c)}</option>`).join('')}</select>
      </div>
      <div class="field"><label>${t('tasks.goal')}</label>
        <select name="goalId"><option value="">-</option>${goals.map(g=>`<option value="${g.id}" ${tsk?.goalId===g.id?'selected':''}>${eh(g.title)}</option>`).join('')}</select>
      </div>
      <div class="field field--full"><label>${t('tasks.notes')}</label><textarea name="notes" rows="2">${eh(tsk?.notes||'')}</textarea></div>
      <div class="modal__actions">
        <button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button>
        <button type="submit" class="btn btn--primary">${t('common.save')}</button>
      </div>
    </form>`;
  openModal(html, (ov, closeModal)=>{
    const form = ov.querySelector('#task-form');
    const dueInp = form.querySelector('input[name="due"]');
    if(dueInp) attachDatePicker(dueInp);
    form.onsubmit = async e=>{
      e.preventDefault();
      const fd = new FormData(form);
      let due = fd.get('due');
      if(getLang()==='fa' && due) due = shamsiToGregorian(due);
      const payload = {
        title: fd.get('title'),
        desc: fd.get('desc'),
        priority: fd.get('priority'),
        status: fd.get('status'),
        due,
        category: fd.get('category'),
        goalId: fd.get('goalId')||null,
        notes: fd.get('notes'),
        repeat: fd.get('repeat')||'none',
        repeatDays: tsk?.repeatDays||[],
        completions: tsk?.completions||[]
      };
      if(!payload.title){ toast(t('common.error'),'error'); return; }
      if(id){ await updateItem('tasks', id, payload); } else { await addItem('tasks', payload); }
      toast(t('common.success'));
      closeModal();
      if(onSaved) onSaved();
    };
  });
}

export function render(mount){
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <header class="view__head">
        <h1 class="view__title">${t('tasks.title')}</h1>
        <button class="btn btn--primary" id="btn-new-task">${t('common.add')} +</button>
      </header>
      <div class="toolbar">
        <input class="input" id="task-search" placeholder="${t('tasks.searchPh')}">
        <select class="input" id="task-status-filter">
          <option value="all">${t('tasks.filters.all')}</option>
          <option value="todo">${t('tasks.filters.todo')}</option>
          <option value="inprogress">${t('tasks.filters.inprogress')}</option>
          <option value="done">${t('tasks.filters.done')}</option>
          <option value="overdue">${t('tasks.filters.overdue')}</option>
        </select>
        <select class="input" id="task-priority-filter">
          <option value="">${t('common.all')}</option>
          <option value="high">${t('tasks.priorities.high')}</option>
          <option value="med">${t('tasks.priorities.med')}</option>
          <option value="low">${t('tasks.priorities.low')}</option>
        </select>
        <select class="input" id="task-sort">
          <option value="created">${t('tasks.sort.created')}</option>
          <option value="due">${t('tasks.sort.due')}</option>
          <option value="priority">${t('tasks.sort.priority')}</option>
        </select>
      </div>
      <div class="list" id="tasks-list"></div>
    </div>`;

  function isOverdue(task){ return task.status!=='done' && task.due && task.due < new Date().toLocaleDateString('en-CA'); }
  const prioRank = { high:3, med:2, low:1 };

  function draw(){
    const q = mount.querySelector('#task-search').value.toLowerCase();
    const sf = mount.querySelector('#task-status-filter').value;
    const pf = mount.querySelector('#task-priority-filter').value;
    const sort = mount.querySelector('#task-sort').value;
    let list = d.tasks.filter(tsk=>{
      if(q && !tsk.title.toLowerCase().includes(q) && !(tsk.desc||'').toLowerCase().includes(q)) return false;
      if(sf==='overdue'){ if(!isOverdue(tsk)) return false; }
      else if(sf!=='all' && tsk.status!==sf) return false;
      if(pf && tsk.priority!==pf) return false;
      return true;
    });
    if(sort==='due') list.sort((a,b)=> (a.due||'9999').localeCompare(b.due||'9999'));
    else if(sort==='priority') list.sort((a,b)=> (prioRank[b.priority]||0)-(prioRank[a.priority]||0));
    else list.sort((a,b)=> (b.createdAt||'').localeCompare(a.createdAt||''));

    const el = mount.querySelector('#tasks-list');
    if(list.length===0){ el.innerHTML = `<div class="empty-state"><p>${t('common.empty')}</p></div>`; return; }
    el.innerHTML='';
    list.forEach(tsk=>{
      const row = document.createElement('div');
      const today = new Date().toLocaleDateString('en-CA');
      const isDoneToday = tsk.repeat && tsk.repeat!=='none' ? (tsk.completions||[]).includes(today) : tsk.status==='done';
      row.className = 'task-row' + (isDoneToday?' is-done':'') + (isOverdue(tsk)?' is-overdue':'');
      row.innerHTML = `
        <input class="check" type="checkbox" ${isDoneToday?'checked':''}>
        <div class="task-row__body">
          <div class="task-row__title">${eh(tsk.title)}</div>
          <div class="task-row__meta">
            <span class="badge badge--${tsk.priority}">${t('tasks.priorities.'+tsk.priority)}</span>
            <span class="badge">${t('tasks.statuses.'+tsk.status)}</span>
            ${tsk.due?`<span class="meta">${fmtDate(tsk.due, getLang())}</span>`:''}
            ${tsk.repeat && tsk.repeat!=='none' ? `<span class="badge badge--repeat">${tsk.repeat==='daily'?'روزانه':tsk.repeat==='weekdays'?'شنبه-پنجشنبه':'هفتگی'}</span>` : ''}
            ${tsk.category?`<span class="meta">${eh(tsk.category)}</span>`:''}
          </div>
        </div>
        <div class="task-row__actions">
          <button class="icon-btn" data-edit="${tsk.id}" title="${t('common.edit')}"><svg class="icon"><use href="#i-pencil"/></svg></button>
          <button class="icon-btn" data-del="${tsk.id}" title="${t('common.delete')}"><svg class="icon"><use href="#i-trash"/></svg></button>
        </div>`;
      row.querySelector('.check').onchange = async e=>{
        const today = new Date().toLocaleDateString('en-CA');
        if(tsk.repeat && tsk.repeat!=='none'){
          const comps = tsk.completions||[];
          if(e.target.checked){ if(!comps.includes(today)) comps.push(today); }
          else { const idx = comps.indexOf(today); if(idx>=0) comps.splice(idx,1); }
          await updateItem('tasks', tsk.id, { completions: comps });
        } else {
          await updateItem('tasks', tsk.id, { status: e.target.checked?'done':'todo', completedAt: e.target.checked?new Date().toISOString():null });
        }
        render(mount);
      };
      row.querySelector('[data-edit]').onclick = ()=> openTaskForm(tsk.id, ()=> render(mount));
      row.querySelector('[data-del]').onclick = async ()=>{ if(await confirmDialog(t('common.deleteConfirm'))){ await deleteItem('tasks', tsk.id); toast(t('common.success')); render(mount); } };
      el.appendChild(row);
    });
  }

  mount.querySelector('#btn-new-task').onclick = ()=> openTaskForm(null, ()=> render(mount));
  mount.querySelector('#task-search').addEventListener('input', draw);
  ['#task-status-filter','#task-priority-filter','#task-sort'].forEach(s=> mount.querySelector(s).addEventListener('change', draw));
  draw();
}
