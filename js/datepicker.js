// Reusable Jalali (Shamsi) date picker for text inputs.
// Usage: attachDatePicker(inputElement)
import { toJalaali, toGregorian, shamsiToGregorian, gregorianToShamsi } from './util.js?v=36';

const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']; // Sat..Fri

function jalaliMonthDays(jy, jm) {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  // month 12: leap check via round-trip
  const g = toGregorian(jy, 12, 30);
  const back = toJalaali(g.gy, g.gm, g.gd);
  if (back.jy === jy && back.jm === 12 && back.jd === 30) return 30;
  return 29;
}

function parseValue(str) {
  const m = String(str || '').trim().match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (!m) return null;
  return { jy: +m[1], jm: +m[2], jd: +m[3] };
}

function todayJalali() {
  const d = new Date();
  return toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function attachDatePicker(input) {
  if (!input || input._dpAttached) return;
  input._dpAttached = true;
  input.setAttribute('autocomplete', 'off');
  input.classList.add('dp-input');

  // wrap
  const wrap = document.createElement('div');
  wrap.className = 'dp-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dp-btn';
  btn.setAttribute('aria-label', 'انتخاب تاریخ');
  btn.innerHTML = '<svg class="icon" width="16" height="16"><use href="#i-calendar"/></svg>';
  wrap.appendChild(btn);

  // popover
  const pop = document.createElement('div');
  pop.className = 'dp-popover';
  pop.style.display = 'none';
  document.body.appendChild(pop);

  let view = null; // {jy, jm}
  let selected = parseValue(input.value);

  function init() {
    const v = parseValue(input.value);
    if (v) view = { jy: v.jy, jm: v.jm };
    else { const t = todayJalali(); view = { jy: t.jy, jm: t.jm }; }
    selected = v;
  }

  function render() {
    if (!view) init();
    const { jy, jm } = view;
    const days = jalaliMonthDays(jy, jm);
    // first day weekday
    const g = toGregorian(jy, jm, 1);
    const firstJsDay = new Date(g.gy, g.gm - 1, g.gd).getDay(); // 0=Sun
    const firstIdx = (firstJsDay + 1) % 7; // Sat=0
    const t = todayJalali();
    const isTodayMonth = (t.jy === jy && t.jm === jm);

    let html = '';
    html += '<div class="dp-head">';
    html += '<button type="button" class="dp-nav" data-nav="prev">‹</button>';
    html += '<span class="dp-title">' + jy + ' / ' + String(jm).padStart(2, '0') + '</span>';
    html += '<button type="button" class="dp-nav" data-nav="next">›</button>';
    html += '</div>';
    html += '<div class="dp-weekdays">';
    for (const w of WEEKDAYS) html += '<span>' + w + '</span>';
    html += '</div>';
    html += '<div class="dp-days">';
    // leading blanks
    for (let i = 0; i < firstIdx; i++) html += '<span class="dp-blank"></span>';
    for (let d = 1; d <= days; d++) {
      const isSel = selected && selected.jy === jy && selected.jm === jm && selected.jd === d;
      const isTod = isTodayMonth && t.jd === d;
      let cls = 'dp-day';
      if (isSel) cls += ' is-selected';
      if (isTod) cls += ' is-today';
      html += '<button type="button" class="' + cls + '" data-day="' + d + '">' + d + '</button>';
    }
    html += '</div>';
    html += '<div class="dp-foot"><button type="button" class="dp-today" data-today>امروز</button><button type="button" class="dp-clear" data-clear>پاک</button></div>';
    pop.innerHTML = html;

    pop.querySelectorAll('[data-nav]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); if (b.dataset.nav === 'prev') { if (view.jm === 1) { view.jm = 12; view.jy--; } else view.jm--; } else { if (view.jm === 12) { view.jm = 1; view.jy++; } else view.jm++; } render(); };
    });
    pop.querySelectorAll('[data-day]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); const d = +b.dataset.day; const val = view.jy + '/' + String(view.jm).padStart(2, '0') + '/' + String(d).padStart(2, '0'); input.value = val; selected = { jy: view.jy, jm: view.jm, jd: d }; close(); input.dispatchEvent(new Event('change', { bubbles: true })); };
    });
    const todayBtn = pop.querySelector('[data-today]');
    if (todayBtn) todayBtn.onclick = (e) => { e.stopPropagation(); const t = todayJalali(); input.value = t.jy + '/' + String(t.jm).padStart(2, '0') + '/' + String(t.jd).padStart(2, '0'); selected = { jy: t.jy, jm: t.jm, jd: t.jd }; view = { jy: t.jy, jm: t.jm }; close(); input.dispatchEvent(new Event('change', { bubbles: true })); };
    const clearBtn = pop.querySelector('[data-clear]');
    if (clearBtn) clearBtn.onclick = (e) => { e.stopPropagation(); input.value = ''; selected = null; close(); input.dispatchEvent(new Event('change', { bubbles: true })); };
  }

  function position() {
    const rect = input.getBoundingClientRect();
    const scrollY = window.scrollY || window.pageYOffset;
    const scrollX = window.scrollX || window.pageXOffset;
    pop.style.top = (rect.bottom + scrollY + 4) + 'px';
    pop.style.left = (rect.left + scrollX) + 'px';
    // keep in viewport
    const popW = pop.offsetWidth || 260;
    if (rect.left + popW > window.innerWidth) {
      pop.style.left = (window.innerWidth - popW - 8 + scrollX) + 'px';
    }
  }

  function open() {
    if (pop.style.display === 'block') { close(); return; }
    init();
    pop.style.display = 'block';
    position();
    render();
  }
  function close() {
    pop.style.display = 'none';
  }

  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); open(); });
  input.addEventListener('click', (e) => { /* open on click but allow typing */ });
  input.addEventListener('focus', () => { /* do not auto-open to allow typing */ });

  // open picker when clicking input
  input.addEventListener('mousedown', (e) => {
    // only open if clicking the (right side) icon area? simpler: open on focus after small delay
  });
  // We'll open on input focus if value empty? Instead, add a dedicated open on double-click? Keep button-only to avoid typing conflict.
  // But user expects clicking field. Let's open on focus.
  input.addEventListener('focus', () => {
    // delay so typing isn't blocked; open after 150ms if still focused
    setTimeout(() => { if (document.activeElement === input) open(); }, 150);
  });

  // outside click
  document.addEventListener('click', (e) => {
    if (pop.style.display === 'block' && !pop.contains(e.target) && e.target !== btn && e.target !== input) {
      close();
    }
  });
  // escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop.style.display === 'block') close();
  });
  // reposition on scroll/resize
  window.addEventListener('scroll', () => { if (pop.style.display === 'block') position(); }, true);
  window.addEventListener('resize', () => { if (pop.style.display === 'block') position(); });
}
