import { getLang, setLang } from './i18n.js?v=26';

export function getTheme(){ return localStorage.getItem('routy_theme') || 'light'; }
export function setTheme(t){ localStorage.setItem('routy_theme', t); applyTheme(); }

function ensureControls(){
  if(!document.getElementById('theme-light')){
    const l = document.createElement('input'); l.type='radio'; l.name='theme'; l.id='theme-light'; l.className='vh';
    const d = document.createElement('input'); d.type='radio'; d.name='theme'; d.id='theme-dark'; d.className='vh';
    document.body.appendChild(l); document.body.appendChild(d);
  }
  if(!document.getElementById('lang')){
    const sel = document.createElement('select'); sel.id='lang'; sel.className='vh';
    const o1 = document.createElement('option'); o1.value='fa'; o1.textContent='فارسی';
    const o2 = document.createElement('option'); o2.value='en'; o2.textContent='English';
    sel.appendChild(o1); sel.appendChild(o2);
    document.body.appendChild(sel);
  }
}

export function applyTheme(){
  ensureControls();
  const th = getTheme();
  document.getElementById('theme-light').checked = (th==='light');
  document.getElementById('theme-dark').checked = (th==='dark');
  document.documentElement.style.colorScheme = th==='dark'?'dark':'light';
}

export function applyLang(){
  ensureControls();
  const lang = getLang();
  const sel = document.getElementById('lang');
  sel.value = lang;
  // trigger checked option
  Array.from(sel.options).forEach(o=>{ o.selected = (o.value===lang); });
  const ev = new Event('change', {bubbles:true});
  sel.dispatchEvent(ev);
  // set css vars manually in case :has not supported? keep
  document.documentElement.style.setProperty('--dir', lang==='fa'?'rtl':'ltr');
  document.documentElement.dir = lang==='fa'?'rtl':'ltr';
  document.documentElement.lang = lang==='fa'?'fa':'en';
}