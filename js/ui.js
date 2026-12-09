/* Expenser — UI primitives: sheets, toasts, components, charts */
'use strict';

/* ---------- toast ---------- */
function toast(msg, { icon = 'checkCircle', action = null, onAction = null, ms = 3200 } = {}) {
  const host = $('#toasts');
  host.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${ic(icon, 18)}<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  host.appendChild(el);
  let done = false;
  const close = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  if (action) el.querySelector('button').onclick = () => { onAction?.(); close(); };
  setTimeout(close, action ? ms + 1800 : ms);
}

/* ---------- bottom sheets ---------- */
const sheetStack = [];

function openSheet({ title = '', body = '', foot = '', full = false, onMount = null, onClose = null, cls = '' } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `
    <div class="sheet-scrim" data-close></div>
    <section class="sheet ${full ? 'full' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-grab"><i></i></div>
      <header class="sheet-head">
        <h2>${esc(title)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="Close">${ic('x', 18, 2.4)}</button>
      </header>
      <div class="sheet-body">${body}</div>
      ${foot ? `<footer class="sheet-foot">${foot}</footer>` : ''}
    </section>`;
  $('#sheets').appendChild(wrap);
  document.body.classList.add('locked');

  const sheet = { el: wrap, body: $('.sheet-body', wrap), close: () => closeSheet(sheet), onClose };
  sheetStack.push(sheet);
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) sheet.close(); });
  enableDrag(wrap, sheet);
  onMount?.(sheet);
  // focus the first field for keyboard users without popping the phone keyboard
  setTimeout(() => { if (!matchMedia('(pointer: coarse)').matches) $('[autofocus]', wrap)?.focus(); }, 60);
  return sheet;
}

function closeSheet(sheet) {
  const i = sheetStack.indexOf(sheet);
  if (i === -1) return;
  sheetStack.splice(i, 1);
  sheet.el.classList.add('closing');
  setTimeout(() => sheet.el.remove(), 210);
  if (!sheetStack.length) document.body.classList.remove('locked');
  sheet.onClose?.();
}
function closeAllSheets() { [...sheetStack].reverse().forEach(closeSheet); }

function enableDrag(wrap, sheet) {
  const panel = $('.sheet', wrap);
  const handles = [$('.sheet-grab', wrap), $('.sheet-head', wrap)];
  let y0 = null, dy = 0;
  const move = (e) => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    panel.style.transform = `translateY(${dy}px)`;
  };
  const up = () => {
    if (y0 === null) return;
    panel.style.transition = 'transform .2s ease';
    if (dy > 110) { panel.style.setProperty('--drag', dy + 'px'); sheet.close(); }
    else panel.style.transform = '';
    setTimeout(() => { panel.style.transition = ''; }, 220);
    y0 = null; dy = 0;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  };
  handles.forEach((h) => h.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    y0 = e.clientY; dy = 0;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }));
}

function confirmSheet({ title, text, okText = 'Confirm', danger = false, icon = 'alert', onOk }) {
  const s = openSheet({
    title: '',
    body: `<div class="confirm-body">
      <div class="bubble lg" style="--c:${danger ? 'var(--danger)' : 'var(--brand)'}">${ic(icon, 24)}</div>
      <h3>${esc(title)}</h3><p>${text}</p></div>`,
    foot: `<div class="btn-row"><button class="btn ghost" data-close type="button">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" type="button" data-ok>${esc(okText)}</button></div>`,
  });
  $('[data-ok]', s.el).onclick = () => { s.close(); onOk?.(); };
  return s;
}

/* ---------- components ---------- */
const bubble = (icon, color, cls = '', size = 20) => `<span class="bubble ${cls}" style="--c:${color}">${ic(icon, size)}</span>`;

function expenseBadges(e) {
  const out = [];
  if (e.dueDate && !e.paid) { const r = relDue(e.dueDate); out.push(`<span class="badge ${r.tone}">${ic('clock', 11, 2.6)}${esc(r.text)}</span>`); }
  else if (!e.paid) out.push(`<span class="badge brand">Planned</span>`);
  for (const kind of ['receivable', 'payable']) {
    if (!ledgerOn(e, kind)) continue;
    const L = LEDGER[kind];
    out.push(ledgerDone(e, kind)
      ? `<span class="badge">${ic('check', 11, 3)}${L.doneBadge}</span>`
      : `<span class="badge ${L.tone}">${ic(L.icon, 11, 2.6)}${esc(L.badge(ledgerWho(e, kind)))}</span>`);
  }
  return out.join('');
}

function expenseRow(e, { showDate = false } = {}) {
  const c = catById(e.categoryId);
  const sub = [showDate ? fmtDate(e.date, { year: false }) : '', c.name].filter(Boolean);
  const hasActual = e.actual != null;
  return `<button class="row" type="button" data-act="edit-expense" data-id="${e.id}">
    ${bubble(c.icon, c.color)}
    <div class="row-main">
      <div class="row-title">${esc(e.title || c.name)}</div>
      <div class="row-sub">${sub.map(esc).join('<i class="sep-dot"></i>')}${expenseBadges(e) ? ' ' + expenseBadges(e) : ''}</div>
    </div>
    <div class="row-end">
      <div class="row-amt num ${hasActual ? '' : 'plan'}">${hasActual ? money(e.actual) : e.expected != null ? money(e.expected) : '—'}</div>
      ${hasActual && e.expected != null ? `<div class="row-exp num">exp. ${money(e.expected)}</div>` : !hasActual && e.expected != null ? `<div class="row-exp">expected</div>` : ''}
    </div>
  </button>`;
}

function monthSwitch(ym, act) {
  return `<div class="month-switch">
    <button class="icon-btn" type="button" data-act="${act}" data-dir="-1" aria-label="Previous month">${ic('left', 20, 2.4)}</button>
    <button class="label" type="button" data-act="${act}" data-dir="pick">${ic('calendar', 16)}<span>${monthLabel(ym)}</span></button>
    <button class="icon-btn" type="button" data-act="${act}" data-dir="1" aria-label="Next month">${ic('right', 20, 2.4)}</button>
  </div>`;
}

function progressBar(value, max, color = 'var(--brand)') {
  const p = max > 0 ? clamp(value / max, 0, 1) : 0;
  const over = max > 0 && value > max;
  return `<div class="bar thin"><i style="width:${(p * 100).toFixed(1)}%;--c:${over ? 'var(--danger)' : color}"></i></div>`;
}

function emptyArt() {
  return `<svg class="art" viewBox="0 0 120 120" aria-hidden="true">
    <defs><linearGradient id="ea" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6A5CFF"/><stop offset="1" stop-color="#2A1C9E"/></linearGradient>
    <linearGradient id="eb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6BFFD8"/><stop offset="1" stop-color="#12C08E"/></linearGradient></defs>
    <circle cx="60" cy="60" r="56" fill="var(--brand-soft)"/>
    <rect x="30" y="26" width="60" height="72" rx="10" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="2"/>
    <path d="M42 44h36M42 56h24M42 68h30" stroke="var(--border-strong)" stroke-width="5" stroke-linecap="round"/>
    <rect x="58" y="70" width="40" height="34" rx="11" fill="url(#ea)"/>
    <path d="M90 79H72a5 5 0 0 0-5 5v6a5 5 0 0 0 5 5h18M67 87h10" stroke="#fff" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <circle cx="86" cy="87" r="4.5" fill="url(#eb)"/>
  </svg>`;
}

/* ---------- charts ---------- */
function donut(rows, total, { size = 208, stroke = 24, center = '' } = {}) {
  const r = (size - stroke) / 2 - 2, C = 2 * Math.PI * r;
  const gap = rows.length > 1 ? 3 : 0;
  let off = 0;
  const segs = rows.map((row) => {
    const len = total > 0 ? (row.amount / total) * C : 0;
    const vis = Math.max(0, len - gap);
    const s = `<circle class="seg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${row.color}" stroke-width="${stroke}" stroke-dasharray="${vis} ${C - vis}" stroke-dashoffset="${-off}" stroke-linecap="butt"/>`;
    off += len;
    return s;
  }).join('');
  return `<div class="donut-wrap" style="width:${size}px;height:${size}px">
    <svg viewBox="0 0 ${size} ${size}" style="width:${size}px;height:${size}px" role="img" aria-label="Spending by category">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="${stroke}"/>
      ${segs}
    </svg>
    <div class="donut-center">${center}</div>
  </div>`;
}

function ring(p, { size = 58, stroke = 7, color = 'var(--brand)', track = 'var(--surface-3)' } = {}) {
  const r = (size - stroke) / 2, C = 2 * Math.PI * r, v = clamp(p, 0, 1) * C;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${track}" stroke-width="${stroke}"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${v} ${C}" stroke-linecap="round"/>
  </svg>`;
}

function vbars(items, { color = 'var(--brand)', labels = true } = {}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return `<div class="vbars" role="img" aria-label="${esc(items.map((i) => `${i.label}: ${money(i.value)}`).join(', '))}">${items.map((i) => `
    <div class="vbar ${i.hi ? 'hi' : ''}" style="--c:${i.color || color}">
      <div class="col" style="height:${Math.max(2, (i.value / max) * 100)}%">${labels && i.value > 0 ? `<b class="num">${compact(i.value)}</b>` : ''}</div>
      <span class="lbl">${esc(i.label)}</span>
    </div>`).join('')}</div>`;
}

function stackBar(rows, total) {
  if (!total) return `<div class="stack"></div>`;
  return `<div class="stack">${rows.map((r) => `<i style="--c:${r.color};width:${(r.amount / total) * 100}%"></i>`).join('')}</div>`;
}

function emptyBlock({ title, text, actions = '' }) {
  return `<div class="empty">${emptyArt()}<h3>${esc(title)}</h3><p>${text}</p>${actions ? `<div class="btn-col">${actions}</div>` : ''}</div>`;
}
