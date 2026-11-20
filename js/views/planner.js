import { t } from '../i18n.js?v=35';
import { getData, addItem, updateItem } from '../store.js?v=35';
import { openModal, toast } from '../ui.js?v=35';
import { escapeHtml as eh, fmtDate, fmtDateShort, shamsiToGregorian, gregorianToShamsi } from '../util.js?v=35';
import { attachDatePicker } from '../datepicker.js?v=35';
import { getLang } from '../i18n.js?v=35';
import { openTaskForm } from './tasks.js?v=35';

let weekOffset = 0;

export function render(mount){
  const d = getData();
  const base = new Date(); base.setDate(base.getDate() - base.getDay() + weekOffset*7);
  const days = [];
  for(let i=0;i<7;i++){ const dd=new Date(base); dd.setDate(base.getDate()+i); days.push(dd.toLocaleDateString('en-CA')); }
  const weekStart = days[0], weekEnd = days[6];

  const weekTasks = d.tasks.filter(tsk=> tsk.due && tsk.due>=weekStart && tsk.due<=weekEnd);
  const done = weekTasks.filter(tsk=>tsk.status==='done').length;
  const pct = weekTasks.length? Math.round(done/weekTasks.length*100):0;

  mount.innerHTML = `
    <div class="view">
      <header class="view__head">
        <h1 class="view__title">${t('planner.title')}</h1>
        <div class="toolbar" style="margin:0">
          <button class="btn btn--ghost" id="prev-week">${t('planner.prev')}</button>
          <span class="meta">${fmtDate(weekStart, getLang())} → ${fmtDate(weekEnd, getLang())}</span>
          <button class="btn btn--ghost" id="next-week">${t('planner.next')}</button>
        </div>
      </header>
      <div class="planner-grid" id="planner-days"></div>
      <div class="view__split">
        <section class="card">
          <h2 class="card__title">${t('planner.priorities')}</h2>
          <ul class="simple-list" id="week-priorities"></ul>
          <button class="btn btn--sm" id="add-prio">+ ${t('common.add')}</button>
        </section>
        <section class="card">
          <h2 class="card__title">${t('planner.weekGoals')}</h2>
          <ul class="simple-list" id="week-goals"></ul>
          <button class="btn btn--sm" id="add-wg">+ ${t('common.add')}</button>
        </section>
      </div>
      <section class="card">
        <h2 class="card__title">${t('planner.progress')}</h2>
        <div class="progress" style="--value:${pct}%"><span></span></div>
        <p class="meta">${done}/${weekTasks.length} (${pct}%)</p>
      </section>
    </div>`;

  const daysEl = mount.querySelector('#planner-days');
  days.forEach(ds=>{
    const col = document.createElement('div');
    col.className = 'day-col';
    const dayTasks = d.tasks.filter(tsk=>tsk.due===ds);
    col.innerHTML = `
      <h3 class="day-col__title">${fmtDateShort(ds, getLang())}</h3>
      <ul class="day-col__tasks" data-date="${ds}"></ul>
      <button class="btn btn--sm btn--ghost" data-add="${ds}">+ ${t('planner.addTask')}</button>`;
    const ul = col.querySelector('ul');
    dayTasks.forEach(tsk=>{
      const li = document.createElement('li');
      li.className = 'task-chip' + (tsk.status==='done'?' is-done':'');
      li.draggable = true;
      li.dataset.id = tsk.id;
      li.innerHTML = `<span>${eh(tsk.title)}</span><button data-move="${tsk.id}" title="${t('tasks.due')}">↔</button>`;
      li.querySelector('[data-move]').onclick = ()=> moveTaskDialog(tsk, ()=> render(mount));
      ul.appendChild(li);
    });
    col.querySelector('[data-add]').onclick = ()=> openTaskForm(null, ()=> render(mount), { due: ds });
    daysEl.appendChild(col);
  });

  // drag and drop between days
  daysEl.querySelectorAll('.task-chip').forEach(chip=>{
    chip.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', chip.dataset.id); });
  });
  daysEl.querySelectorAll('.day-col__tasks').forEach(ul=>{
    ul.addEventListener('dragover', e=>{ e.preventDefault(); });
    ul.addEventListener('drop', e=>{
      e.preventDefault();
      const id = e.dataTransfer.getData('text/plain');
      updateItem('tasks', id, { due: ul.dataset.date });
      toast(t('common.success'));
      render(mount);
    });
  });

  // week priorities
  const prioUl = mount.querySelector('#week-priorities');
  (d.planner.weekPriorities||[]).forEach((p,i)=>{
    const li = document.createElement('li'); li.className='simple-item';
    li.innerHTML = `<span>${eh(p)}</span><button>✕</button>`;
    li.querySelector('button').onclick = ()=>{
      d.planner.weekPriorities.splice(i,1);
      savePlanner(d); render(mount);
    };
    prioUl.appendChild(li);
  });
  mount.querySelector('#add-prio').onclick = ()=> textDialog(t('planner.priorities'), (v)=>{
    d.planner.weekPriorities.push(v); savePlanner(d); render(mount);
  });

  const wgUl = mount.querySelector('#week-goals');
  (d.planner.weekGoals||[]).forEach((g,i)=>{
    const li = document.createElement('li'); li.className='simple-item';
    li.innerHTML = `<span>${eh(g)}</span><button>✕</button>`;
    li.querySelector('button').onclick = ()=>{
      d.planner.weekGoals.splice(i,1); savePlanner(d); render(mount);
    };
    wgUl.appendChild(li);
  });
  mount.querySelector('#add-wg').onclick = ()=> textDialog(t('planner.weekGoals'), (v)=>{
    d.planner.weekGoals.push(v); savePlanner(d); render(mount);
  });

  mount.querySelector('#prev-week').onclick = ()=>{ weekOffset--; render(mount); };
  mount.querySelector('#next-week').onclick = ()=>{ weekOffset++; render(mount); };
}

function savePlanner(d){
  import('../store.js?v=35').then(async s=>{ s.getData().planner = d.planner; await s.savePlannerData(s.getData().planner); });
}

function textDialog(title, onSave){
  openModal(`<div class="modal__header"><h2 class="modal__title">${title}</h2><button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button></div>
    <form id="text-form" class="form-grid">
      <div class="field field--full"><label>${title}</label><input name="value" required placeholder="${title}"></div>
      <div class="modal__actions"><button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button><button type="submit" class="btn btn--primary">${t('common.save')}</button></div>
    </form>`, (ov, closeModal)=>{
    const form = ov.querySelector('#text-form');
    form.onsubmit = e=>{
      e.preventDefault();
      const v = new FormData(form).get('value');
      if(!v) return;
      closeModal(); onSave(v);
    };
  });
}

function moveTaskDialog(task, onSaved){
  const current = task.due ? (getLang()==='fa' ? gregorianToShamsi(task.due) : task.due) : '';
  openModal(`<div class="modal__header"><h2 class="modal__title">${t('tasks.due')}</h2><button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button></div>
    <form id="move-form" class="form-grid">
      <div class="field field--full"><label>${t('tasks.due')}</label><input name="due" type="text" value="${current}" placeholder="${getLang()==='fa'?'1403/08/15':'YYYY-MM-DD'}"></div>
      <div class="modal__actions"><button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button><button type="submit" class="btn btn--primary">${t('common.save')}</button></div>
    </form>`, (ov, closeModal)=>{
    const form = ov.querySelector('#move-form');
    const dueInp = form.querySelector('input[name="due"]');
    if(dueInp) attachDatePicker(dueInp);
    form.onsubmit = async e=>{
      e.preventDefault();
      let due = new FormData(form).get('due');
      if(getLang()==='fa' && due) due = shamsiToGregorian(due);
      if(!due) return;
      await updateItem('tasks', task.id, { due });
      toast(t('common.success'));
      closeModal(); onSaved();
    };
  });
}
