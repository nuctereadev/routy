// ROUTY authentication.
// When API_BASE is configured (js/config.js), auth goes through the ROUTY backend
// (Neon Function + Postgres). Otherwise falls back to local demo mode (localStorage).
import { uid, now } from './util.js?v=26';
import { api, USE_API, setToken, getToken } from './api.js?v=26';

const USERS_KEY = 'routy_users';
const SESSION_KEY = 'routy_session';

function getUsers(){ try { return JSON.parse(localStorage.getItem(USERS_KEY)||'[]'); } catch(e){ return []; } }
function saveUsers(u){ localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

export function currentUser(){
  // API mode: session cached from login
  const s = localStorage.getItem(SESSION_KEY);
  if(!s) return null;
  try { return JSON.parse(s); } catch(e){ return null; }
}
export function isAuthenticated(){ return !!currentUser() && (USE_API ? !!getToken() : true); }

// ---- API mode ----
async function apiRegister({name,email,password}){
  const r = await api.register({name,email,password});
  setToken(r.token);
  localStorage.setItem(SESSION_KEY, JSON.stringify(r.user));
  return r.user;
}
async function apiLogin({email,password}){
  const r = await api.login({email,password});
  setToken(r.token);
  localStorage.setItem(SESSION_KEY, JSON.stringify(r.user));
  return r.user;
}

// ---- Demo mode ----
function demoRegister({name,email,password}){
  name = String(name||'').trim().slice(0,80);
  email = String(email||'').trim().slice(0,120);
  password = String(password||'');
  if(!name) throw new Error('invalid name');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('invalid email');
  if(password.length < 4 || password.length > 200) throw new Error('invalid password');
  const users = getUsers();
  if(users.some(u=>u.email.toLowerCase()===email.toLowerCase())) throw new Error('exists');
  const user = { id: uid(), name, email, password, createdAt: now() };
  users.push(user);
  saveUsers(users);
  const session = { id: user.id, name: user.name, email: user.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}
function demoLogin({email,password}){
  const users = getUsers();
  const user = users.find(u=>u.email.toLowerCase()===String(email||'').toLowerCase() && u.password===password);
  if(!user) throw new Error('invalid');
  const session = { id: user.id, name: user.name, email: user.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function register(payload){
  if(USE_API) return apiRegister(payload);
  return demoRegister(payload);
}
export async function login(payload){
  if(USE_API) return apiLogin(payload);
  return demoLogin(payload);
}
export function logout(){
  setToken(null);
  localStorage.removeItem(SESSION_KEY);
}
export async function updateProfile({name,email}){
  if(USE_API){
    const r = await api.profile({name,email});
    localStorage.setItem(SESSION_KEY, JSON.stringify(r.user));
    return r.user;
  }
  const s = currentUser(); if(!s) return;
  const users = getUsers();
  const u = users.find(x=>x.id===s.id);
  if(u){ u.name=name; u.email=email; saveUsers(users); }
  const ns = { id:s.id, name, email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(ns));
  return ns;
}
export async function verifySession(){
  if(!USE_API) return currentUser();
  try { const r = await api.me(); localStorage.setItem(SESSION_KEY, JSON.stringify(r.user)); return r.user; }
  catch(e){ logout(); return null; }
}
