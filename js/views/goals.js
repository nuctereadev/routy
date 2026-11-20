import { t } from '../i18n.js?v=36';
import { getData, addItem, updateItem, deleteItem } from '../store.js?v=36';
import { openModal, confirmDialog, toast } from '../ui.js?v=36';
import { escapeHtml as eh, fmtDate, shamsiToGregorian, gregorianToShamsi } from '../util.js?v=36';
import { attachDatePicker } from '../datepicker.js?v=36';
import { getLang } from '../i18n.js?v=36';

export function render(mount){
  const d = getData();
  const active = d.goals.filter(g=>g.status==='active').length;
  const completed = d.goals.filter(g=>g.status==='completed').length;
  const paused = d.goals.filter(g=>g.status==='paused' || g.status==='cancelled').length;
  const avgProgress = d.goals.length ? Math.round(d.goals.reduce((a,g)=>a+(g.progress||0),0)/d.goals.length) : 0;

  mount.innerHTML = `
    <div class="view goals-view">
      <header class="view__head">
        <div>
          <h1 class="view__title">${t('goals.title')}</h1>
          <p class="view__sub">${t('dashboard.question')}</p>
        </div>
        <button class="btn btn--primary" id="btn-new-goal">+ ${t('goals.new')}</button>
      </header>

      <div class="goals-summary">
        <div class="summary-chip"><span class="summary-chip__val">${active}</span><span class="summary-chip__lbl">${t('goals.statuses.active')}</span></div>
        <div class="summary-chip"><span class="summary-chip__val">${completed}</span><span class="summary-chip__lbl">${t('goals.statuses.completed')}</span></div>
        <div class="summary-chip"><span class="summary-chip__val">${paused}</span><span class="summary-chip__lbl">${t('goals.statuses.paused')}</span></div>
        <div class="summary-chip summary-chip--progress"><span class="summary-chip__val">${avgProgress}%</span><span class="summary-chip__lbl">${t('goals.progress')}</span></div>
      </div>

      <div class="toolbar">
        <input class="input" id="goal-search" placeholder="${t('common.search')}">
        <select class="input" id="goal-cat-filter"><option value="">${t('common.all')}</option></select>
        <select class="input" id="goal-status-filter">
          <option value="">${t('common.all')}</option>
          <option value="active">${t('goals.statuses.active')}</option>
          <option value="completed">${t('goals.statuses.completed')}</option>
          <option value="paused">${t('goals.statuses.paused')}</option>
          <option value="cancelled">${t('goals.statuses.cancelled')}</option>
        </select>
      </div>

      <div class="goals-list" id="goals-list"></div>
    </div>`;

  const catSel = mount.querySelector('#goal-cat-filter');
  (d.categories.goals||[]).forEach(c=>{ const o=document.createElement('option'); o.value=c; o.textContent=c; catSel.appendChild(o); });

  function draw(){
    const q = mount.querySelector('#goal-search').value.toLowerCase();
    const cf = mount.querySelector('#goal-cat-filter').value;
    const sf = mount.querySelector('#goal-status-filter').value;
    const list = d.goals.filter(g=>{
      if(q && !g.title.toLowerCase().includes(q) && !(g.desc||'').toLowerCase().includes(q)) return false;
      if(cf && g.category!==cf) return false;
      if(sf && g.status!==sf) return false;
      return true;
    });
    const el = mount.querySelector('#goals-list');
    if(list.length===0){
      el.innerHTML = `
        <div class="empty-state empty-state--goals">
          <div class="empty-state__icon"><svg class="icon" width="40" height="40"><use href="#i-target"/></svg></div>
          <h3>${t('common.empty')}</h3>
          <p>${t('common.createFirst')}</p>
          <button class="btn btn--primary" id="empty-add">${t('goals.new')}</button>
        </div>`;
      const eb = el.querySelector('#empty-add'); if(eb) eb.onclick = ()=> openGoalForm();
      return;
    }
    el.innerHTML = '';
    list.forEach(g=>{
      const row = document.createElement('div');
      row.className = 'goal-row-card';
      const pct = g.progress||0;
      const statusClass = g.status==='completed' ? 'is-done' : (g.status==='paused'?'is-paused':'');
      row.innerHTML = `
        <div class="goal-row-card__main">
          <div class="goal-row-card__head">
            <h3 class="goal-row-card__title">${eh(g.title)}</h3>
            <span class="badge badge--level">${g.level==='yearly'?'سالانه':g.level==='monthly'?'ماهانه':g.level==='weekly'?'هفتگی':'دلخواه'}</span>
            <span class="badge badge--${['active','completed','paused','cancelled'].includes(g.status)?g.status:'active'}">${t('goals.statuses.'+ (['active','completed','paused','cancelled'].includes(g.status)?g.status:'active'))}</span>
          </div>
          <div class="goal-row-card__meta">
            <span>${eh(g.category||'-')}</span>
            ${g.target?`<span>${t('goals.target')}: ${fmtDate(g.target, getLang())}</span>`:''}
            ${g.start?`<span>${t('goals.start')}: ${fmtDate(g.start, getLang())}</span>`:''}
          </div>
          <div class="progress goal-row-card__bar" style="--value:${pct}%;--bar:var(--bar-green)"><span></span></div>
        </div>
        <div class="goal-row-card__side">
          <span class="goal-row-card__pct">${pct}%</span>
          <div class="goal-row-card__actions">
            <button class="icon-btn" data-edit="${g.id}" title="${t('common.edit')}"><svg class="icon"><use href="#i-pencil"/></svg></button>
            <button class="icon-btn" data-del="${g.id}" title="${t('common.delete')}"><svg class="icon"><use href="#i-trash"/></svg></button>
          </div>
        </div>`;
      el.appendChild(row);
    });
    el.querySelectorAll('[data-edit]').forEach(b=> b.onclick = ()=> openGoalForm(b.dataset.edit));
    el.querySelectorAll('[data-del]').forEach(b=> b.onclick = async ()=>{ if(await confirmDialog(t('common.deleteConfirm'))){ await deleteItem('goals', b.dataset.del); toast(t('common.success')); render(mount); } });
  }

  mount.querySelector('#btn-new-goal').onclick = ()=> openGoalForm();
  ['#goal-search'].forEach(s=> mount.querySelector(s).addEventListener('input', draw));
  ['#goal-cat-filter','#goal-status-filter'].forEach(s=> mount.querySelector(s).addEventListener('change', draw));
  draw();

  function openGoalForm(id){
    const g = id ? d.goals.find(x=>x.id===id) : null;
    const cats = d.categories.goals||[];
    const html = `
      <div class="modal__header">
        <h2 class="modal__title">${id?t('goals.edit'):t('goals.new')}</h2>
        <button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button>
      </div>
      <form id="goal-form" class="form-grid">
        <div class="field field--full"><label>${t('goals.name')}</label><input name="title" value="${eh(g?.title||'')}" required placeholder="${t('goals.name')}"></div>
        <div class="field field--full"><label>${t('goals.desc')}</label><textarea name="desc" rows="3">${eh(g?.desc||'')}</textarea></div>
        <div class="field"><label>${t('goals.category')}</label>
          <select name="category" id="goal-cat-sel">${cats.map(c=>`<option value="${eh(c)}" ${g?.category===c?'selected':''}>${eh(c)}</option>`).join('')}<option value="__new__">+ ${t('goals.addCategory')}</option></select>
        </div>
        <div class="field"><label>سطح هدف</label>
          <select name="level">
            ${['yearly','monthly','weekly','custom'].map(l=>`<option value="${l}" ${g?.level===l?'selected':''}>${l==='yearly'?'سالانه':l==='monthly'?'ماهانه':l==='weekly'?'هفتگی':'دلخواه'}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>هدف والد</label>
          <select name="parentGoalId"><option value="">-</option>${(d.goals||[]).filter(x=>x.id!==g?.id).map(x=>`<option value="${x.id}" ${g?.parentGoalId===x.id?'selected':''}>${eh(x.title)}</option>`).join('')}</select>
        </div>
        <div class="field" id="new-cat-wrap" style="display:none"><label>${t('goals.categories')}</label><input name="newcat"></div>
        <div class="field"><label>${t('goals.start')}</label><input type="text" name="start" value="${g?.start ? (getLang()==='fa' ? gregorianToShamsi(g.start) : g.start) : ''}" placeholder="${getLang()==='fa'?'1403/08/15':'YYYY-MM-DD'}"></div>
        <div class="field"><label>${t('goals.target')}</label><input type="text" name="target" value="${g?.target ? (getLang()==='fa' ? gregorianToShamsi(g.target) : g.target) : ''}" placeholder="${getLang()==='fa'?'1403/08/15':'YYYY-MM-DD'}"></div>
        <div class="field"><label>${t('goals.measure')}</label><input name="measure" value="${eh(g?.measure||'')}"></div>
        <div class="field"><label>${t('goals.progress')}</label><input type="number" min="0" max="100" name="progress" value="${g?.progress||0}"></div>
        <div class="field field--full"><label>${t('goals.status')}</label>
          <select name="status">
            ${['active','completed','paused','cancelled'].map(s=>`<option value="${s}" ${g?.status===s?'selected':''}>${t('goals.statuses.'+s)}</option>`).join('')}
          </select>
        </div>
        <div class="modal__actions">
          <button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button>
          <button type="submit" class="btn btn--primary">${t('common.save')}</button>
        </div>
      </form>`;
    const {overlay} = openModal(html, (ov, closeModal)=>{
      const form = ov.querySelector('#goal-form');
      const startInp = form.querySelector('input[name="start"]');
      const targetInp = form.querySelector('input[name="target"]');
      if(startInp) attachDatePicker(startInp);
      if(targetInp) attachDatePicker(targetInp);
      const catSel = form.querySelector('#goal-cat-sel');
      if(catSel) catSel.onchange = ()=>{ ov.querySelector('#new-cat-wrap').style.display = catSel.value==='__new__'?'':'none'; };
      form.onsubmit = async e=>{
        e.preventDefault();
        const fd = new FormData(form);
        let category = fd.get('category');
        if(category==='__new__'){ category = fd.get('newcat'); if(category){ (await import('../store.js?v=36')).addCategory('goals', category); } }
        let start = fd.get('start'); let target = fd.get('target');
        if(getLang()==='fa'){ start = shamsiToGregorian(start); target = shamsiToGregorian(target); }
        const payload = {
          title: fd.get('title'),
          desc: fd.get('desc'),
          category,
          level: fd.get('level')||'monthly',
          parentGoalId: fd.get('parentGoalId')||null,
          start,
          target,
          measure: fd.get('measure'),
          progress: Number(fd.get('progress'))||0,
          status: fd.get('status')
        };
        if(!payload.title){ toast(t('common.error'),'error'); return; }
        if(id){ await updateItem('goals', id, payload); } else { await addItem('goals', payload); }
        toast(t('common.success'));
        closeModal();
        render(mount);
      };
    });
  }
}