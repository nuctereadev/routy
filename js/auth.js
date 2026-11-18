// DEMO-ONLY local authentication. Passwords are stored in plaintext in localStorage
// for demonstration purposes. This is NOT production-secure. Replace with a real
// auth provider/backend for production.
import { uid, now } from './util.js?v=25';

const USERS_KEY = 'routy_users';
const SESSION_KEY = 'routy_session';

function getUsers(){ try { return JSON.parse(localStorage.getItem(USERS_KEY)||'[]'); } catch(e){ return []; } }
function saveUsers(u){ localStorage.setItem(USERS_KEY, JSON.stringify(u)); }

export function currentUser(){ 
  const s = localStorage.getItem(SESSION_KEY);
  if(!s) return null;
  try { return JSON.parse(s); } catch(e){ return null; }
}
export function isAuthenticated(){ return !!currentUser(); }

export function register({name,email,password}){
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

export function login({email,password}){
  const users = getUsers();
  const user = users.find(u=>u.email.toLowerCase()===email.toLowerCase() && u.password===password);
  if(!user) throw new Error('invalid');
  const session = { id: user.id, name: user.name, email: user.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export function logout(){ localStorage.removeItem(SESSION_KEY); }

export function updateProfile({name,email}){
  const s = currentUser(); if(!s) return;
  const users = getUsers();
  const u = users.find(x=>x.id===s.id);
  if(u){ u.name=name; u.email=email; saveUsers(users); }
  const ns = { id:s.id, name, email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(ns));
  return ns;
}