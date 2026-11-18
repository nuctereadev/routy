import { t } from './i18n.js?v=30';

let toastContainer = null;
function ensureToast(){
  if(toastContainer) return;
  toastContainer = document.createElement('div');
  toastContainer.className = 'toast-container';
  document.body.appendChild(toastContainer);
}

export function toast(msg, type='success'){
  ensureToast();
  const el = document.createElement('div');
  el.className = 'toast toast--'+type;
  el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(()=>{ el.classList.add('toast--out'); setTimeout(()=>el.remove(),300); }, 2500);
}

/* ---- modal stack: escape-to-close + background scroll lock ---- */
const modalStack = [];
function onModalKey(e){
  if(e.key==='Escape' && modalStack.length) modalStack[modalStack.length-1]();
}
function pushModal(close){
  modalStack.push(close);
  if(modalStack.length===1){
    document.body.classList.add('modal-open');
    document.addEventListener('keydown', onModalKey);
  }
}
function popModal(close){
  const i = modalStack.indexOf(close);
  if(i>=0) modalStack.splice(i,1);
  if(!modalStack.length){
    document.body.classList.remove('modal-open');
    document.removeEventListener('keydown', onModalKey);
  }
}

export function confirmDialog(message){
  return new Promise(resolve=>{
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal modal--sm">
        <p class="modal__msg">${message}</p>
        <div class="modal__actions">
          <button class="btn btn--ghost" data-cancel>${t('common.cancel')}</button>
          <button class="btn btn--danger" data-ok>${t('common.confirm')}</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    let done = false;
    const finish = (val)=>{
      if(done) return; done = true;
      overlay.remove(); popModal(close);
      document.removeEventListener('keydown', onKey);
      resolve(val);
    };
    const onKey = e=>{ if(e.key==='Escape') finish(false); };
    const close = ()=> finish(false);
    pushModal(close);
    document.addEventListener('keydown', onKey);
    overlay.querySelector('[data-cancel]').onclick = close;
    overlay.querySelector('[data-ok]').onclick = ()=> finish(true);
    overlay.addEventListener('click', e=>{ if(e.target===overlay) close(); });
  });
}

export function openModal(html, onMount){
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `<div class="modal">${html}</div>`;
  document.body.appendChild(overlay);
  const close = ()=>{ overlay.remove(); popModal(close); };
  pushModal(close);
  if(onMount) onMount(overlay, close);
  overlay.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
  overlay.addEventListener('click', e=>{ if(e.target===overlay) close(); });
  return { overlay, close };
}

export function closeModal(){ document.querySelectorAll('.modal-overlay').forEach(o=>o.remove()); modalStack.length=0; document.body.classList.remove('modal-open'); }
