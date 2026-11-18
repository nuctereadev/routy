// ROUTY frontend config.
// Set API_BASE to your deployed Neon Function URL (e.g. https://routy-api.neon.tech)
// Leave empty to fall back to local demo mode (localStorage only).
export const API_BASE = (window.ROUTY_API_BASE || '').replace(/\/$/, '');
export const USE_API = !!API_BASE;
