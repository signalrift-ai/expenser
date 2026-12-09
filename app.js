/* Expenser — router, actions and boot */
'use strict';

const ROUTES = {
  home: { render: renderHome, tab: 'home' },
  expenses: { render: renderExpenses, tab: 'expenses' },
  insights: { render: renderInsights, tab: 'insights' },
  more: { render: renderMore, tab: 'more' },
  budget: { render: renderBudget, tab: 'more', parent: 'more' },
  receivables: { render: () => renderLedger('receivable'), tab: 'more', parent: 'more' },
  payables: { render: () => renderLedger('payable'), tab: 'more', parent: 'more' },
  barakah: { render: renderBarakah, tab: 'more', parent: 'more' },
  dues: { render: renderDues, tab: 'more', parent: 'more' },
  goals: { render: renderGoals, tab: 'more', parent: 'more' },
  categories: { render: renderCategories, tab: 'more', parent: 'more' },
  methods: { render: renderMethods, tab: 'more', parent: 'more' },
  titles: { render: renderTitles, tab: 'more', parent: 'more' },
  people: { render: renderPeople, tab: 'more', parent: 'more' },
};
const view = $('#view');
const tabbar = $('#tabbar');
let lastRoute = null;
const navStack = [];

const ROUTE_ALIASES = { claims: 'receivables' }; // old links and home-screen shortcuts
const routeName = () => { let r = (location.hash || '').replace(/^#\/?/, '').split('?')[0]; r = ROUTE_ALIASES[r] || r; return ROUTES[r] ? r : 'home'; };

function renderTabbar(active) {
  const tab = (id, icon, label) => `<a class="tab ${active === id ? 'on' : ''}" href="#/${id}" ${active === id ? 'aria-current="page"' : ''}>${ic(icon, 23, active === id ? 2.3 : 2)}<span>${label}</span></a>`;
  tabbar.innerHTML = `${tab('home', 'home', 'Home')}${tab('expenses', 'list', 'Expenses')}
    <button type="button" class="fab" data-act="new-expense" aria-label="Add expense">${ic('plus', 28, 2.6)}</button>
    ${tab('insights', 'pie', 'Insights')}${tab('more', 'grid', 'More')}`;
}

function render() {
  if (!S.onboarded) {
    view.innerHTML = renderOnboarding();
    tabbar.hidden = true;
    lastRoute = null;
    return;
  }
  tabbar.hidden = false;
  const r = routeName();
  const same = r === lastRoute;
  const y = window.scrollY;
  const active = document.activeElement;
  const focusKey = active?.dataset?.on;
  const caret = focusKey && 'selectionStart' in active ? active.selectionStart : null;

  view.innerHTML = ROUTES[r].render();
  const screen = view.firstElementChild;
  if (same) { if (screen) screen.style.animation = 'none'; window.scrollTo(0, y); }
  else window.scrollTo(0, 0);
  if (focusKey) {
    const el = $(`[data-on="${focusKey}"]`, view);
    if (el) { el.focus({ preventScroll: true }); if (caret != null && el.setSelectionRange) try { el.setSelectionRange(caret, caret); } catch (_) {} }
  }
  lastRoute = r;
  renderTabbar(ROUTES[r].tab);
  const pageName = { barakah: 'Barakah in Rizq' }[r] || r[0].toUpperCase() + r.slice(1);
  document.title = r === 'home' ? 'Expenser' : `${pageName} · Expenser`;
}

/* ---------- theme ---------- */
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = S.settings.theme;
  const dark = t === 'dark' || (t === 'system' && darkMQ.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  $('meta[name="theme-color"]').content = dark ? '#090C16' : '#F3F4FA';
}
darkMQ.addEventListener?.('change', applyTheme);

/* ---------- files ---------- */
function download(filename, text, type) {
  const blob = new Blob([text], { type });
  try {
    const file = new File([blob], filename, { type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file], title: filename }).catch(() => {});
      return;
    }
  } catch (_) { /* fall through to a normal download */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// Expenses first; loans follow under their own heading, since they have different columns.
function toCSV(list, loans = []) {
  const q = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const loanHead = ['Date', 'Type', 'Person', 'Amount', 'Repaid', 'Left', 'Status', 'Repay by', 'Repayments', 'Note'];
  const loanRows = [...loans].sort((a, b) => a.date.localeCompare(b.date)).map((l) => [
    l.date, l.kind === 'receivable' ? 'Lent' : 'Borrowed', l.who, l.amount, loanRepaid(l), loanLeft(l), loanDone(l) ? 'Repaid' : 'Open', l.dueDate || '',
    [...l.repayments].sort((a, b) => a.date.localeCompare(b.date)).map((r) => `${r.date}: ${r.amount}`).join('; '), l.note || '',
  ]);
  const loanPart = loans.length ? [[], ['Loans'], loanHead, ...loanRows] : [];
  const head = ['Date', 'Title', 'Category', 'Paid with', 'Expected', 'Actual', 'Difference', 'Due date', 'Paid', 'Receivable from', 'Received', 'Received on', 'Payable to', 'Paid back', 'Paid back on', 'Note'];
  const rows = [...list].sort((a, b) => a.date.localeCompare(b.date)).map((e) => [
    e.date, e.title, catById(e.categoryId).name, methodById(e.methodId)?.name || '', e.expected ?? '', e.actual ?? '',
    e.expected != null && e.actual != null ? e.expected - e.actual : '', e.dueDate || '', e.paid ? 'Yes' : 'No',
    ...['receivable', 'payable'].flatMap((k) => ledgerOn(e, k) ? [ledgerWho(e, k), ledgerDone(e, k) ? 'Yes' : 'No', ledgerOf(e, k)[LEDGER[k].doneAt] || ''] : ['', '', '']), e.note || '',
  ]);
  return '﻿' + [head, ...rows, ...loanPart].map((r) => r.map(q).join(',')).join('\r\n');
}

/* ---------- actions ---------- */
function go(to) { location.hash = '#/' + to; }

const ACTIONS = {
  go(el) {
    if (el.dataset.month) ui.month = el.dataset.month;
    if (el.dataset.view) { ui.expView = el.dataset.view; try { localStorage.setItem('expenser.view', ui.expView); } catch (_) {} }
    if (routeName() === el.dataset.to) render(); else go(el.dataset.to);
  },
  back() {
    if (navStack.length > 1) history.back();
    else go(ROUTES[routeName()].parent || 'home');
  },
  'new-expense': () => openExpenseForm(),
  'new-bill': () => openExpenseForm({ preset: { dueDate: todayISO(), paid: false } }),
  'quick-add'(el) {
    const t = S.titles.find((x) => x.id === el.dataset.id); if (!t) return;
    openExpenseForm({ preset: { title: t.name, categoryId: t.categoryId, methodId: t.methodId || '', expected: t.expected ?? null } });
  },
  'edit-expense': (el) => openExpenseForm({ id: el.dataset.id }),
  'mark-paid'(el) {
    const e = S.expenses.find((x) => x.id === el.dataset.id); if (!e) return;
    const before = { paid: e.paid, actual: e.actual };
    e.paid = true; if (e.actual == null) e.actual = e.expected ?? 0;
    commit(); render();
    toast(`${e.title || 'Bill'} marked paid`, { action: 'Undo', onAction() { Object.assign(e, before); commit(); render(); } });
  },
  'exp-month': (el) => stepMonth(el, 'month'),
  'ins-month': (el) => stepMonth(el, 'insMonth'),
  'budget-month': (el) => stepMonth(el, 'budgetMonth'),
  'exp-view'(el) { ui.expView = el.dataset.v; try { localStorage.setItem('expenser.view', ui.expView); } catch (_) {} render(); },
  'exp-filter'(el) { ui.expFilter = el.dataset.f; render(); },
  'exp-cat'() {
    if (ui.expCat) { ui.expCat = ''; render(); return; }
    const counts = {}; byMonth(ui.month).forEach((e) => { const k = catById(e.categoryId).id; counts[k] = (counts[k] || 0) + 1; });
    openPicker({ title: 'Filter by category', items: S.categories.map((c) => ({ id: c.id, label: c.name, icon: c.icon, color: c.color, sub: `${counts[c.id] || 0} this month` })), onPick(id) { ui.expCat = id; render(); } });
  },
  'exp-clear'() { ui.expFilter = 'all'; ui.expCat = ''; ui.search = ''; ui.showSearch = false; render(); },
  'toggle-search'() { ui.showSearch = !ui.showSearch; if (!ui.showSearch) ui.search = ''; render(); if (ui.showSearch) $('[data-on="exp-search"]')?.focus(); },
  'plan-month': () => openPlanMonth(ui.month),
  'copy-last': () => copyLastMonth(ui.month),
  'export-month'() {
    // Loans taken that month, or with a repayment in it.
    const ym = ui.month, inMonth = (d) => d.startsWith(ym);
    const loans = S.loans.filter((l) => inMonth(l.date) || l.repayments.some((r) => inMonth(r.date)));
    download(`expenser-${ym}.csv`, toCSV(byMonth(ym), loans), 'text/csv;charset=utf-8');
    toast('CSV exported', { icon: 'download' });
  },
  'ins-mode'(el) { ui.insMode = el.dataset.m; render(); },
  'cat-range'(el) {
    ui.insMode = 'range';
    ui.range.cats = [el.dataset.id];
    if (routeName() === 'insights') { render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } else go('insights');
  },
  'range-preset'(el) { const [f, t] = presetDates(el.dataset.p); ui.range.preset = el.dataset.p; ui.range.from = f; ui.range.to = t; render(); },
  'range-cat'(el) {
    const id = el.dataset.id;
    if (!id) ui.range.cats = [];
    else ui.range.cats = ui.range.cats.includes(id) ? ui.range.cats.filter((x) => x !== id) : [...ui.range.cats, id];
    render();
  },
  'ledger-tab'(el) { ui.ledgerTab[el.dataset.k] = el.dataset.t; render(); },
  'dues-tab'(el) { ui.duesTab = el.dataset.t; render(); },
  'toggle-settled'(el) {
    const kind = el.dataset.k, L = LEDGER[kind];
    const e = S.expenses.find((x) => x.id === el.dataset.id); if (!e || !ledgerOn(e, kind)) return;
    const x = ledgerOf(e, kind);
    x[L.done] = !x[L.done]; x[L.doneAt] = x[L.done] ? todayISO() : null;
    commit(); render();
    if (x[L.done]) toast(L.toast(money(claimAmt(e)), ledgerWho(e, kind) || 'them'), { action: 'Undo', onAction() { x[L.done] = false; x[L.doneAt] = null; commit(); render(); } });
  },
  'settle-all'(el) {
    const kind = el.dataset.k, L = LEDGER[kind];
    const who = el.dataset.who.trim().toLowerCase();
    const match = (n) => (n || 'Not specified').toLowerCase() === who;
    const items = ledgerPending(kind).filter((e) => match(ledgerWho(e, kind)));
    items.forEach((e) => { const x = ledgerOf(e, kind); x[L.done] = true; x[L.doneAt] = todayISO(); });
    // Loans are closed with one last repayment for whatever is left.
    const added = openLoans(kind).filter((l) => match(l.who.trim())).map((l) => { const r = { id: uid(), date: todayISO(), amount: loanLeft(l), full: true }; l.repayments.push(r); return { l, r }; });
    commit(); render();
    toast(L.allToast(items.length + added.length), { action: 'Undo', onAction() {
      items.forEach((e) => { const x = ledgerOf(e, kind); x[L.done] = false; x[L.doneAt] = null; });
      added.forEach(({ l, r }) => { l.repayments = l.repayments.filter((y) => y.id !== r.id); });
      commit(); render();
    } });
  },
  'add-loan': (el) => openLoanForm({ kind: el.dataset.k }),
  'edit-loan': (el) => openLoanForm({ id: el.dataset.id }),
  'repay-loan'(el) {
    const l = S.loans.find((x) => x.id === el.dataset.id); if (!l) return;
    if (loanDone(l)) openLoanForm({ id: l.id }); else openRepayment(l.id);
  },
  'add-income': () => openIncomeEditor(null),
  'edit-income': (el) => openIncomeEditor(el.dataset.id),
  'edit-budget': () => openBudgetEditor(ui.budgetMonth),
  'edit-cat-budget': (el) => openCatBudget(el.dataset.id),
  'add-goal': () => openGoalEditor(null),
  'edit-goal': (el) => openGoalEditor(el.dataset.id),
  'goal-add-money': (el) => openGoalAddMoney(el.dataset.id),
  'add-category': () => openCategoryEditor(null),
  'edit-category': (el) => openCategoryEditor(el.dataset.id),
  'add-method': () => openMethodEditor(null),
  'edit-method': (el) => openMethodEditor(el.dataset.id),
  'add-title': () => openTitleEditor(null),
  'edit-title': (el) => openTitleEditor(el.dataset.id),
  'add-person': () => openPersonEditor(null),
  suggest: () => openSuggestions(),
  'edit-person': (el) => openPersonEditor(el.dataset.name),
  'edit-name'() {
    openPrompt({ title: 'Your name', label: 'Shown in the greeting on Home', value: S.settings.name, placeholder: 'Your first name', onSave(v) { S.settings.name = v; commit(); render(); } });
  },
  'pick-currency'() {
    const opts = ['Rs', 'PKR', '$', '£', '€', 'AED', 'SAR', '₹'];
    const items = opts.map((o) => ({ id: o, label: o, sub: `${o} 1,250` }));
    items.push({ id: '__custom', label: 'Custom…', icon: 'edit', sub: 'Type your own symbol' });
    openPicker({
      title: 'Currency', items, selected: opts.includes(cur()) ? cur() : '__custom',
      onPick(id) {
        if (id === '__custom') return openPrompt({ title: 'Currency symbol', label: 'Symbol or code', value: cur(), placeholder: 'e.g. QAR', onSave(v) { if (!v) return false; S.settings.currency = v.slice(0, 5); commit(); render(); } });
        S.settings.currency = id; commit(); render(); toast(`Currency set to ${id}`);
      },
    });
  },
  'pick-theme'() {
    openPicker({
      title: 'Appearance', selected: S.settings.theme,
      items: [{ id: 'system', label: 'Automatic', icon: 'refresh', sub: 'Follow your phone setting' }, { id: 'light', label: 'Light', icon: 'sun' }, { id: 'dark', label: 'Dark', icon: 'moon' }],
      onPick(id) { S.settings.theme = id; commit(); applyTheme(); render(); },
    });
  },
  'export-json'() {
    download(`expenser-backup-${todayISO()}.json`, JSON.stringify({ app: 'Expenser', exportedAt: new Date().toISOString(), ...S }, null, 2), 'application/json');
    toast('Backup saved', { icon: 'download' });
  },
  'import-json'() { $('#importFile').value = ''; $('#importFile').click(); },
  'export-csv'() { download(`expenser-all-${todayISO()}.csv`, toCSV(S.expenses, S.loans),'text/csv;charset=utf-8'); toast('CSV exported', { icon: 'download' }); },
  'load-sample'() {
    const doIt = () => {
      const keep = { name: S.settings.name, theme: S.settings.theme, currency: S.settings.currency };
      S = buildSampleData(); Object.assign(S.settings, keep); commit();
      ui.month = thisMonth(); ui.insMonth = thisMonth(); ui.budgetMonth = thisMonth();
      go('home'); render(); toast('Sample data loaded', { icon: 'sparkles' });
    };
    if (S.expenses.length) confirmSheet({ title: 'Replace your data?', text: `Your ${S.expenses.length} expenses will be replaced with sample data. Back up first if you want to keep them.`, okText: 'Load sample', danger: true, icon: 'sparkles', onOk: doIt });
    else doIt();
  },
  'erase-all'() {
    confirmSheet({ title: 'Erase everything?', text: 'All expenses, budgets, receivables, payables, loans, goals and lists on this device will be deleted. This cannot be undone.', okText: 'Erase all', danger: true, icon: 'trash',
      onOk() { const theme = S.settings.theme; S = freshState(); S.settings.theme = theme; commit(); go('home'); render(); toast('All data erased', { icon: 'trash' }); } });
  },
  'ob-start'() {
    S.settings.name = ($('#obName')?.value || '').trim();
    S.onboarded = true; commit(); go('home'); render();
    setTimeout(() => toast('Tap + to note your first expense', { icon: 'sparkles' }), 400);
  },
  'ob-sample'() {
    const name = ($('#obName')?.value || '').trim();
    S = buildSampleData(); S.settings.name = name; commit(); go('home'); render();
    toast('Sample data loaded. Erase it any time in More.', { icon: 'sparkles', ms: 4200 });
  },
};

function stepMonth(el, key) {
  const d = el.dataset.dir;
  if (d === 'pick') return openMonthPicker(ui[key], (m) => { ui[key] = m; render(); });
  ui[key] = addMonths(ui[key], Number(d));
  render();
}

/* ---------- events ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && sheetStack.length) { sheetStack.at(-1).close(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-act]')) { e.preventDefault(); e.target.click(); }
});
view.addEventListener('input', (e) => {
  const k = e.target.dataset.on;
  if (k === 'exp-search') { ui.search = e.target.value; const b = $('#expBody'); if (b) b.innerHTML = expensesBody(); }
});
view.addEventListener('change', (e) => {
  const k = e.target.dataset.on;
  if (k === 'range-from' || k === 'range-to') {
    if (!e.target.value) return;
    ui.range[k === 'range-from' ? 'from' : 'to'] = e.target.value;
    ui.range.preset = 'custom';
    render();
  }
});
$('#importFile').addEventListener('change', async (e) => {
  const file = e.target.files?.[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.expenses) || !Array.isArray(data.categories)) throw new Error('Not an Expenser backup');
    confirmSheet({
      title: 'Restore this backup?', icon: 'upload', okText: 'Restore',
      text: `${data.expenses.length} expenses${data.exportedAt ? ` from ${fmtDate(data.exportedAt.slice(0, 10))}` : ''} will replace what is on this device.`,
      onOk() { const { app: _a, exportedAt: _x, ...rest } = data; S = normalize({ ...rest, onboarded: true }); commit(); applyTheme(); go('home'); render(); toast('Backup restored'); },
    });
  } catch (err) {
    toast('That file is not an Expenser backup', { icon: 'alert' });
  }
});

window.addEventListener('hashchange', () => {
  closeAllSheets();
  const r = routeName();
  if (navStack.at(-2) === r) navStack.pop(); else if (navStack.at(-1) !== r) navStack.push(r);
  render();
});

/* ---------- boot ---------- */
applyTheme();
if (!location.hash) history.replaceState(null, '', '#/home');
navStack.push(routeName());
render();
promoOnLaunch();
/* ---------- updates ----------
   Phones often resume the installed app instead of reloading it, so check for a new
   version whenever it comes back on screen, then reload at a moment that loses nothing:
   straight away if no form is open, otherwise on the next screen change or when it goes to the background. */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const hadController = !!navigator.serviceWorker.controller; // false on the very first visit
  const update = { ready: false, reloading: false };
  const reloadNow = () => {
    if (update.reloading) return;
    update.reloading = true;
    // Someone who already saw this open's sponsor sheet shouldn't get it again just because of the update.
    if (promoState.launchShown) try { sessionStorage.setItem('expenser.skipLaunchPromo', '1'); } catch (_) {}
    location.reload();
  };
  update.apply = () => { if (document.visibilityState === 'hidden' || !sheetStack.length) reloadNow(); else update.ready = true; };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) update.apply(); });
  window.addEventListener('hashchange', () => { if (update.ready) reloadNow(); });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') reg.update().catch(() => {});
      else if (update.ready) reloadNow();
    });
  }).catch(() => {}));
}
navigator.storage?.persist?.().catch(() => {});
// Refresh "today"-based numbers when the app comes back after midnight.
let bootDay = todayISO();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayISO() !== bootDay) { bootDay = todayISO(); if (ui.month < thisMonth()) ui.month = thisMonth(); render(); }
});
