import { uid, now, deepClone } from './util.js?v=25';
import { currentUser } from './auth.js?v=25';

const DATA_VERSION = 1;

function dataKey(){
  const u = currentUser();
  return 'routy_data_' + (u ? u.id : 'guest');
}

const defaultData = () => {
  const today = new Date().toLocaleDateString('en-CA');
  return {
  version: DATA_VERSION,
  goals: [
    { id: 'g1', title: 'English C1', desc: '', category: 'Learning', start: '', target: '2025-11-30', measure: '', progress: 78, status: 'active', milestones: [], createdAt: now(), updatedAt: now() },
    { id: 'g2', title: 'Russian B2', desc: '', category: 'Learning', start: '', target: '2025-12-15', measure: '', progress: 62, status: 'active', milestones: [], createdAt: now(), updatedAt: now() },
    { id: 'g3', title: 'YouTube Monetization', desc: '', category: 'Work', start: '', target: '2026-02-28', measure: '', progress: 45, status: 'active', milestones: [], createdAt: now(), updatedAt: now() }
  ],
  tasks: [
    { id: 't1', title: 'English - 1 hour practice', desc: 'Listening, reading, vocabulary', priority: 'high', due: today, category: 'Study', status: 'todo', goalId: null, notes: '', repeat: 'none', repeatDays: [], completions: [], createdAt: now(), updatedAt: now(), completedAt: null },
    { id: 't2', title: 'Russian - 1 hour practice', desc: 'Vocabulary and grammar', priority: 'high', due: today, category: 'Study', status: 'todo', goalId: null, notes: '', repeat: 'none', repeatDays: [], completions: [], createdAt: now(), updatedAt: now(), completedAt: null },
    { id: 't3', title: '30 min Listening', desc: '', priority: 'med', due: today, category: 'Study', status: 'todo', goalId: null, notes: '', repeat: 'none', repeatDays: [], completions: [], createdAt: now(), updatedAt: now(), completedAt: null },
    { id: 't4', title: 'Edit YouTube Video', desc: '', priority: 'med', due: today, category: 'Work', status: 'todo', goalId: null, notes: '', repeat: 'none', repeatDays: [], completions: [], createdAt: now(), updatedAt: now(), completedAt: null },
    { id: 't5', title: 'Study English Grammar', desc: '', priority: 'med', due: today, category: 'Study', status: 'done', goalId: null, notes: '', repeat: 'none', repeatDays: [], completions: [], createdAt: now(), updatedAt: now(), completedAt: new Date().toISOString() }
  ],
  habits: [
    { id: 'h1', name: 'English practice (1h)', freq: 'daily', completedDates: [], createdAt: now(), updatedAt: now() },
    { id: 'h2', name: 'Russian practice (1h)', freq: 'daily', completedDates: [], createdAt: now(), updatedAt: now() }
  ],
  notes: [
    { id: 'n1', title: "Today's Note", content: 'Today is a great day to learn and grow...', category: 'Journal', createdAt: now(), updatedAt: now() }
  ],
  categories: { goals: ['Personal','Learning','Work','Health'], tasks: ['Work','Study','Personal','Health'], notes: ['Journal','Ideas','Work'] },
  planner: { weekPriorities: [], weekGoals: [] },
  settings: { notifications: false }
  };
};

let cache = null;

export function load(){
  if(cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(dataKey())) || null; } catch(e){ cache=null; }
  if(!cache){ cache = defaultData(); save(); }
  // migrate
  if(!cache.categories) cache.categories = defaultData().categories;
  if(!cache.planner) cache.planner = defaultData().planner;
  if(!cache.settings) cache.settings = defaultData().settings;
  cache.tasks.forEach(t=>{ if(!t.repeat) t.repeat='none'; if(!t.completions) t.completions=[]; if(!t.repeatDays) t.repeatDays=[]; });
  return cache;
}

export function save(){
  try {
    localStorage.setItem(dataKey(), JSON.stringify(cache));
    return true;
  } catch(e){
    console.warn('ROUTY: save failed (storage quota?)', e);
    return false;
  }
}

export function getData(){ if(!cache) load(); return cache; }
export function resetCache(){ cache=null; }

export function resetData(){ cache = defaultData(); save(); }

// Generic CRUD helpers
export function addItem(collection, item){
  const d = getData();
  const rec = { id: uid(), createdAt: now(), updatedAt: now(), ...item };
  d[collection].push(rec);
  save();
  return rec;
}
export function updateItem(collection, id, patch){
  const d = getData();
  const idx = d[collection].findIndex(x=>x.id===id);
  if(idx===-1) return null;
  d[collection][idx] = { ...d[collection][idx], ...patch, updatedAt: now() };
  save();
  return d[collection][idx];
}
export function deleteItem(collection, id){
  const d = getData();
  d[collection] = d[collection].filter(x=>x.id!==id);
  // cleanup references
  if(collection==='goals'){
    d.tasks.forEach(t=>{ if(t.goalId===id) t.goalId=null; });
  }
  save();
}

// Export/import
export function exportData(){ return deepClone(getData()); }
export function importData(obj){
  if(!obj || typeof obj!=='object' || Array.isArray(obj)) throw new Error('invalid');
  if(!Array.isArray(obj.goals) || !Array.isArray(obj.tasks) || !Array.isArray(obj.habits) || !Array.isArray(obj.notes)) throw new Error('invalid');
  // size guard: reject absurdly large imports
  const raw = JSON.stringify(obj);
  if(raw.length > 5 * 1024 * 1024) throw new Error('too large');
  const d = defaultData();
  const merged = { ...d, ...obj, version: DATA_VERSION };
  // ensure arrays of objects
  for(const k of ['goals','tasks','habits','notes']){
    merged[k] = (merged[k]||[]).filter(x=>x && typeof x==='object' && !Array.isArray(x));
  }
  cache = merged;
  save();
  return true;
}

// Stats helpers
export function taskStats(){
  const d = getData();
  const total = d.tasks.length;
  const done = d.tasks.filter(t=>t.status==='done').length;
  const overdue = d.tasks.filter(t=>t.status!=='done' && t.due && t.due < new Date().toLocaleDateString('en-CA')).length;
  const rate = total? Math.round(done/total*100):0;
  return { total, done, overdue, rate };
}