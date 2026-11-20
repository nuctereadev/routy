import { uid, now, deepClone } from './util.js?v=36';
import { currentUser } from './auth.js?v=36';
import { api, USE_API } from './api.js?v=36';

const DATA_VERSION = 1;

function dataKey(){
  const u = currentUser();
  return 'routy_data_' + (u ? u.id : 'guest');
}

const defaultData = () => {
  return {
  version: DATA_VERSION,
  goals: [],
  tasks: [],
  habits: [],
  notes: [],
  routines: [],
  categories: { goals: ['Personal','Learning','Work','Health'], tasks: ['Work','Study','Personal','Health'], notes: ['Journal','Ideas','Work'] },
  planner: { weekPriorities: [], weekGoals: [] },
  settings: { notifications: false }
  };
};

let cache = null;

export async function load(){
  if(cache) return cache;
  if(USE_API){
    try {
      const data = await api.export();
      cache = normalizeImported(data);
      return cache;
    } catch(e){
      console.error('ROUTY: load from API failed', e);
      // Do NOT fall back to demo data in API mode; surface the error.
      throw e;
    }
  }
  try { cache = JSON.parse(localStorage.getItem(dataKey()) || null); } catch(e){ cache=null; }
  if(!cache){ cache = defaultData(); save(); }
  migrate();
  return cache;
}

function normalizeImported(obj){
  const d = defaultData();
  const merged = { ...d, ...obj, version: DATA_VERSION };
  for(const k of ['goals','tasks','habits','notes','routines']){
    merged[k] = (merged[k]||[]).filter(x=>x && typeof x==='object' && !Array.isArray(x));
  }
  if(!merged.categories) merged.categories = d.categories;
  if(!merged.planner) merged.planner = d.planner;
  if(!merged.settings) merged.settings = d.settings;
  return merged;
}

function migrate(){
  if(!cache.categories) cache.categories = defaultData().categories;
  if(!cache.planner) cache.planner = defaultData().planner;
  if(!cache.settings) cache.settings = defaultData().settings;
  (cache.tasks||[]).forEach(t=>{ if(!t.repeat) t.repeat='none'; if(!t.completions) t.completions=[]; if(!t.repeatDays) t.repeatDays=[]; });
}

export function save(){
  if(USE_API) return true; // server persists on each mutation
  try {
    localStorage.setItem(dataKey(), JSON.stringify(cache));
    return true;
  } catch(e){
    console.warn('ROUTY: save failed (storage quota?)', e);
    return false;
  }
}

export function getData(){ if(!cache) {
  if(USE_API){ cache = { version: DATA_VERSION, goals:[], tasks:[], habits:[], notes:[], categories:{goals:[],tasks:[],notes:[]}, planner:{weekPriorities:[],weekGoals:[]}, settings:{notifications:false} }; }
  else { try { cache = JSON.parse(localStorage.getItem(dataKey())||'null'); }catch(e){} if(!cache) cache = defaultData(); }
} return cache; }
export function resetCache(){ cache=null; }

export function resetData(){ cache = defaultData(); save(); }

// Generic CRUD helpers (async-aware)
export async function addItem(collection, item){
  const d = getData();
  if(USE_API){
    try {
      let rec;
      if(collection==='goals'){ const r = await api.createGoal(item); rec = r.goal; }
      else if(collection==='tasks'){ const r = await api.createTask(item); rec = r.task; }
      else if(collection==='habits'){ const r = await api.createHabit(item); rec = r.habit; }
      else if(collection==='notes'){ const r = await api.createNote(item); rec = r.note; }
      else if(collection==='routines'){ const r = await api.createRoutine(item); rec = r.routine; }
      else { rec = { id: uid(), createdAt: now(), updatedAt: now(), ...item }; }
      d[collection].push(rec);
      return rec;
    } catch(e){ console.error(e); throw e; }
  }
  const rec = { id: uid(), createdAt: now(), updatedAt: now(), ...item };
  d[collection].push(rec);
  save();
  return rec;
}

export async function updateItem(collection, id, patch){
  const d = getData();
  const idx = d[collection].findIndex(x=>x.id===id);
  if(idx===-1) return null;
  if(USE_API){
    try {
      let rec;
      if(collection==='goals'){ const r = await api.updateGoal(id, patch); rec = r.goal; }
      else if(collection==='tasks'){ const r = await api.updateTask(id, patch); rec = r.task; }
      else if(collection==='habits'){ const r = await api.updateHabit(id, patch); rec = r.habit; }
      else if(collection==='notes'){ const r = await api.updateNote(id, patch); rec = r.note; }
      else if(collection==='routines'){ const r = await api.updateRoutine(id, patch); rec = r.routine; }
      else if(collection==='planner'){ await api.savePlanner(patch); rec = d[collection][idx]; }
      else if(collection==='settings'){ await api.saveSettings(patch); rec = d[collection][idx]; }
      else { rec = { ...d[collection][idx], ...patch, updatedAt: now() }; }
      if(rec) d[collection][idx] = { ...d[collection][idx], ...rec, updatedAt: now() };
      return d[collection][idx];
    } catch(e){ console.error(e); throw e; }
  }
  d[collection][idx] = { ...d[collection][idx], ...patch, updatedAt: now() };
  save();
  return d[collection][idx];
}

export async function deleteItem(collection, id){
  const d = getData();
  if(USE_API){
    try {
      if(collection==='goals') await api.deleteGoal(id);
      else if(collection==='tasks') await api.deleteTask(id);
      else if(collection==='habits') await api.deleteHabit(id);
      else if(collection==='notes') await api.deleteNote(id);
      else if(collection==='routines') await api.deleteRoutine(id);
    } catch(e){ console.error(e); throw e; }
  }
  d[collection] = d[collection].filter(x=>x.id!==id);
  if(collection==='goals'){
    d.tasks.forEach(t=>{ if(t.goalId===id) t.goalId=null; });
  }
  if(!USE_API) save();
}

// Export/import
export function exportData(){ return deepClone(getData()); }
export async function importData(obj){
  if(!obj || typeof obj!=='object' || Array.isArray(obj)) throw new Error('invalid');
  if(!Array.isArray(obj.goals) || !Array.isArray(obj.tasks) || !Array.isArray(obj.habits) || !Array.isArray(obj.notes)) throw new Error('invalid');
  const raw = JSON.stringify(obj);
  if(raw.length > 5 * 1024 * 1024) throw new Error('too large');
  cache = normalizeImported(obj);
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

// Categories helper for API mode
export async function loadCategories(){
  if(!USE_API) return getData().categories;
  try {
    const r = await api.categories();
    const d = getData();
    d.categories = r.categories;
    return d.categories;
  } catch(e){ return getData().categories; }
}
export async function addCategory(kind, name){
  const d = getData();
  if(!d.categories[kind]) d.categories[kind] = [];
  if(!d.categories[kind].includes(name)) d.categories[kind].push(name);
  if(USE_API){ try { await api.addCategory({kind, name}); } catch(e){ console.error(e); } }
  else save();
}
export async function loadPlanner(){
  if(!USE_API) return getData().planner;
  try { const r = await api.planner(); const d = getData(); d.planner = r.planner; return d.planner; }
  catch(e){ return getData().planner; }
}
export async function savePlannerData(p){
  const d = getData(); d.planner = p;
  if(USE_API){ try { await api.savePlanner(p); } catch(e){ console.error(e); } }
  else save();
}
export async function loadSettings(){
  if(!USE_API) return getData().settings;
  try { const r = await api.settings(); const d = getData(); d.settings = r.settings; return d.settings; }
  catch(e){ return getData().settings; }
}
export async function saveSettingsData(s){
  const d = getData(); d.settings = s;
  if(USE_API){ try { await api.saveSettings(s); } catch(e){ console.error(e); } }
  else save();
}
