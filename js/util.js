export const uid = () => crypto.randomUUID ? crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2));
export const now = () => new Date().toISOString();
export const todayStr = () => new Date().toLocaleDateString('en-CA');
export const localDate = (iso) => iso ? new Date(iso).toLocaleDateString('en-CA') : todayStr();
export function escapeHtml(s){ return String(s ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
export function fmtDate(d, lang){
  if(!d) return '';
  try{
    const date = new Date(d.length===10 ? d+'T00:00:00' : d);
    if(isNaN(date.getTime())) return d;
    if(lang==='fa'){
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year:'numeric', month:'long', day:'numeric' }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', { year:'numeric', month:'short', day:'numeric' }).format(date);
  }catch(e){ return d; }
}
export function fmtDateShort(d, lang){
  if(!d) return '';
  try{
    const date = new Date(d.length===10 ? d+'T00:00:00' : d);
    if(isNaN(date.getTime())) return d;
    if(lang==='fa'){
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year:'numeric', month:'short', day:'numeric' }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', { year:'numeric', month:'short', day:'numeric' }).format(date);
  }catch(e){ return d; }
}
export function fmtDayLabel(d, lang){
  if(!d) return '';
  try{
    const date = new Date(d.length===10 ? d+'T00:00:00' : d);
    if(isNaN(date.getTime())) return d;
    if(lang==='fa'){
      return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { month:'short', day:'numeric' }).format(date);
    }
    return new Intl.DateTimeFormat('en-US', { month:'short', day:'numeric' }).format(date);
  }catch(e){ return d; }
}
export function daysBetween(a,b){ return Math.round((new Date(b)-new Date(a))/(86400000)); }
export function clamp(n,min,max){ return Math.max(min, Math.min(max, n)); }

// Jalali <-> Gregorian conversion, backed by the browser's Persian calendar.
const faDigits = '۰۱۲۳۴۵۶۷۸۹';
function normalizeDigits(s){ return String(s??'').replace(/[۰-۹]/g, d=> String(faDigits.indexOf(d))).replace(/[٠-٩]/g, d=> String(d.charCodeAt(0)-0x0660)); }
const persianFmt = new Intl.DateTimeFormat('en-US-u-ca-persian', { year:'numeric', month:'2-digit', day:'2-digit', timeZone:'UTC' });
function jalaliParts(date){
  const parts = persianFmt.formatToParts(date);
  const get = (type)=> normalizeDigits(parts.find(p=>p.type===type)?.value || '');
  return { jy:+get('year'), jm:+get('month'), jd:+get('day') };
}
const pad2 = (n)=> String(n).padStart(2,'0');

export function toJalaali(gy, gm, gd){
  const j = jalaliParts(new Date(Date.UTC(+gy, +gm-1, +gd)));
  return { jy:j.jy, jm:j.jm, jd:j.jd };
}
export function toGregorian(jy, jm, jd){
  const s = shamsiToGregorian(`${jy}/${jm}/${jd}`);
  if(!s) return { gy:NaN, gm:NaN, gd:NaN };
  const [gy,gm,gd] = s.split('-').map(Number);
  return { gy, gm, gd };
}
export function shamsiToGregorian(str){
  if(!str) return '';
  const s = normalizeDigits(str).trim().replace(/[^\d\/\-]/g,'').replace(/[^\d]+/g,'/');
  const m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if(!m) return '';
  const jy=+m[1], jm=+m[2], jd=+m[3];
  if(jy<1000 || jy>1500 || jm<1 || jm>12 || jd<1 || jd>31) return '';
  const start = Date.UTC(jy+620, 0, 1);
  for(let i=0;i<800;i++){
    const d = new Date(start + i*86400000);
    const p = jalaliParts(d);
    if(p.jy===jy && p.jm===jm && p.jd===jd) return d.toISOString().slice(0,10);
  }
  return '';
}
export function gregorianToShamsi(str){
  if(!str) return '';
  const s = normalizeDigits(str).trim();
  const m = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if(!m) return str;
  const j = jalaliParts(new Date(Date.UTC(+m[1], +m[2]-1, +m[3])));
  return j.jy + '/' + pad2(j.jm) + '/' + pad2(j.jd);
}
export function deepClone(o){ return JSON.parse(JSON.stringify(o)); }
export function downloadJSON(obj, filename){
  const blob = new Blob([JSON.stringify(obj,null,2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}