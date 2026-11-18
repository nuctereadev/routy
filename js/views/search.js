import { t } from '../i18n.js?v=33';
import { getData } from '../store.js?v=33';
import { escapeHtml as eh } from '../util.js?v=33';
import { navigate } from '../router.js?v=33';

export function render(mount){
  const d = getData();
  mount.innerHTML = `
    <div class="view">
      <h1 class="view__title">${t('nav.search')}</h1>
      <input class="input" id="global-search" placeholder="${t('common.search')}">
      <div id="search-results" class="list"></div>
    </div>`;
  const input = mount.querySelector('#global-search');
  const res = mount.querySelector('#search-results');
  function draw(){
    const q = input.value.toLowerCase().trim();
    if(!q){ res.innerHTML=''; return; }
    const items = [];
    d.tasks.forEach(x=>{ if(x.title.toLowerCase().includes(q)) items.push({type:'task',id:x.id,title:x.title}); });
    d.goals.forEach(x=>{ if(x.title.toLowerCase().includes(q)) items.push({type:'goal',id:x.id,title:x.title}); });
    d.notes.forEach(x=>{ if((x.title||'').toLowerCase().includes(q) || (x.content||'').toLowerCase().includes(q)) items.push({type:'note',id:x.id,title:x.title||'Note'}); });
    if(items.length===0){ res.innerHTML = `<div class="empty">${t('common.empty')}</div>`; return; }
    res.innerHTML='';
    items.forEach(it=>{
      const row = document.createElement('div');
      row.className='search-row';
      row.innerHTML = `<span class="badge">${it.type}</span><span>${eh(it.title)}</span>`;
      row.onclick = ()=>{
        if(it.type==='task') navigate('tasks');
        else if(it.type==='goal') navigate('goals');
        else navigate('journal');
      };
      res.appendChild(row);
    });
  }
  input.addEventListener('input', draw);
}