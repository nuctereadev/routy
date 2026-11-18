const routes = {};
let current = null;

export function registerRoute(name, renderFn){ routes[name]=renderFn; }

export function navigate(name, params={}){
  current = { name, params };
  window.location.hash = name;
  render();
}

export function currentRoute(){ return current; }

export function initRouter(){
  window.addEventListener('hashchange', ()=>{
    const name = (window.location.hash||'#dashboard').replace('#','') || 'dashboard';
    if(routes[name]) { current={name,params:{}}; render(); }
  });
  const name = (window.location.hash||'#dashboard').replace('#','') || 'dashboard';
  current = { name: routes[name]?name:'dashboard', params:{} };
  render();
}

function render(){
  const r = current || {name:'dashboard',params:{}};
  const fn = routes[r.name] || routes['dashboard'];
  const mount = document.getElementById('view-root');
  if(mount){ mount.innerHTML=''; fn(mount, r.params); }
  // update nav active
  document.querySelectorAll('[data-route]').forEach(el=>{
    el.classList.toggle('is-active', el.dataset.route===r.name);
  });
}