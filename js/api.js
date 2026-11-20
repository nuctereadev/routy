import { API_BASE, USE_API } from './config.js?v=36';

const TOKEN_KEY = 'routy_token';

export function getToken(){ return localStorage.getItem(TOKEN_KEY); }
export function setToken(t){ if(t) localStorage.setItem(TOKEN_KEY, t); else localStorage.removeItem(TOKEN_KEY); }

async function request(path, opts = {}){
  if(!USE_API) throw new Error('API disabled');
  const headers = { 'Content-Type': 'application/json', ...(opts.headers||{}) };
  const token = getToken();
  if(token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API_BASE + path, { ...opts, headers });
  if(!res.ok){
    let msg = 'request failed';
    try { const j = await res.json(); msg = j.error || msg; } catch(_){}
    const err = new Error(msg); err.status = res.status; throw err;
  }
  if(res.status === 204) return null;
  return res.json();
}

export const api = {
  // auth
  register: (body) => request('/api/auth/register', { method:'POST', body: JSON.stringify(body) }),
  login:    (body) => request('/api/auth/login',    { method:'POST', body: JSON.stringify(body) }),
  me:       ()     => request('/api/auth/me'),
  profile:  (body) => request('/api/auth/profile',  { method:'PUT',  body: JSON.stringify(body) }),
  // collections
  listGoals:   () => request('/api/goals'),
  createGoal:  (b) => request('/api/goals', { method:'POST', body: JSON.stringify(b) }),
  updateGoal:  (id,b) => request('/api/goals/'+id, { method:'PUT', body: JSON.stringify(b) }),
  deleteGoal:  (id) => request('/api/goals/'+id, { method:'DELETE' }),

  listTasks:   () => request('/api/tasks'),
  createTask:  (b) => request('/api/tasks', { method:'POST', body: JSON.stringify(b) }),
  updateTask:  (id,b) => request('/api/tasks/'+id, { method:'PUT', body: JSON.stringify(b) }),
  deleteTask:  (id) => request('/api/tasks/'+id, { method:'DELETE' }),

  listHabits:  () => request('/api/habits'),
  createHabit: (b) => request('/api/habits', { method:'POST', body: JSON.stringify(b) }),
  updateHabit: (id,b) => request('/api/habits/'+id, { method:'PUT', body: JSON.stringify(b) }),
  deleteHabit: (id) => request('/api/habits/'+id, { method:'DELETE' }),

  listNotes:   () => request('/api/notes'),
  createNote:  (b) => request('/api/notes', { method:'POST', body: JSON.stringify(b) }),
  updateNote:  (id,b) => request('/api/notes/'+id, { method:'PUT', body: JSON.stringify(b) }),
  deleteNote:  (id) => request('/api/notes/'+id, { method:'DELETE' }),

  listRoutines:   () => request('/api/routines'),
  createRoutine:  (b) => request('/api/routines', { method:'POST', body: JSON.stringify(b) }),
  updateRoutine:  (id,b) => request('/api/routines/'+id, { method:'PUT', body: JSON.stringify(b) }),
  deleteRoutine:  (id) => request('/api/routines/'+id, { method:'DELETE' }),

  categories:  () => request('/api/categories'),
  addCategory: (b) => request('/api/categories', { method:'POST', body: JSON.stringify(b) }),

  planner:     () => request('/api/planner'),
  savePlanner: (b) => request('/api/planner', { method:'PUT', body: JSON.stringify(b) }),

  settings:    () => request('/api/settings'),
  saveSettings:(b) => request('/api/settings', { method:'PUT', body: JSON.stringify(b) }),

  export:      () => request('/api/export'),
  health:      () => request('/api/health')
};
export { USE_API };
