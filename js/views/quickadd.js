import { t } from '../i18n.js?v=26';
import { getData, addItem } from '../store.js?v=26';
import { openModal, toast } from '../ui.js?v=26';
import { escapeHtml as eh } from '../util.js?v=26';
import { openTaskForm } from './tasks.js?v=26';

function refreshView(){
  const name = (window.location.hash||'#dashboard').replace('#','')||'dashboard';
  import('../router.js?v=26').then(r=> r.navigate(name));
}

export function open(type='task'){
  const d = getData();

  // Tasks use the full editor everywhere — no reduced "title-only" dialog.
  if(type==='task'){
    openTaskForm(null, refreshView, { due: new Date().toLocaleDateString('en-CA') });
    return;
  }

  let html='';
  if(type==='goal'){
    html = `<div class="modal__header"><h2 class="modal__title">${t('goals.new')}</h2><button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button></div>
    <form id="qa-form" class="form-grid">
      <div class="field field--full"><label>${t('goals.name')}</label><input name="title" required placeholder="${t('goals.name')}"></div>
      <div class="field field--full"><label>${t('goals.category')}</label><select name="category">${(d.categories.goals||[]).map(c=>`<option>${eh(c)}</option>`).join('')}</select></div>
      <div class="modal__actions"><button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button><button type="submit" class="btn btn--primary">${t('common.save')}</button></div>
    </form>`;
  } else {
    html = `<div class="modal__header"><h2 class="modal__title">${t('journal.new')}</h2><button class="icon-btn" data-close aria-label="${t('common.close')}">✕</button></div>
    <form id="qa-form" class="form-grid">
      <div class="field field--full"><label>${t('journal.titleField')}</label><input name="title" required placeholder="${t('journal.titleField')}"></div>
      <div class="field field--full"><label>${t('journal.content')}</label><textarea name="content" rows="3"></textarea></div>
      <div class="modal__actions"><button type="button" class="btn btn--ghost" data-close>${t('common.cancel')}</button><button type="submit" class="btn btn--primary">${t('common.save')}</button></div>
    </form>`;
  }
  openModal(html, (ov, closeModal)=>{
    const form = ov.querySelector('#qa-form');
    form.onsubmit = async e=>{
      e.preventDefault();
      const fd = new FormData(form);
      if(type==='goal') await addItem('goals', { title: fd.get('title'), category: fd.get('category'), status:'active', progress:0 });
      else await addItem('notes', { title: fd.get('title'), content: fd.get('content'), category: (d.categories.notes||[])[0] });
      toast(t('common.success'));
      closeModal();
      refreshView();
    };
  });
}
