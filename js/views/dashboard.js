import { t } from '../i18n.js?v=25';
import { getData } from '../store.js?v=25';
import { uid } from '../util.js?v=25';
import { toast } from '../ui.js?v=25';

export function render(mount){
  const d = getData();
  const today = new Date().toLocaleDateString('en-CA');
  const todayTasks = d.tasks.filter(t=> (t.due===today) || (!t.due && t.status!=='done')).slice(0,6);
  // overdue
  const overdue = d.tasks.filter(t=> t.status!=='done' && t.due && t.due < today);
  const activeGoals = d.goals.filter(g=>g.status==='active').slice(0,4);
  const totalToday = d.tasks.filter(t=> t.due===today).length || d.tasks.filter(t=>t.status!=='done').length;
  const doneToday = d.tasks.filter(t=> t.status==='done' && (t.completedAt? new Date(t.completedAt).toLocaleDateString('en-CA') : '')===today).length;
  const pct = totalToday? Math.round(doneToday/totalToday*100) : 0;

  mount.innerHTML = `
    <section class="hero">
      <div class="greeting">
        <h1 class="greeting__title">${t('dashboard.greeting')}, ${escape(currentUser().name)}</h1>
        <p class="greeting__sub">${t('dashboard.question')}</p>
      </div>
      <div class="plan">
        <span class="plan__badge"><svg class="icon"><use href="#i-check"/></svg></span>
        <div class="plan__body">
          <h2 class="plan__title">${t('dashboard.progress')}</h2>
          <p class="plan__sub">${doneToday} ${t('dashboard.remaining')} ${totalToday}</p>
          <div class="progress" style="--value:${pct}%"><span></span></div>
        </div>
      </div>
      <p class="plan__percent">${pct}%</p>
    </section>
    <div class="dash">
      <section class="card tasks">
        <header class="card__head">
          <h2 class="card__title">${t('dashboard.tasks')}</h2>
          <a class="link link--mobile" href="#tasks">${t('common.all')} →</a>
        </header>
        <ul class="tasks__list" id="dash-tasks"></ul>
        <button class="btn-add" type="button" id="dash-quick-task"><svg class="icon"><use href="#i-plus"/></svg><span>${t('dashboard.quickAddTask')}</span></button>
      </section>
      <section class="card goals">
        <header class="card__head">
          <h2 class="card__title">${t('dashboard.goals')}</h2>
        </header>
        <ul class="goals__list" id="dash-goals"></ul>
      </section>
      <section class="card week">
        <h2 class="week__title">Weekly Overview</h2>
        <ol class="week__days" id="dash-week"></ol>
      </section>
      <section class="card note">
        <div class="note__text">
          <h2 class="note__title">${d.notes.length? escape(d.notes[d.notes.length-1].title) : t('dashboard.quickAddNote')}</h2>
          <p class="note__body">${d.notes.length? escape((d.notes[d.notes.length-1].content||'').slice(0,80)) : t('common.createFirst')}</p>
        </div>
        <span class="note__icon" id="dash-quick-note" style="cursor:pointer"><svg class="icon"><use href="#i-pencil"/></svg></span>
      </section>
    </div>`;

  const tasksEl = mount.querySelector('#dash-tasks');
  const qTask = mount.querySelector('#dash-quick-task');
  if(qTask) qTask.onclick = ()=> window.quickAdd('task');
  const qNote = mount.querySelector('#dash-quick-note');
  if(qNote) qNote.onclick = ()=> window.quickAdd('note');
  const list = d.tasks.filter(t=>{
    if(t.repeat && t.repeat!=='none') return !(t.completions||[]).includes(today);
    return t.status!=='done';
  }).slice(0,6);
  if(list.length===0){
    tasksEl.innerHTML = `<li class="empty">${t('dashboard.noTasks')}</li>`;
  } else {
    list.forEach(task=>{
      const li = document.createElement('li');
      li.className='task';
      const today = new Date().toLocaleDateString('en-CA');
      const doneToday = task.repeat && task.repeat!=='none' ? (task.completions||[]).includes(today) : task.status==='done';
      li.innerHTML = `
        <label class="task__label">
          <input class="check" type="checkbox" ${doneToday?'checked':''}>
          <span class="task__title">${escape(task.title)}</span>
        </label>
        <span class="tag">${escape(task.category||'')}</span>`;
      li.querySelector('.check').onchange = e=>{
        const today = new Date().toLocaleDateString('en-CA');
        import('../store.js?v=25').then(s=>{
          if(task.repeat && task.repeat!=='none'){
            const comps = task.completions||[];
            if(e.target.checked){ if(!comps.includes(today)) comps.push(today); }
            else { const idx = comps.indexOf(today); if(idx>=0) comps.splice(idx,1); }
            s.updateItem('tasks', task.id, { completions: comps });
          } else {
            s.updateItem('tasks', task.id, { status: e.target.checked?'done':'todo', completedAt: e.target.checked?new Date().toISOString():null });
          }
          render(mount);
        });
      };
      tasksEl.appendChild(li);
    });
  }

  const goalsEl = mount.querySelector('#dash-goals');
  if(activeGoals.length===0){
    goalsEl.innerHTML = `<li class="empty">${t('dashboard.noGoals')}</li>`;
  } else {
    activeGoals.forEach(g=>{
      const li = document.createElement('li');
      li.className='goal';
      li.innerHTML = `
        <span class="goal__title">${escape(g.title)}</span>
        <div class="progress goal__bar" style="--value:${g.progress||0}%;--bar:var(--bar-green)"><span></span></div>
        <span class="goal__pct">${g.progress||0}%</span>`;
      goalsEl.appendChild(li);
    });
  }

  // week overview dots
  const weekEl = mount.querySelector('#dash-week');
  const doneDates = new Set(d.tasks.filter(t=>t.status==='done').map(t=>(t.completedAt? new Date(t.completedAt).toLocaleDateString('en-CA') : '')));
  const todayDate = new Date();
  // show current week days
  const start = new Date(todayDate); start.setDate(start.getDate()-start.getDay());
  for(let i=0;i<7;i++){
    const dd = new Date(start); dd.setDate(start.getDate()+i);
    const ds = dd.toLocaleDateString('en-CA');
    const li = document.createElement('li');
    li.className = 'day' + (doneDates.has(ds)?' is-done':'');
    li.innerHTML = `<span class="day__name">${t('weekdays')?t('weekdays')[i]:''}</span><span class="day__dot"></span>`;
    weekEl.appendChild(li);
  }
}

function escape(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function currentUser(){ return JSON.parse(localStorage.getItem('routy_session')||'null'); }