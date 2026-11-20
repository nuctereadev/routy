import { t } from '../i18n.js?v=36';
import { getData } from '../store.js?v=36';
import { escapeHtml as eh, fmtDayLabel, fmtDate } from '../util.js?v=36';
import { getLang } from '../i18n.js?v=36';

export function render(mount){
  const d = getData();
  const total = d.tasks.length;
  const done = d.tasks.filter(x=>x.status==='done').length;
  const rate = total? Math.round(done/total*100):0;
  // weekly productivity: tasks completed per day last 7
  const days = [];
  for(let i=6;i>=0;i--){ const dd=new Date(); dd.setDate(dd.getDate()-i); days.push(dd.toISOString().slice(0,10)); }
  const weekCounts = days.map(ds=> d.tasks.filter(x=>x.status==='done' && (x.completedAt? new Date(x.completedAt).toLocaleDateString('en-CA') : '')===ds).length);
  const maxW = Math.max(1, ...weekCounts);
  // goal progress avg
  const gAvg = d.goals.length? Math.round(d.goals.reduce((a,g)=>a+(g.progress||0),0)/d.goals.length) : 0;
  // habit consistency: completed habit-days / (habits*7)
  let habitDays=0, habitTotal=d.habits.length*7;
  d.habits.forEach(h=>{
    const dates = new Set(h.completedDates||[]);
    days.forEach(ds=>{ if(dates.has(ds)) habitDays++; });
  });
  const habitRate = habitTotal? Math.round(habitDays/habitTotal*100):0;

  mount.innerHTML = `
    <div class="view">
      <h1 class="view__title">${t('stats.title')}</h1>
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${done}</div><div class="stat-label">${t('stats.completed')}</div></div>
        <div class="stat-card"><div class="stat-value">${rate}%</div><div class="stat-label">${t('stats.rate')}</div></div>
        <div class="stat-card"><div class="stat-value">${gAvg}%</div><div class="stat-label">${t('stats.goalProgress')}</div></div>
        <div class="stat-card"><div class="stat-value">${habitRate}%</div><div class="stat-label">${t('stats.habitConsistency')}</div></div>
      </div>
      <section class="card">
        <h2 class="card__title">${t('stats.weekly')}</h2>
        <div class="bar-chart">
          ${days.map((ds,i)=>`<div class="bar-col"><div class="bar" style="height:${Math.round(weekCounts[i]/maxW*100)}%"></div><span class="bar-label">${fmtDayLabel(ds, getLang())}</span></div>`).join('')}
        </div>
      </section>
      <section class="card">
        <h2 class="card__title">${t('stats.goalProgress')}</h2>
        <ul class="list">
          ${d.goals.map(g=>`<li class="goal-row"><span>${eh(g.title)}</span><div class="progress" style="--value:${g.progress||0}%"><span></span></div><span>${g.progress||0}%</span></li>`).join('') || `<li class="empty">${t('common.empty')}</li>`}
        </ul>
      </section>
      <section class="card">
        <h2 class="card__title">${t('stats.activity')}</h2>
        <ul class="list">
          ${d.tasks.filter(x=>x.status==='done').slice(0,10).map(tsk=>`<li class="meta">${fmtDate(tsk.completedAt, getLang())} - ${eh(tsk.title)}</li>`).join('') || `<li class="empty">${t('common.empty')}</li>`}
        </ul>
      </section>
    </div>`;
}