import { t } from '../i18n.js?v=36';
import { login, register } from '../auth.js?v=36';
import { toast } from '../ui.js?v=36';
import { USE_API } from '../config.js?v=36';

export function render(mount, {onAuth}){
  let mode = 'login';
  function draw(){
    mount.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">
          <h1 class="auth-title">ROUTY</h1>
          <p class="auth-sub">${USE_API ? t('auth.prodNote') : t('auth.demoNote')}</p>
          <div class="auth-tabs">
            <button class="auth-tab ${mode==='login'?'is-active':''}" data-mode="login">${t('auth.login')}</button>
            <button class="auth-tab ${mode==='register'?'is-active':''}" data-mode="register">${t('auth.register')}</button>
          </div>
          <form id="auth-form" class="auth-form" novalidate>
            ${mode==='register' ? `
              <div class="field"><label>${t('auth.fullName')}</label><input name="name" type="text" required></div>
            ` : ''}
            <div class="field"><label>${t('auth.email')}</label><input name="email" type="email" required></div>
            <div class="field"><label>${t('auth.password')}</label>
              <div class="pass-wrap">
                <input name="password" type="password" required minlength="6">
                <button type="button" class="pass-toggle" data-toggle="password">${t('auth.showPass')}</button>
              </div>
            </div>
            ${mode==='register' ? `
              <div class="field"><label>${t('auth.confirm')}</label>
                <div class="pass-wrap">
                  <input name="confirm" type="password" required minlength="6">
                  <button type="button" class="pass-toggle" data-toggle="confirm">${t('auth.showPass')}</button>
                </div>
              </div>
            ` : ''}
            ${mode==='login' ? `
              <div class="auth-row">
                <label class="check-row"><input type="checkbox" name="remember"> ${t('auth.remember')}</label>
                <a class="link" href="#" data-forgot>${t('auth.forgot')}</a>
              </div>
            ` : ''}
            <div class="auth-error" id="auth-error"></div>
            <button type="submit" class="btn btn--primary btn--block" id="auth-submit">${mode==='login'?t('auth.loginBtn'):t('auth.registerBtn')}</button>
          </form>
          <p class="auth-switch">${mode==='login'?t('auth.noAccount'):t('auth.hasAccount')} <a href="#" data-switch>${mode==='login'?t('auth.create'):t('auth.login')}</a></p>
        </div>
      </div>`;
    bind();
  }

  function bind(){
    mount.querySelectorAll('.auth-tab').forEach(b=> b.onclick = ()=>{ mode=b.dataset.mode; draw(); });
    const sw = mount.querySelector('[data-switch]'); if(sw) sw.onclick = e=>{ e.preventDefault(); mode = mode==='login'?'register':'login'; draw(); };
    const forgot = mount.querySelector('[data-forgot]'); if(forgot) forgot.onclick = e=>{ e.preventDefault(); toast(t('auth.forgot')+' (demo)', 'info'); };
    mount.querySelectorAll('.pass-toggle').forEach(btn=>{
      btn.onclick = ()=>{
        const name = btn.dataset.toggle;
        const input = mount.querySelector(`[name="${name}"]`);
        if(input.type==='password'){ input.type='text'; btn.textContent=t('auth.hidePass'); }
        else { input.type='password'; btn.textContent=t('auth.showPass'); }
      };
    });
    const form = mount.querySelector('#auth-form');
    form.onsubmit = async e=>{
      e.preventDefault();
      const fd = new FormData(form);
      const errEl = mount.querySelector('#auth-error');
      errEl.textContent='';
      const submitBtn = mount.querySelector('#auth-submit');
      if(submitBtn) submitBtn.disabled = true;
      if(mode==='login'){
        const email = fd.get('email'); const password = fd.get('password');
        if(!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)){ errEl.textContent=t('auth.errEmail'); if(submitBtn) submitBtn.disabled=false; return; }
        if(!password || password.length<6){ errEl.textContent=t('auth.errPass'); if(submitBtn) submitBtn.disabled=false; return; }
        try {
          await login({email, password});
          toast(t('auth.successLogin'));
          onAuth && onAuth();
        } catch(e){ errEl.textContent = (e && e.message) ? e.message : t('auth.errCreds'); }
      } else {
        const name = fd.get('name'); const email = fd.get('email'); const password = fd.get('password'); const confirm = fd.get('confirm');
        if(!name){ errEl.textContent=t('auth.errName'); if(submitBtn) submitBtn.disabled=false; return; }
        if(!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)){ errEl.textContent=t('auth.errEmail'); if(submitBtn) submitBtn.disabled=false; return; }
        if(!password || password.length<6){ errEl.textContent=t('auth.errPass'); if(submitBtn) submitBtn.disabled=false; return; }
        if(password!==confirm){ errEl.textContent=t('auth.errMatch'); if(submitBtn) submitBtn.disabled=false; return; }
        try {
          await register({name,email,password});
          toast(t('auth.successReg'));
          onAuth && onAuth();
        } catch(e){ errEl.textContent = (e && e.message) ? e.message : t('auth.errCreds'); }
      }
      if(submitBtn) submitBtn.disabled = false;
    };
  }
  draw();
}