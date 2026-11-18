// ROUTY frontend config.
// - In production (Vercel), the backend is same-origin (/api/*) -> API_BASE = ''.
// - Override with window.ROUTY_API_BASE if the API lives elsewhere.
// - Local dev (python http.server) has no /api -> falls back to demo (localStorage) mode.
const isLocal = (location.hostname === 'localhost' || location.hostname === '127.0.0.1');
export const API_BASE = (window.ROUTY_API_BASE || '').replace(/\/$/, '');
export const USE_API = !!window.ROUTY_API_BASE || !isLocal;
