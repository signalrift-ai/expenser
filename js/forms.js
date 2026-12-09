/* Expenser — forms and editors (bottom sheets) */
'use strict';

const amountVal = (v) => (v == null || v === '' ? '' : String(v));
const fieldErr = (el, msg) => {
  let n = el.parentElement.querySelector('.err');
  if (!msg) { n?.remove(); return; }
  if (!n) { n = document.createElement('div'); n.className = 'err'; n.style.cssText = 'color:var(--danger-text);font-size:12.5px;font-weight:650;margin:6px 2px 0'; el.after(n); }
  n.textContent = msg;
};

function catChipsHTML(selected) {
  return S.categories.map((c) => `<button type="button" class="chip ${c.id === selected ? 'on' : ''}" style="--c:${c.color}" data-cat="${c.id}" aria-pressed="${c.id === selected}">${ic(c.icon, 16)}${esc(c.name)}</button>`).join('')
    + `<button type="button" class="chip add" data-cat="__new">${ic('plus', 16, 2.4)}New</button>`;
}
function methodChipsHTML(selected) {
  return S.methods.map((m) => `<button type="button" class="chip ${m.id === selected ? 'on' : ''}" style="--c:${m.color}" data-method="${m.id}" aria-pressed="${m.id === selected}">${ic(m.icon, 16)}${esc(m.name)}</button>`).join('')
    + `<button type="button" class="chip add" data-method="__new">${ic('plus', 16, 2.4)}New</button>`;
}

/* ======================= EXPENSE FORM ======================= */
function openExpenseForm({ id = null, preset = {} } = {}) {
  const editing = id ? S.expenses.find((x) => x.id === id) : null;
  const onExpenses = (location.hash || '').startsWith('#/expenses');
  const defDate = onExpenses && ui.month !== thisMonth() ? monthStart(ui.month) : todayISO();
  const e = editing ? { ...structuredClone(editing), claim: { on: false, from: '', claimed: false, claimedAt: null, ...editing.claim }, payable: { on: false, to: '', settled: false, settledAt: null, ...editing.payable } } : {
    title: '', categoryId: '', methodId: '', expected: null, actual: null, date: defDate, dueDate: null, paid: false, note: '',
    ...preset,
    claim: { on: false, from: '', claimed: false, claimedAt: null, ...(preset.claim || {}) },
    payable: { on: false, to: '', settled: false, settledAt: null, ...(preset.payable || {}) },
  };
  const KINDS = ['receivable', 'payable'];
  const f = { cat: e.categoryId, method: e.methodId, done: Object.fromEntries(KINDS.map((k) => [k, ledgerDone(e, k)])) };
  // Optional parts stay folded away until they are needed (or already have a value).
  const extra = { expected: e.expected != null, due: !!e.dueDate, receivable: ledgerOn(e, 'receivable'), payable: ledgerOn(e, 'payable'), note: !!e.note };
  const c = cur();
  const EXTRAS = [
    { id: 'expected', icon: 'target', name: 'Expected amount', color: 'var(--brand)' },
    { id: 'due', icon: 'clock', name: 'Due date', color: 'var(--warn)' },
    { id: 'receivable', icon: LEDGER.receivable.icon, name: 'Receivable', color: LEDGER.receivable.color },
    { id: 'payable', icon: LEDGER.payable.icon, name: 'Payable', color: LEDGER.payable.color },
    { id: 'note', icon: 'edit', name: 'Note', color: 'var(--text-2)' },
  ];

  const body = `
    <div class="amounts ${extra.expected ? '' : 'one'}" data-amounts>
      <label class="amount-box" data-exp-box ${extra.expected ? '' : 'hidden'}><span class="k">${ic('target', 14, 2.4)}Expected</span><span class="row-in"><span class="cur">${esc(c)}</span><input name="expected" inputmode="decimal" placeholder="0" value="${amountVal(e.expected)}" aria-label="Expected amount"></span></label>
      <label class="amount-box actual"><span class="k">${ic('wallet', 14, 2.4)}<span data-actual-k>${extra.expected ? 'Actual' : 'Amount'}</span></span><span class="row-in"><span class="cur">${esc(c)}</span><input name="actual" inputmode="decimal" placeholder="0" value="${amountVal(e.actual)}" aria-label="Amount spent" ${editing ? '' : 'autofocus'}></span></label>
    </div>

    <div class="field">
      <label class="lbl" for="fTitle">What was it for?</label>
      <input class="input" id="fTitle" name="title" placeholder="e.g. Petrol, Monthly Grocery" autocomplete="off" value="${esc(e.title)}" maxlength="80">
      <div class="suggest chips scroll" data-suggest></div>
      <label class="flex small" data-save-title style="display:none;margin:10px 2px 0;font-weight:650;color:var(--text-2);gap:8px;min-height:32px;cursor:pointer">
        <input type="checkbox" name="saveTitle" style="width:18px;height:18px;accent-color:var(--brand)"> <span>Save for quick add</span>
      </label>
    </div>

    <div class="field">
      <div class="lbl">Category</div>
      <div class="chips scroll" data-cats>${catChipsHTML(f.cat)}</div>
    </div>

    <div class="field">
      <div class="lbl">Paid with <span class="opt">optional</span></div>
      <div class="chips scroll" data-methods>${methodChipsHTML(f.method)}</div>
    </div>

    <label class="field"><span class="lbl">Date</span><input class="input" type="date" name="date" value="${e.date}" required></label>

    <div class="field">
      <div class="lbl">Add more <span class="opt">optional</span></div>
      <div class="chips" data-extras>${EXTRAS.map((x) => `<button type="button" class="chip extra ${extra[x.id] ? 'on' : ''}" style="--c:${x.color}" data-extra="${x.id}" aria-pressed="${extra[x.id]}">${ic(x.icon, 16)}${x.name}</button>`).join('')}</div>
    </div>

    <div class="extra-panel" data-panel="due" ${extra.due ? '' : 'hidden'}>
      <label class="lbl" for="fDue">Due date</label>
      <input class="input" id="fDue" type="date" name="dueDate" value="${e.dueDate || ''}">
      <label class="toggle-row mt-12">
        <div class="main"><div class="t">Already paid</div><div class="s">Leave off until you pay it</div></div>
        <span class="switch"><input type="checkbox" name="paid" ${e.paid ? 'checked' : ''} aria-label="Already paid"><span></span></span>
      </label>
    </div>

    ${KINDS.map((k) => { const L = LEDGER[k]; const who = ledgerWho(e, k); const at = ledgerOf(e, k)[L.doneAt]; return `
    <div class="extra-panel" data-panel="${k}" ${extra[k] ? '' : 'hidden'}>
      <label class="lbl" for="fWho-${k}">${L.whoLabel}</label>
      <input class="input" id="fWho-${k}" name="who-${k}" placeholder="${esc(L.whoPh)}" value="${esc(who)}" autocomplete="off" maxlength="60">
      <div class="suggest" data-people="${k}">${knownPeople().map((n) => `<button type="button" class="chip ${n === who ? 'on' : ''}" data-person="${esc(n)}">${ic('user', 15)}${esc(n)}</button>`).join('')}</div>
      <button type="button" class="toggle-row mt-12" data-done="${k}" style="width:100%;text-align:left">
        <span class="check ${f.done[k] ? 'on' : ''}">${ic('check', 16, 3)}</span>
        <div class="main"><div class="t">${L.doneT}</div><div class="s" data-done-hint>${f.done[k] ? (at ? `${L.doneT} on ${fmtDate(at)}` : L.doneOn) : L.doneHint}</div></div>
      </button>
    </div>`; }).join('')}

    <div class="extra-panel" data-panel="note" ${extra.note ? '' : 'hidden'}>
      <label class="lbl" for="fNote">Note</label>
      <textarea class="input" id="fNote" name="note" rows="2" placeholder="Anything to remember" maxlength="500">${esc(e.note)}</textarea>
    </div>
    <div data-form-err style="color:var(--danger-text);font-weight:650;font-size:13.5px;text-align:center;min-height:0"></div>`;

  const foot = editing
    ? `<div class="btn-row"><button type="button" class="btn danger" data-del aria-label="Delete">${ic('trash', 18)}</button><button type="button" class="btn ghost" data-dup aria-label="Duplicate">${ic('copy', 18)}</button><button type="button" class="btn primary" data-save>Save changes</button></div>`
    : `<button type="button" class="btn primary block" data-save>${ic('check', 18, 2.6)}Save expense</button>`;

  openSheet({
    title: editing ? 'Edit expense' : 'New expense', body, foot, full: true,
    onMount(sheet) {
      const root = sheet.el;
      const q = (s) => $(s, root);
      const inp = { title: q('[name=title]'), expected: q('[name=expected]'), actual: q('[name=actual]'), date: q('[name=date]'), due: q('[name=dueDate]'), paid: q('[name=paid]'), note: q('[name=note]'), saveTitle: q('[name=saveTitle]'),
        who: { receivable: q('[name="who-receivable"]'), payable: q('[name="who-payable"]') } };

      // Keep the chosen chip in view inside its sideways-scrolling row.
      const reveal = (row) => { const on = $('.chip.on', row); if (on) row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2; };
      reveal(q('[data-cats]')); reveal(q('[data-methods]'));

      const selectCat = (id) => { f.cat = id; $$('[data-cat]', root).forEach((b) => { const on = b.dataset.cat === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); fieldErr(q('[data-cats]'), ''); reveal(q('[data-cats]')); };
      const selectMethod = (id) => { f.method = f.method === id ? '' : id; $$('[data-method]', root).forEach((b) => { const on = b.dataset.method === f.method; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); reveal(q('[data-methods]')); };

      const setExtra = (id, on, focus = true) => {
        extra[id] = on;
        const chip = q(`[data-extra="${id}"]`); chip.classList.toggle('on', on); chip.setAttribute('aria-pressed', on);
        if (id === 'expected') {
          q('[data-exp-box]').hidden = !on; q('[data-amounts]').classList.toggle('one', !on);
          q('[data-actual-k]').textContent = on ? 'Actual' : 'Amount';
          if (on && focus) setTimeout(() => inp.expected.focus(), 30);
        } else {
          q(`[data-panel="${id}"]`).hidden = !on;
          const first = { due: inp.due, receivable: inp.who.receivable, payable: inp.who.payable, note: inp.note }[id];
          if (on && first && !first.value) setTimeout(() => first.focus(), 30);
        }
        q('[data-form-err]').textContent = '';
      };

      const refreshSuggest = () => {
        const v = inp.title.value.trim().toLowerCase();
        const all = knownTitles();
        const hits = (v ? all.filter((t) => t.name.toLowerCase().includes(v) && t.name.toLowerCase() !== v) : all.filter((t) => t.saved)).slice(0, 8);
        q('[data-suggest]').innerHTML = hits.map((t) => { const cc = catById(t.saved ? t.t.categoryId : t.e.categoryId); return `<button type="button" class="chip" style="--c:${cc.color}" data-title="${esc(t.name)}">${ic(cc.icon, 15)}${esc(t.name)}</button>`; }).join('');
        const exists = all.some((t) => t.saved && t.name.toLowerCase() === v);
        q('[data-save-title]').style.display = v && !exists ? 'flex' : 'none';
      };
      const applyTitle = (name) => {
        inp.title.value = name;
        const saved = S.titles.find((t) => t.name.toLowerCase() === name.toLowerCase());
        const past = sortByDateDesc(S.expenses).find((x) => (x.title || '').toLowerCase() === name.toLowerCase());
        const src = saved ? { categoryId: saved.categoryId, methodId: saved.methodId, expected: saved.expected } : past ? { categoryId: past.categoryId, methodId: past.methodId, expected: past.expected } : null;
        if (src) {
          if (src.categoryId) selectCat(catById(src.categoryId).id);
          if (src.methodId && methodById(src.methodId)) { f.method = ''; selectMethod(src.methodId); }
          // Carry the usual expected amount over, as before, opening that part of the form.
          if (src.expected != null && !inp.expected.value) { inp.expected.value = src.expected; setExtra('expected', true, false); }
        }
        refreshSuggest();
      };
      refreshSuggest();

      inp.title.addEventListener('input', refreshSuggest);
      inp.actual.addEventListener('input', () => { q('[data-form-err]').textContent = ''; });
      inp.expected.addEventListener('input', () => { q('[data-form-err]').textContent = ''; });
      for (const k of KINDS) inp.who[k].addEventListener('input', () => { $$(`[data-people="${k}"] [data-person]`, root).forEach((b) => b.classList.toggle('on', b.dataset.person.toLowerCase() === inp.who[k].value.trim().toLowerCase())); });

      root.addEventListener('click', (ev) => {
        const t = ev.target.closest('button');
        if (!t || !root.contains(t)) return;
        if (t.dataset.title) applyTitle(t.dataset.title);
        else if (t.dataset.extra) setExtra(t.dataset.extra, !extra[t.dataset.extra]);
        else if (t.dataset.cat) {
          if (t.dataset.cat === '__new') openCategoryEditor(null, (nc) => { q('[data-cats]').innerHTML = catChipsHTML(nc.id); f.cat = nc.id; reveal(q('[data-cats]')); });
          else selectCat(t.dataset.cat);
        } else if (t.dataset.method) {
          if (t.dataset.method === '__new') openMethodEditor(null, (nm) => { q('[data-methods]').innerHTML = methodChipsHTML(nm.id); f.method = nm.id; reveal(q('[data-methods]')); });
          else selectMethod(t.dataset.method);
        } else if (t.dataset.person) {
          const k = t.closest('[data-people]').dataset.people;
          inp.who[k].value = t.dataset.person; fieldErr(inp.who[k], '');
          $$('[data-person]', t.parentElement).forEach((b) => b.classList.toggle('on', b === t));
        } else if (t.dataset.done) {
          const k = t.dataset.done, L = LEDGER[k];
          f.done[k] = !f.done[k];
          $('.check', t).classList.toggle('on', f.done[k]);
          $('[data-done-hint]', t).textContent = f.done[k] ? L.doneOn : L.doneHint;
        } else if (t.hasAttribute('data-save')) save();
        else if (t.hasAttribute('data-del')) {
          confirmSheet({ title: 'Delete this expense?', text: `“${esc(editing.title || catById(editing.categoryId).name)}” will be removed.`, okText: 'Delete', danger: true, icon: 'trash',
            onOk() {
              const idx = S.expenses.findIndex((x) => x.id === editing.id);
              if (idx === -1) { sheet.close(); return; }
              const [removed] = S.expenses.splice(idx, 1);
              commit(); sheet.close(); render();
              toast('Expense deleted', { icon: 'trash', action: 'Undo', onAction() { S.expenses.splice(idx, 0, removed); commit(); render(); } });
            } });
        } else if (t.hasAttribute('data-dup')) {
          sheet.close();
          const { id: _i, createdAt: _c, ...rest } = editing;
          setTimeout(() => openExpenseForm({ preset: { ...structuredClone(rest), date: todayISO(), dueDate: null, claim: { ...rest.claim, claimed: false, claimedAt: null }, payable: { ...rest.payable, settled: false, settledAt: null } } }), 230);
        }
      });

      function save() {
        // Folded-away parts don't count, so closing one is how you remove it.
        const expected = extra.expected ? num(inp.expected.value) : null;
        const actual0 = num(inp.actual.value);
        const dueDate = extra.due ? inp.due.value || null : null;
        const err = q('[data-form-err]');
        if (expected == null && actual0 == null) { err.textContent = 'Enter an amount.'; inp.actual.focus(); return; }
        if ((expected != null && expected < 0) || (actual0 != null && actual0 < 0)) { err.textContent = 'Amounts cannot be negative.'; return; }
        if (!f.cat) { fieldErr(q('[data-cats]'), 'Pick a category.'); q('[data-cats]').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
        if (!inp.date.value) { err.textContent = 'Pick a date.'; return; }
        // A bill with a due date is paid only when ticked; anything else is paid once it has an amount spent.
        const paid = dueDate ? inp.paid.checked : actual0 != null;
        const actual = paid && actual0 == null ? expected : actual0;
        const who = {};
        for (const k of KINDS) {
          who[k] = inp.who[k].value.trim();
          if (extra[k] && !who[k]) { fieldErr(inp.who[k], LEDGER[k].whoLabel); inp.who[k].focus(); return; }
        }
        const title = inp.title.value.trim();
        // Keep the original date something was received or paid back, unless it is newly ticked.
        const ledger = (k) => {
          const L = LEDGER[k], on = extra[k], done = on && f.done[k];
          const prev = editing ? ledgerOf(editing, k) : null;
          return { on, [L.who]: on ? who[k] : '', [L.done]: done, [L.doneAt]: done ? (prev?.[L.done] && prev[L.doneAt] ? prev[L.doneAt] : todayISO()) : null };
        };
        const rec = {
          title, categoryId: f.cat, methodId: f.method || '', expected, actual, date: inp.date.value,
          dueDate, paid, note: extra.note ? inp.note.value.trim() : '',
          claim: ledger('receivable'), payable: ledger('payable'),
        };
        if (editing) {
          const target = S.expenses.find((x) => x.id === editing.id);
          if (!target) { sheet.close(); toast('This expense was removed', { icon: 'info' }); return; }
          Object.assign(target, rec);
        } else S.expenses.push({ id: uid(), createdAt: Date.now(), ...rec });
        if (title && inp.saveTitle.checked && !S.titles.some((t) => t.name.toLowerCase() === title.toLowerCase())) {
          S.titles.push({ id: uid(), name: title, categoryId: f.cat, methodId: f.method || '', expected });
        }
        for (const k of KINDS) if (extra[k] && !S.people.some((p) => p.name.toLowerCase() === who[k].toLowerCase())) S.people.push({ id: uid(), name: who[k] });
        commit();
        sheet.close();
        if (!editing && onExpenses && !rec.date.startsWith(ui.month)) ui.month = rec.date.slice(0, 7);
        render();
        toast(editing ? 'Changes saved' : `Saved ${actual != null ? money(actual) : money(expected) + ' expected'}`);
      }
    },
  });
}

/* ======================= GENERIC PICKERS ======================= */
function openPicker({ title, items, selected = null, onPick, foot = '' }) {
  const s = openSheet({
    title,
    body: `<div class="list pick-list">${items.map((it) => `
      <button type="button" class="row ${it.id === selected ? 'on' : ''}" data-pick="${esc(it.id)}">
        ${it.icon ? bubble(it.icon, it.color || 'var(--brand)', 'sm', 18) : ''}
        <div class="row-main"><div class="row-title">${esc(it.label)}</div>${it.sub ? `<div class="row-sub">${it.sub}</div>` : ''}</div>
        ${it.id === selected ? `<span style="color:var(--brand-text)">${ic('check', 20, 2.6)}</span>` : ''}
      </button>`).join('')}</div>`,
    foot,
  });
  s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) { s.close(); onPick(b.dataset.pick); } });
  return s;
}

function openMonthPicker(ym, onPick) {
  let year = Number(ym.slice(0, 4));
  const months = new Set(S.expenses.map((e) => e.date.slice(0, 7)));
  const grid = () => `<div class="year-switch"><button type="button" class="icon-btn soft" data-y="-1" aria-label="Previous year">${ic('left', 20, 2.4)}</button><b>${year}</b><button type="button" class="icon-btn soft" data-y="1" aria-label="Next year">${ic('right', 20, 2.4)}</button></div>
    <div class="month-grid">${MON.map((m, i) => { const k = `${year}-${pad(i + 1)}`; return `<button type="button" class="${k === ym ? 'on' : ''} ${months.has(k) ? 'has' : ''}" data-m="${k}">${m}</button>`; }).join('')}</div>
    <button type="button" class="btn ghost block mt-16" data-m="${thisMonth()}">Go to this month</button>`;
  const s = openSheet({ title: 'Choose month', body: `<div data-grid>${grid()}</div>` });
  s.el.addEventListener('click', (e) => {
    const y = e.target.closest('[data-y]'); const m = e.target.closest('[data-m]');
    if (y) { year += Number(y.dataset.y); $('[data-grid]', s.el).innerHTML = grid(); }
    if (m) { s.close(); onPick(m.dataset.m); }
  });
}

/* simple one-field sheet */
function openPrompt({ title, label, value = '', placeholder = '', type = 'text', money: isMoney = false, hint = '', okText = 'Save', extra = '', onSave, onDelete = null, deleteText = 'Remove' }) {
  const body = `<label class="field"><span class="lbl">${esc(label)}</span>
      ${isMoney ? `<div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px;font-size:20px;font-weight:800" name="v" inputmode="decimal" value="${amountVal(value)}" placeholder="${esc(placeholder || '0')}" autofocus></div>`
        : `<input class="input" name="v" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" autofocus maxlength="80">`}
    </label>${hint ? `<p class="hint">${hint}</p>` : ''}${extra}`;
  const s = openSheet({
    title, body,
    foot: `<div class="btn-row">${onDelete ? `<button type="button" class="btn danger" data-del>${esc(deleteText)}</button>` : ''}<button type="button" class="btn primary" data-ok>${esc(okText)}</button></div>`,
  });
  const input = $('[name=v]', s.el);
  const ok = () => { const r = onSave(isMoney ? num(input.value) : input.value.trim(), s); if (r !== false) s.close(); };
  $('[data-ok]', s.el).onclick = ok;
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); });
  if (onDelete) $('[data-del]', s.el).onclick = () => { s.close(); onDelete(); };
  return s;
}

/* ======================= CATEGORY / METHOD EDITORS ======================= */
function openStyledEditor({ kind, item, icons, onSave, onDelete, suggestions = [] }) {
  const st = { icon: item.icon, color: item.color };
  const isCat = kind === 'category';
  const body = `
    <div class="preview-chip" data-preview>${bubble(st.icon, st.color, 'lg', 24)}<div><div class="row-title" data-pname>${esc(item.name || (isCat ? 'New category' : 'New payment method'))}</div><div class="row-sub">${isCat ? 'Category' : 'Payment method'}</div></div></div>
    <label class="field"><span class="lbl">Name</span><input class="input" name="name" value="${esc(item.name)}" placeholder="${isCat ? 'e.g. Medical, Rent, Gifts' : 'e.g. JazzCash, Easypaisa'}" maxlength="40" autofocus>
    ${suggestions.length ? `<div class="suggest">${suggestions.map((s) => `<button type="button" class="chip" data-sug="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}</label>
    ${isCat ? `<label class="field"><span class="lbl">Monthly budget <span class="opt">optional</span></span><div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px" name="budget" inputmode="decimal" placeholder="No limit" value="${item.budget ? item.budget : ''}"></div></label>` : ''}
    <div class="field"><div class="lbl">Icon</div><div class="icon-grid" style="--c:${st.color}" data-icons>${icons.map((n) => `<button type="button" class="${n === st.icon ? 'on' : ''}" data-icon="${n}" aria-label="${n}">${ic(n, 20)}</button>`).join('')}</div></div>
    <div class="field"><div class="lbl">Colour</div><div class="swatches">${SWATCHES.map((c) => `<button type="button" class="swatch ${c === st.color ? 'on' : ''}" style="--c:${c}" data-color="${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>`;
  const s = openSheet({
    title: item.id ? `Edit ${isCat ? 'category' : 'payment method'}` : `New ${isCat ? 'category' : 'payment method'}`,
    body, full: true,
    foot: `<div class="btn-row">${onDelete ? `<button type="button" class="btn danger" data-del aria-label="Delete">${ic('trash', 18)}</button>` : ''}<button type="button" class="btn primary" data-ok>${item.id ? 'Save' : 'Create'}</button></div>`,
  });
  const root = s.el;
  const nameI = $('[name=name]', root);
  const refresh = () => {
    $('[data-preview] .bubble', root).outerHTML = bubble(st.icon, st.color, 'lg', 24);
    $('[data-icons]', root).style.setProperty('--c', st.color);
  };
  nameI.addEventListener('input', () => { $('[data-pname]', root).textContent = nameI.value || (isCat ? 'New category' : 'New payment method'); fieldErr(nameI, ''); });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.icon) { st.icon = b.dataset.icon; $$('[data-icon]', root).forEach((x) => x.classList.toggle('on', x === b)); refresh(); }
    if (b.dataset.color) { st.color = b.dataset.color; $$('[data-color]', root).forEach((x) => x.classList.toggle('on', x === b)); refresh(); }
    if (b.dataset.sug) { nameI.value = b.dataset.sug; nameI.dispatchEvent(new Event('input')); }
    if (b.hasAttribute('data-ok')) {
      const name = nameI.value.trim();
      if (!name) { fieldErr(nameI, 'Give it a name.'); nameI.focus(); return; }
      const list = isCat ? S.categories : S.methods;
      if (list.some((x) => x.id !== item.id && x.name.toLowerCase() === name.toLowerCase())) { fieldErr(nameI, 'That name already exists.'); return; }
      const out = { ...item, name, icon: st.icon, color: st.color };
      if (isCat) out.budget = num($('[name=budget]', root).value) || 0;
      s.close(); onSave(out);
    }
    if (b.hasAttribute('data-del')) { s.close(); onDelete(); }
  });
}

function openCategoryEditor(id, onDone) {
  const ex = id ? S.categories.find((c) => c.id === id) : null;
  const item = ex ? { ...ex } : { id: null, name: '', icon: 'tag', color: SWATCHES[(S.categories.length * 5) % SWATCHES.length], budget: 0 };
  openStyledEditor({
    kind: 'category', item, icons: CATEGORY_ICONS,
    suggestions: ex ? [] : ['Medical', 'Rent', 'Gifts', 'Car Maintenance', 'Travel', 'Charity', 'Kids', 'Entertainment'].filter((n) => !S.categories.some((c) => c.name.toLowerCase() === n.toLowerCase())),
    onSave(out) {
      if (ex) Object.assign(ex, out); else { out.id = uid(); S.categories.splice(Math.max(0, S.categories.findIndex((c) => c.id === 'other')), 0, out); }
      commit(); render(); toast(ex ? 'Category updated' : `Added “${out.name}”`);
      onDone?.(ex || out);
    },
    onDelete: ex && ex.id !== 'other' ? () => {
      const n = S.expenses.filter((e) => e.categoryId === ex.id).length;
      confirmSheet({ title: `Delete “${ex.name}”?`, text: n ? `${n} expense${n > 1 ? 's' : ''} will move to “Other”.` : 'This category is not used yet.', okText: 'Delete', danger: true, icon: 'trash',
        onOk() { S.expenses.forEach((e) => { if (e.categoryId === ex.id) e.categoryId = 'other'; }); S.titles.forEach((t) => { if (t.categoryId === ex.id) t.categoryId = 'other'; }); S.categories = S.categories.filter((c) => c.id !== ex.id); ui.range.cats = ui.range.cats.filter((c) => c !== ex.id); if (ui.expCat === ex.id) ui.expCat = ''; commit(); render(); toast('Category deleted', { icon: 'trash' }); } });
    } : null,
  });
}

function openMethodEditor(id, onDone) {
  const ex = id ? S.methods.find((m) => m.id === id) : null;
  const item = ex ? { ...ex } : { id: null, name: '', icon: 'phonePay', color: SWATCHES[(S.methods.length * 3 + 4) % SWATCHES.length] };
  openStyledEditor({
    kind: 'method', item, icons: METHOD_ICONS,
    suggestions: ex ? [] : ['JazzCash', 'Easypaisa', 'Raast', 'Bank Transfer', 'Cheque', 'Company Card', 'Others'].filter((n) => !S.methods.some((m) => m.name.toLowerCase() === n.toLowerCase())),
    onSave(out) {
      if (ex) Object.assign(ex, out); else { out.id = uid(); S.methods.push(out); }
      commit(); render(); toast(ex ? 'Payment method updated' : `Added “${out.name}”`);
      onDone?.(ex || out);
    },
    onDelete: ex ? () => {
      const n = S.expenses.filter((e) => e.methodId === ex.id).length;
      confirmSheet({ title: `Delete “${ex.name}”?`, text: n ? `${n} expense${n > 1 ? 's' : ''} will show “Not set” as payment method.` : 'This method is not used yet.', okText: 'Delete', danger: true, icon: 'trash',
        onOk() { S.expenses.forEach((e) => { if (e.methodId === ex.id) e.methodId = ''; }); S.titles.forEach((t) => { if (t.methodId === ex.id) t.methodId = ''; }); S.methods = S.methods.filter((m) => m.id !== ex.id); commit(); render(); toast('Payment method deleted', { icon: 'trash' }); } });
    } : null,
  });
}

/* ======================= SAVED TITLE EDITOR ======================= */
function openTitleEditor(id) {
  const ex = id ? S.titles.find((t) => t.id === id) : null;
  const st = { cat: ex?.categoryId || '', method: ex?.methodId || '' };
  const body = `
    <label class="field"><span class="lbl">Title</span><input class="input" name="name" value="${esc(ex?.name || '')}" placeholder="e.g. Electricity Bill" maxlength="80" autofocus></label>
    <div class="field"><div class="lbl">Category</div><div class="chips" data-cats>${catChipsHTML(st.cat)}</div></div>
    <div class="field"><div class="lbl">Paid with <span class="opt">optional</span></div><div class="chips" data-methods>${methodChipsHTML(st.method)}</div></div>
    <label class="field"><span class="lbl">Usual expected amount <span class="opt">optional</span></span><div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px" name="expected" inputmode="decimal" placeholder="0" value="${amountVal(ex?.expected)}"></div></label>
    <p class="hint">Picking this title fills in the category, payment method and expected amount for you.</p>`;
  const s = openSheet({
    title: ex ? 'Edit saved title' : 'New saved title', body, full: true,
    foot: `<div class="btn-row">${ex ? `<button type="button" class="btn danger" data-del aria-label="Delete">${ic('trash', 18)}</button>` : ''}<button type="button" class="btn primary" data-ok>${ex ? 'Save' : 'Create'}</button></div>`,
  });
  const root = s.el;
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cat) {
      if (b.dataset.cat === '__new') return openCategoryEditor(null, (nc) => { st.cat = nc.id; $('[data-cats]', root).innerHTML = catChipsHTML(nc.id); });
      st.cat = b.dataset.cat; $$('[data-cat]', root).forEach((x) => x.classList.toggle('on', x === b)); fieldErr($('[data-cats]', root), '');
    }
    if (b.dataset.method) {
      if (b.dataset.method === '__new') return openMethodEditor(null, (nm) => { st.method = nm.id; $('[data-methods]', root).innerHTML = methodChipsHTML(nm.id); });
      st.method = st.method === b.dataset.method ? '' : b.dataset.method; $$('[data-method]', root).forEach((x) => x.classList.toggle('on', x.dataset.method === st.method));
    }
    if (b.hasAttribute('data-ok')) {
      const nameI = $('[name=name]', root); const name = nameI.value.trim();
      if (!name) { fieldErr(nameI, 'Enter a title.'); return; }
      if (S.titles.some((t) => t.id !== ex?.id && t.name.toLowerCase() === name.toLowerCase())) { fieldErr(nameI, 'This title is already saved.'); return; }
      if (!st.cat) { fieldErr($('[data-cats]', root), 'Pick a category.'); return; }
      const rec = { name, categoryId: st.cat, methodId: st.method, expected: num($('[name=expected]', root).value) };
      if (ex) Object.assign(ex, rec); else S.titles.push({ id: uid(), ...rec });
      commit(); s.close(); render(); toast(ex ? 'Title updated' : `Saved “${name}”`);
    }
    if (b.hasAttribute('data-del')) { S.titles = S.titles.filter((t) => t.id !== ex.id); commit(); s.close(); render(); toast('Title removed', { icon: 'trash' }); }
  });
}

/* ======================= PEOPLE ======================= */
function openPersonEditor(name = null) {
  openPrompt({
    title: name ? 'Edit person' : 'Add person', label: 'Name', value: name || '', placeholder: 'e.g. Office, Ali, Sara',
    onSave(v) {
      if (!v) return false;
      if (name) {
        S.expenses.forEach((e) => { for (const k of ['receivable', 'payable']) if (ledgerOn(e, k) && ledgerWho(e, k).toLowerCase() === name.toLowerCase()) ledgerOf(e, k)[LEDGER[k].who] = v; });
        S.loans.forEach((l) => { if (l.who.trim().toLowerCase() === name.toLowerCase()) l.who = v; });
        const p = S.people.find((x) => x.name.toLowerCase() === name.toLowerCase());
        if (p) p.name = v; else S.people.push({ id: uid(), name: v });
      } else if (!S.people.some((p) => p.name.toLowerCase() === v.toLowerCase())) S.people.push({ id: uid(), name: v });
      commit(); render(); toast(name ? 'Updated' : `Added ${v}`);
    },
    onDelete: name ? () => { S.people = S.people.filter((p) => p.name.toLowerCase() !== name.toLowerCase()); commit(); render(); toast('Removed from quick list'); } : null,
    hint: name ? 'Renaming also updates what they owe you and what you owe them. Removing only hides them from suggestions.' : '',
  });
}

/* ======================= INCOME ======================= */
function openIncomeEditor(id) {
  const ex = id ? S.incomes.find((i) => i.id === id) : null;
  const ym = ui.budgetMonth;
  const def = ym === thisMonth() ? todayISO() : monthStart(ym);
  const body = `
    <label class="field"><span class="lbl">Amount</span><div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px;font-size:20px;font-weight:800" name="amount" inputmode="decimal" placeholder="0" value="${amountVal(ex?.amount)}" autofocus></div></label>
    <label class="field"><span class="lbl">Source</span><input class="input" name="source" value="${esc(ex?.source || '')}" placeholder="e.g. Salary" maxlength="60">
      <div class="suggest">${['Salary', 'Bonus', 'Freelance', 'Business', 'Rent', 'Gift'].map((s) => `<button type="button" class="chip" data-sug="${s}">${s}</button>`).join('')}</div></label>
    <label class="field"><span class="lbl">Date</span><input class="input" type="date" name="date" value="${ex?.date || def}"></label>`;
  const s = openSheet({ title: ex ? 'Edit income' : 'Add income', body, foot: `<div class="btn-row">${ex ? `<button type="button" class="btn danger" data-del aria-label="Delete">${ic('trash', 18)}</button>` : ''}<button type="button" class="btn primary" data-ok>Save</button></div>` });
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sug) $('[name=source]', s.el).value = b.dataset.sug;
    if (b.hasAttribute('data-ok')) {
      const amount = num($('[name=amount]', s.el).value);
      if (!amount || amount <= 0) { fieldErr($('[name=amount]', s.el).parentElement, 'Enter an amount.'); return; }
      const rec = { amount, source: $('[name=source]', s.el).value.trim() || 'Income', date: $('[name=date]', s.el).value || def };
      if (ex) Object.assign(ex, rec); else S.incomes.push({ id: uid(), ...rec });
      commit(); s.close(); render(); toast('Income saved');
    }
    if (b.hasAttribute('data-del')) { S.incomes = S.incomes.filter((i) => i.id !== ex.id); commit(); s.close(); render(); toast('Income removed', { icon: 'trash' }); }
  });
}

/* ======================= BUDGET ======================= */
function openBudgetEditor(ym) {
  const has = S.monthBudgets[ym] != null;
  const extra = `<div class="seg" data-scope>
      <button type="button" class="${has ? '' : 'on'}" data-scope-v="all">Every month</button>
      <button type="button" class="${has ? 'on' : ''}" data-scope-v="one">Only ${MON[Number(ym.slice(5)) - 1]} ${ym.slice(0, 4)}</button>
    </div>`;
  let scope = has ? 'one' : 'all';
  const s = openPrompt({
    title: 'Monthly budget', label: 'How much do you want to spend in a month?', value: budgetFor(ym) || '', money: true, extra,
    hint: 'Your home screen shows what is left and a safe daily amount.',
    onSave(v) {
      if (scope === 'one') S.monthBudgets[ym] = v || 0;
      else { S.settings.monthlyBudget = v || 0; delete S.monthBudgets[ym]; }
      commit(); render(); toast(v ? `Budget set to ${money(v)}` : 'Budget removed');
    },
    onDelete: budgetFor(ym) ? () => { if (scope === 'one') delete S.monthBudgets[ym]; else S.settings.monthlyBudget = 0; commit(); render(); toast('Budget removed'); } : null,
  });
  s.el.addEventListener('click', (e) => { const b = e.target.closest('[data-scope-v]'); if (b) { scope = b.dataset.scopeV; $$('[data-scope-v]', s.el).forEach((x) => x.classList.toggle('on', x === b)); } });
}
function openCatBudget(id) {
  const c = catById(id);
  openPrompt({
    title: `${c.name} budget`, label: 'Monthly limit', value: c.budget || '', money: true, placeholder: 'No limit',
    onSave(v) { c.budget = v || 0; commit(); render(); toast(v ? `${c.name}: ${money(v)} a month` : `${c.name}: no limit`); },
  });
}

/* ======================= LOANS ======================= */
// What has come back so far, with each repayment and a button to record another.
function loanRepaySection(l) {
  const L = LEDGER[l.kind];
  const repaid = loanRepaid(l), left = loanLeft(l);
  const list = [...l.repayments].sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="extra-panel">
    <div class="flex between" style="font-weight:720;font-size:14px;margin-bottom:10px"><span>${L.repaidLabel}</span><span class="num">${money(repaid)} of ${money(l.amount)}</span></div>
    ${progressBar(repaid, l.amount, L.color)}
    <div class="small muted mt-8" style="font-weight:600">${left > 0 ? `${money(left)} left` : 'Fully repaid'}</div>
    ${list.length ? `<div class="list mt-12">${list.map((r) => `
      <div class="row plain">
        <div class="row-main"><div class="row-title num">${money(r.amount)}</div><div class="row-sub">${fmtDate(r.date)}${r.full ? '<i class="sep-dot"></i>Marked repaid' : ''}</div></div>
        <button type="button" class="icon-btn" data-unrepay="${r.id}" aria-label="Remove the ${money(r.amount)} repayment">${ic('x', 18, 2.4)}</button>
      </div>`).join('')}</div>` : ''}
    ${left > 0 ? `<button type="button" class="btn secondary block mt-12" data-repay-add>${ic('plus', 18, 2.6)}Record a repayment</button>` : ''}
  </div>`;
}

function openRepayment(loanId, onDone) {
  const loan = S.loans.find((x) => x.id === loanId); if (!loan) return;
  const left = loanLeft(loan);
  openPrompt({
    title: 'Record a repayment', label: 'Amount', money: true, value: left, okText: 'Save repayment',
    hint: `${money(left)} left of ${money(loan.amount)}.`,
    extra: `<label class="field mt-12"><span class="lbl">Date</span><input class="input" type="date" name="rdate" value="${todayISO()}"></label>`,
    onSave(v, s) {
      const input = $('[name=v]', s.el);
      if (!v || v <= 0) { fieldErr(input.parentElement, 'Enter the amount paid back.'); return false; }
      if (v > left + 0.005) { fieldErr(input.parentElement, `That is more than the ${money(left)} left.`); return false; }
      const l = S.loans.find((x) => x.id === loanId); if (!l) return true;
      l.repayments.push({ id: uid(), date: $('[name=rdate]', s.el).value || todayISO(), amount: v });
      commit(); render(); onDone?.();
      toast(loanDone(l) ? `Fully repaid: ${l.who}` : `${money(v)} repaid · ${money(loanLeft(l))} left`);
    },
  });
}

function openLoanForm({ id = null, kind = 'receivable' } = {}) {
  const editing = id ? S.loans.find((x) => x.id === id) : null;
  const l = editing ? structuredClone(editing) : { kind, who: '', amount: null, date: todayISO(), dueDate: null, note: '', repayments: [] };
  const st = { kind: l.kind };
  const body = `
    <div class="seg" style="margin-bottom:16px" role="group" aria-label="Lent or borrowed" data-dir>
      <button type="button" class="${st.kind === 'receivable' ? 'on' : ''}" data-kind="receivable" aria-pressed="${st.kind === 'receivable'}">${ic(LEDGER.receivable.icon, 16, 2.4)}I lent</button>
      <button type="button" class="${st.kind === 'payable' ? 'on' : ''}" data-kind="payable" aria-pressed="${st.kind === 'payable'}">${ic(LEDGER.payable.icon, 16, 2.4)}I borrowed</button>
    </div>
    <div class="amounts one">
      <label class="amount-box actual"><span class="k">${ic('banknote', 14, 2.4)}Amount</span><span class="row-in"><span class="cur">${esc(cur())}</span><input name="amount" inputmode="decimal" placeholder="0" value="${amountVal(l.amount)}" aria-label="Loan amount" ${editing ? '' : 'autofocus'}></span></label>
    </div>
    <div class="field">
      <label class="lbl" for="lWho" data-who-lbl>${LEDGER[st.kind].loanWho}</label>
      <input class="input" id="lWho" name="who" value="${esc(l.who)}" placeholder="Person or company" autocomplete="off" maxlength="60">
      <div class="suggest chips scroll" data-people>${knownPeople().map((n) => `<button type="button" class="chip ${n === l.who ? 'on' : ''}" data-person="${esc(n)}">${ic('user', 15)}${esc(n)}</button>`).join('')}</div>
    </div>
    <div class="grid-2">
      <label class="field"><span class="lbl">Date</span><input class="input" type="date" name="date" value="${l.date}"></label>
      <label class="field"><span class="lbl">Repay by <span class="opt">optional</span></span><input class="input" type="date" name="dueDate" value="${l.dueDate || ''}"></label>
    </div>
    <label class="field"><span class="lbl">What for? <span class="opt">optional</span></span><input class="input" name="note" value="${esc(l.note)}" placeholder="e.g. Car repair" maxlength="80"></label>
    ${editing ? `<div data-repay>${loanRepaySection(editing)}</div>` : ''}
    <div data-form-err style="color:var(--danger-text);font-weight:650;font-size:13.5px;text-align:center"></div>`;

  const foot = editing
    ? `<div class="btn-row"><button type="button" class="btn danger" data-del aria-label="Delete loan">${ic('trash', 18)}</button><button type="button" class="btn primary" data-save>Save changes</button></div>`
    : `<button type="button" class="btn primary block" data-save>${ic('check', 18, 2.6)}Save loan</button>`;

  openSheet({
    title: editing ? 'Loan' : 'New loan', body, foot, full: true,
    onMount(sheet) {
      const root = sheet.el;
      const q = (s) => $(s, root);
      const inp = { amount: q('[name=amount]'), who: q('[name=who]'), date: q('[name=date]'), due: q('[name=dueDate]'), note: q('[name=note]') };
      const refreshRepay = () => { const live = S.loans.find((x) => x.id === editing.id); if (live) q('[data-repay]').innerHTML = loanRepaySection(live); };

      inp.who.addEventListener('input', () => { fieldErr(inp.who, ''); $$('[data-person]', root).forEach((b) => b.classList.toggle('on', b.dataset.person.toLowerCase() === inp.who.value.trim().toLowerCase())); });
      inp.amount.addEventListener('input', () => { q('[data-form-err]').textContent = ''; });

      root.addEventListener('click', (ev) => {
        const t = ev.target.closest('button');
        if (!t || !root.contains(t)) return;
        if (t.dataset.kind) {
          st.kind = t.dataset.kind;
          $$('[data-kind]', root).forEach((b) => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
          q('[data-who-lbl]').textContent = LEDGER[st.kind].loanWho;
        } else if (t.dataset.person) {
          inp.who.value = t.dataset.person; fieldErr(inp.who, '');
          $$('[data-person]', root).forEach((b) => b.classList.toggle('on', b === t));
        } else if (t.hasAttribute('data-repay-add')) {
          openRepayment(editing.id, refreshRepay);
        } else if (t.dataset.unrepay) {
          const live = S.loans.find((x) => x.id === editing.id); if (!live) return;
          const i = live.repayments.findIndex((r) => r.id === t.dataset.unrepay); if (i === -1) return;
          const [removed] = live.repayments.splice(i, 1);
          commit(); render(); refreshRepay();
          toast(`Removed the ${money(removed.amount)} repayment`, { icon: 'trash', action: 'Undo', onAction() { live.repayments.splice(i, 0, removed); commit(); render(); refreshRepay(); } });
        } else if (t.hasAttribute('data-save')) save();
        else if (t.hasAttribute('data-del')) {
          confirmSheet({ title: 'Delete this loan?', text: `${esc(LEDGER[editing.kind].loanTitle)} · ${esc(editing.who)} · ${money(editing.amount)}, with its repayments.`, okText: 'Delete', danger: true, icon: 'trash',
            onOk() {
              const idx = S.loans.findIndex((x) => x.id === editing.id);
              if (idx === -1) { sheet.close(); return; }
              const [removed] = S.loans.splice(idx, 1);
              commit(); sheet.close(); render();
              toast('Loan deleted', { icon: 'trash', action: 'Undo', onAction() { S.loans.splice(idx, 0, removed); commit(); render(); } });
            } });
        }
      });

      function save() {
        const amount = num(inp.amount.value);
        const who = inp.who.value.trim();
        const err = q('[data-form-err]');
        if (!amount || amount <= 0) { err.textContent = 'Enter the amount.'; inp.amount.focus(); return; }
        if (!who) { fieldErr(inp.who, LEDGER[st.kind].loanWho); inp.who.focus(); return; }
        if (!inp.date.value) { err.textContent = 'Pick a date.'; return; }
        const rec = { kind: st.kind, who, amount, date: inp.date.value, dueDate: inp.due.value || null, note: inp.note.value.trim() };
        if (editing) {
          const target = S.loans.find((x) => x.id === editing.id);
          if (!target) { sheet.close(); toast('This loan was removed', { icon: 'info' }); return; }
          Object.assign(target, rec);
        } else S.loans.push({ id: uid(), createdAt: Date.now(), repayments: [], ...rec });
        if (!S.people.some((p) => p.name.toLowerCase() === who.toLowerCase())) S.people.push({ id: uid(), name: who });
        commit(); sheet.close(); render();
        toast(editing ? 'Loan updated' : LEDGER[st.kind].loanToast(money(amount), who));
      }
    },
  });
}

/* ======================= GOALS ======================= */
function openGoalEditor(id) {
  const ex = id ? S.goals.find((g) => g.id === id) : null;
  const st = { icon: ex?.icon || 'target', color: ex?.color || '#16A34A' };
  const body = `
    <label class="field"><span class="lbl">Goal</span><input class="input" name="name" value="${esc(ex?.name || '')}" placeholder="e.g. Emergency fund, New car" maxlength="50" autofocus></label>
    <div class="grid-2">
      <label class="field"><span class="lbl">Target</span><div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px" name="target" inputmode="decimal" placeholder="0" value="${amountVal(ex?.target)}"></div></label>
      <label class="field"><span class="lbl">Saved so far</span><div class="input-wrap"><span class="pre">${esc(cur())}</span><input class="input num" style="--pre-w:${cur().length * 10}px" name="saved" inputmode="decimal" placeholder="0" value="${amountVal(ex?.saved)}"></div></label>
    </div>
    <label class="field"><span class="lbl">Target date <span class="opt">optional</span></span><input class="input" type="date" name="due" value="${ex?.due || ''}"></label>
    <div class="field"><div class="lbl">Icon</div><div class="icon-grid" style="--c:${st.color}" data-icons>${['target', 'shield', 'plane', 'car', 'home', 'grad', 'heart', 'gift', 'phone', 'briefcase', 'coins', 'sparkles'].map((n) => `<button type="button" class="${n === st.icon ? 'on' : ''}" data-icon="${n}" aria-label="${n}">${ic(n, 20)}</button>`).join('')}</div></div>
    <div class="field"><div class="lbl">Colour</div><div class="swatches">${SWATCHES.map((c) => `<button type="button" class="swatch ${c === st.color ? 'on' : ''}" style="--c:${c}" data-color="${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>`;
  const s = openSheet({ title: ex ? 'Edit goal' : 'New savings goal', body, full: true, foot: `<div class="btn-row">${ex ? `<button type="button" class="btn danger" data-del aria-label="Delete">${ic('trash', 18)}</button>` : ''}<button type="button" class="btn primary" data-ok>${ex ? 'Save' : 'Create goal'}</button></div>` });
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.icon) { st.icon = b.dataset.icon; $$('[data-icon]', s.el).forEach((x) => x.classList.toggle('on', x === b)); }
    if (b.dataset.color) { st.color = b.dataset.color; $$('[data-color]', s.el).forEach((x) => x.classList.toggle('on', x === b)); $('[data-icons]', s.el).style.setProperty('--c', st.color); }
    if (b.hasAttribute('data-ok')) {
      const name = $('[name=name]', s.el).value.trim(); const target = num($('[name=target]', s.el).value);
      if (!name) { fieldErr($('[name=name]', s.el), 'Name your goal.'); return; }
      if (!target || target <= 0) { fieldErr($('[name=target]', s.el).parentElement, 'Enter a target.'); return; }
      const rec = { name, target, saved: num($('[name=saved]', s.el).value) || 0, due: $('[name=due]', s.el).value || null, icon: st.icon, color: st.color };
      if (ex) Object.assign(ex, rec); else S.goals.push({ id: uid(), ...rec });
      commit(); s.close(); render(); toast(ex ? 'Goal updated' : 'Goal created'); promoAfterGoal();
    }
    if (b.hasAttribute('data-del')) { confirmSheet({ title: `Delete “${ex.name}”?`, text: 'This removes the goal and its progress.', okText: 'Delete', danger: true, icon: 'trash', onOk() { S.goals = S.goals.filter((g) => g.id !== ex.id); commit(); s.close(); render(); } }); }
  });
}
function openGoalAddMoney(id) {
  const g = S.goals.find((x) => x.id === id); if (!g) return;
  openPrompt({
    title: `Add to ${g.name}`, label: 'Amount saved', money: true, okText: 'Add money',
    hint: `Saved so far: ${money(g.saved)} of ${money(g.target)}.`,
    onSave(v) {
      if (!v) return false;
      g.saved = Math.max(0, (Number(g.saved) || 0) + v); commit(); render();
      toast(g.saved >= g.target ? `Goal reached: ${g.name}!` : `${money(v)} added`, { icon: g.saved >= g.target ? 'sparkles' : 'checkCircle' });
      promoAfterGoal();
    },
  });
}

/* ======================= PLAN MONTH ======================= */
function openPlanMonth(ym) {
  const existing = new Set(byMonth(ym).map((e) => (e.title || '').toLowerCase()));
  if (!S.titles.length) { toast('Add some saved titles first', { icon: 'info' }); location.hash = '#/titles'; return; }
  const body = `
    <p class="hint" style="margin:0 2px 14px">Pick the expenses you expect in ${monthLabel(ym)}. They are added with an expected amount; fill in the actual amount when you pay.</p>
    <div class="list">${S.titles.map((t) => { const c = catById(t.categoryId); const dup = existing.has(t.name.toLowerCase()); return `
      <div class="row" style="gap:10px">
        <button type="button" class="check-hit" data-tid="${t.id}" ${dup ? 'disabled' : ''} aria-label="Include ${esc(t.name)}"><span class="check ${!dup && t.expected ? 'on' : ''}" style="${dup ? 'opacity:.35' : ''}">${ic('check', 16, 3)}</span></button>
        ${bubble(c.icon, c.color, 'sm', 17)}
        <div class="row-main"><div class="row-title">${esc(t.name)}</div><div class="row-sub">${dup ? 'Already in this month' : esc(c.name)}</div></div>
        <div class="input-wrap" style="width:118px"><input class="input num" style="min-height:42px;padding:8px 10px;font-size:15px;text-align:right" inputmode="decimal" data-amt="${t.id}" placeholder="Amount" value="${amountVal(t.expected)}" ${dup ? 'disabled' : ''} aria-label="Expected for ${esc(t.name)}"></div>
      </div>`; }).join('')}</div>`;
  const s = openSheet({ title: `Plan ${MONTHS[Number(ym.slice(5)) - 1]}`, body, full: true, foot: `<button type="button" class="btn primary block" data-ok>Add to plan</button>` });
  const update = () => { const n = $$('.check.on', s.el).length; $('[data-ok]', s.el).textContent = n ? `Add ${n} to plan` : 'Select items'; $('[data-ok]', s.el).disabled = !n; };
  update();
  s.el.addEventListener('input', (e) => { const a = e.target.closest('[data-amt]'); if (a) { const chk = $(`[data-tid="${a.dataset.amt}"] .check`, s.el); chk.classList.toggle('on', num(a.value) > 0); update(); } });
  s.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tid]'); if (b) { $('.check', b).classList.toggle('on'); update(); }
    if (e.target.closest('[data-ok]')) {
      let n = 0;
      $$('[data-tid]', s.el).forEach((btn) => {
        if (!$('.check', btn).classList.contains('on')) return;
        const t = S.titles.find((x) => x.id === btn.dataset.tid); const amt = num($(`[data-amt="${t.id}"]`, s.el).value);
        if (amt == null) return;
        S.expenses.push({ id: uid(), createdAt: Date.now() + n, title: t.name, categoryId: t.categoryId, methodId: t.methodId || '', expected: amt, actual: null, date: ym === thisMonth() ? todayISO() : monthStart(ym), dueDate: null, paid: false, note: '', claim: { on: false, from: '', claimed: false, claimedAt: null }, payable: { on: false, to: '', settled: false, settledAt: null } });
        n++;
      });
      commit(); s.close(); ui.month = ym; render();
      toast(n ? `${n} planned item${n > 1 ? 's' : ''} added` : 'Nothing added (enter amounts)', { icon: n ? 'checkCircle' : 'info' });
    }
  });
}

function copyLastMonth(ym) {
  const prevYM = addMonths(ym, -1);
  const seen = new Set(byMonth(ym).map((e) => (e.title || '').toLowerCase()));
  const items = [];
  for (const e of byMonth(prevYM).sort((a, b) => a.date.localeCompare(b.date))) {
    const k = (e.title || catById(e.categoryId).name).toLowerCase();
    if (seen.has(k)) { const it = items.find((x) => x.k === k); if (it) it.expected += e.expected ?? e.actual ?? 0; continue; }
    seen.add(k);
    items.push({ k, e, expected: e.expected ?? e.actual ?? 0 });
  }
  if (!items.length) { toast(`Nothing to copy from ${MONTHS[Number(prevYM.slice(5)) - 1]}`, { icon: 'info' }); return; }
  confirmSheet({
    title: `Copy ${MONTHS[Number(prevYM.slice(5)) - 1]} as a plan?`, icon: 'copy',
    text: `${items.length} items will be added to ${monthLabel(ym)} as expected amounts (${money(sum(items, (i) => i.expected))} total). Repeated items are combined.`,
    okText: 'Copy items',
    onOk() {
      const dim = daysInMonth(ym);
      items.forEach(({ e, expected }, i) => {
        const day = pad(Math.min(Number(e.date.slice(8)), dim));
        S.expenses.push({ id: uid(), createdAt: Date.now() + i, title: e.title, categoryId: e.categoryId, methodId: e.methodId, expected, actual: null, date: `${ym}-${day}`, dueDate: e.dueDate ? `${ym}-${pad(Math.min(Number(e.dueDate.slice(8)), dim))}` : null, paid: false, note: '', claim: { on: false, from: '', claimed: false, claimedAt: null }, payable: { on: false, to: '', settled: false, settledAt: null } });
      });
      commit(); render(); toast(`${items.length} items planned for ${MONTHS[Number(ym.slice(5)) - 1]}`);
    },
  });
}
