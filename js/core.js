/* Expenser — utilities, storage and data model */
'use strict';

const STORE_KEY = 'expenser.data.v1';
const APP_VERSION = '1.4.0';

/* ---------- small utils ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sum = (arr, fn = (x) => x) => arr.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
const pad = (n) => String(n).padStart(2, '0');
const num = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
};

/* ---------- dates ---------- */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MON = MONTHS.map((m) => m.slice(0, 3));
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isoOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function todayISO() { return isoOf(new Date()); }
function thisMonth() { return todayISO().slice(0, 7); }
function parseISO(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d || 1); }
function addMonths(ym, n) {
  let [y, m] = ym.split('-').map(Number);
  m += n; y += Math.floor((m - 1) / 12); m = (((m - 1) % 12) + 12) % 12 + 1;
  return `${y}-${pad(m)}`;
}
function addDays(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return isoOf(d); }
function daysInMonth(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function monthStart(ym) { return `${ym}-01`; }
function monthEnd(ym) { return `${ym}-${pad(daysInMonth(ym))}`; }
function monthLabel(ym, short = false) { const [y, m] = ym.split('-').map(Number); return `${short ? MON[m - 1] : MONTHS[m - 1]} ${y}`; }
function ordinal(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function fmtDate(iso, { ord = false, long = false, year = true, dow = false } = {}) {
  if (!iso) return '';
  const d = parseISO(iso);
  const day = ord ? ordinal(d.getDate()) : d.getDate();
  const mon = long ? MONTHS[d.getMonth()] : MON[d.getMonth()];
  return `${dow ? DOW[d.getDay()] + ', ' : ''}${day} ${mon}${year ? ' ' + d.getFullYear() : ''}`;
}
function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
function monthsInRange(from, to) {
  const out = []; let ym = from.slice(0, 7); const end = to.slice(0, 7);
  while (ym <= end && out.length < 600) { out.push(ym); ym = addMonths(ym, 1); }
  return out;
}
function relDue(iso) {
  const d = daysBetween(todayISO(), iso);
  if (d < 0) return { text: `Overdue ${-d} day${d === -1 ? '' : 's'}`, tone: 'danger' };
  if (d === 0) return { text: 'Due today', tone: 'danger' };
  if (d === 1) return { text: 'Due tomorrow', tone: 'warn' };
  if (d <= 7) return { text: `Due in ${d} days`, tone: 'warn' };
  return { text: `Due ${fmtDate(iso, { year: false })}`, tone: '' };
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/* ---------- defaults ---------- */
const DEFAULT_CATEGORIES = [
  { id: 'fuel', name: 'Fuel', icon: 'fuel', color: '#F97316', budget: 0 },
  { id: 'grocery', name: 'Grocery', icon: 'cart', color: '#16A34A', budget: 0 },
  { id: 'eat-friends', name: 'Eat Outs Friends', icon: 'coffee', color: '#F43F5E', budget: 0 },
  { id: 'eat-family', name: 'Eat Outs Family', icon: 'utensils', color: '#D946EF', budget: 0 },
  { id: 'clothing', name: 'Clothing', icon: 'shirt', color: '#8B5CF6', budget: 0 },
  { id: 'school', name: 'School Fees', icon: 'grad', color: '#2563EB', budget: 0 },
  { id: 'mobile', name: 'Mobile Bills', icon: 'phone', color: '#0891B2', budget: 0 },
  { id: 'utility', name: 'Utility Bills', icon: 'zap', color: '#EAB308', budget: 0 },
  { id: 'other', name: 'Other', icon: 'dots', color: '#64748B', budget: 0 },
];
const DEFAULT_METHODS = [
  { id: 'debit', name: 'Debit Card', icon: 'card', color: '#4F46E5' },
  { id: 'credit', name: 'Credit Card', icon: 'cardPlus', color: '#DB2777' },
  { id: 'cash', name: 'Cash', icon: 'banknote', color: '#16A34A' },
  { id: 'bank', name: 'Direct Bank Account', icon: 'bank', color: '#0891B2' },
];
const DEFAULT_TITLES = [
  { id: 't-petrol', name: 'Petrol', categoryId: 'fuel', methodId: '', expected: null },
  { id: 't-grocery', name: 'Monthly Grocery', categoryId: 'grocery', methodId: '', expected: null },
  { id: 't-electric', name: 'Electricity Bill', categoryId: 'utility', methodId: '', expected: null },
  { id: 't-gas', name: 'Gas Bill', categoryId: 'utility', methodId: '', expected: null },
  { id: 't-internet', name: 'Internet Bill', categoryId: 'utility', methodId: '', expected: null },
  { id: 't-mobile', name: 'Mobile Package', categoryId: 'mobile', methodId: '', expected: null },
  { id: 't-school', name: 'School Fee', categoryId: 'school', methodId: '', expected: null },
];

function freshState() {
  return {
    version: 1,
    onboarded: false,
    settings: { name: '', currency: 'Rs', theme: 'system', monthlyBudget: 0 },
    categories: structuredClone(DEFAULT_CATEGORIES),
    methods: structuredClone(DEFAULT_METHODS),
    titles: structuredClone(DEFAULT_TITLES),
    people: [],
    expenses: [],
    incomes: [],
    monthBudgets: {},
    goals: [],
    loans: [],
  };
}

/* ---------- store ---------- */
let S = load();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return freshState();
    return normalize(JSON.parse(raw));
  } catch (e) {
    console.error('Expenser: could not read saved data', e);
    return freshState();
  }
}
function normalize(d) {
  const base = freshState();
  const out = { ...base, ...d, settings: { ...base.settings, ...(d.settings || {}) } };
  for (const k of ['categories', 'methods', 'titles', 'people', 'expenses', 'incomes', 'goals', 'loans']) if (!Array.isArray(out[k])) out[k] = base[k];
  out.loans = out.loans.filter((l) => l && Number(l.amount) > 0 && l.date).map((l) => ({
    kind: 'receivable', who: '', note: '', dueDate: null, ...l,
    repayments: Array.isArray(l.repayments) ? l.repayments.filter((r) => r && Number(r.amount) > 0) : [],
  }));
  if (!out.monthBudgets || typeof out.monthBudgets !== 'object') out.monthBudgets = {};
  if (!out.categories.some((c) => c.id === 'other')) out.categories.push(structuredClone(DEFAULT_CATEGORIES.at(-1)));
  out.expenses = out.expenses.filter((e) => e && e.date).map((e) => ({
    title: '', categoryId: 'other', methodId: '', expected: null, actual: null, dueDate: null, paid: true, note: '',
    ...e,
    claim: { on: false, from: '', claimed: false, claimedAt: null, ...(e.claim || {}) },
    payable: { on: false, to: '', settled: false, settledAt: null, ...(e.payable || {}) },
  }));
  return out;
}
let saveTimer = null;
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); }
  catch (e) { console.error(e); toast('Could not save. Storage may be full.', { icon: 'alert' }); }
}
function commit() { save(); }

/* ---------- lookups ---------- */
const FALLBACK_CAT = { id: 'other', name: 'Other', icon: 'dots', color: '#64748B', budget: 0 };
const catById = (id) => S.categories.find((c) => c.id === id) || S.categories.find((c) => c.id === 'other') || FALLBACK_CAT;
const methodById = (id) => S.methods.find((m) => m.id === id) || null;
const cur = () => S.settings.currency || 'Rs';

/* ---------- money ---------- */
function money(n, { sign = false, dec = null, sym = true } = {}) {
  const v = Number(n) || 0;
  const a = Math.abs(v);
  const d = dec ?? (Math.round(a) !== a ? 2 : 0);
  const s = a.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const neg = v < 0 ? '−' : sign && v > 0 ? '+' : '';
  return `${neg}${sym ? cur() + ' ' : ''}${s}`;
}
function compact(n) {
  const a = Math.abs(n);
  if (a >= 1e7) return (n / 1e6).toFixed(0) + 'M';
  if (a >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
  if (a >= 1e4) return Math.round(n / 1e3) + 'k';
  if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(Math.round(n));
}
const pctStr = (p) => (p >= 0.995 ? Math.round(p * 100) : p >= 0.1 ? (p * 100).toFixed(1).replace(/\.0$/, '') : p > 0 ? (p * 100).toFixed(1) : '0') + '%';

/* ---------- expense queries ---------- */
const spentOf = (e) => Number(e.actual) || 0;
const claimAmt = (e) => (e.actual ?? e.expected ?? 0);
function byMonth(ym) { return S.expenses.filter((e) => e.date.startsWith(ym)); }
function inRange(from, to) { return S.expenses.filter((e) => e.date >= from && e.date <= to); }
function sortByDateDesc(list) { return [...list].sort((a, b) => (b.date.localeCompare(a.date)) || ((b.createdAt || 0) - (a.createdAt || 0))); }

function monthStats(ym) {
  const list = byMonth(ym);
  const actual = sum(list, spentOf);
  const expected = sum(list, (e) => e.expected);
  const pendingPlan = sum(list.filter((e) => e.actual == null), (e) => e.expected);
  const unpaid = list.filter((e) => !e.paid);
  const both = list.filter((e) => e.expected != null && e.actual != null);
  const variance = sum(both, (e) => e.expected - e.actual);
  return { list, actual, expected, diff: variance, variance, compared: both.length, pendingPlan, unpaid, count: list.length };
}
function budgetFor(ym) {
  const o = S.monthBudgets[ym];
  return o != null && o !== '' ? Number(o) : Number(S.settings.monthlyBudget) || 0;
}
function byCategory(list) {
  const map = new Map();
  for (const e of list) {
    const v = spentOf(e); if (!v) continue;
    const k = catById(e.categoryId).id;
    const row = map.get(k) || { cat: catById(k), amount: 0, count: 0, expected: 0 };
    row.amount += v; row.count += 1; map.set(k, row);
  }
  for (const e of list) {
    if (e.expected == null) continue;
    const k = catById(e.categoryId).id;
    const row = map.get(k) || { cat: catById(k), amount: 0, count: 0, expected: 0 };
    row.expected += Number(e.expected) || 0; map.set(k, row);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount || b.expected - a.expected);
}
function byMethod(list) {
  const map = new Map();
  for (const e of list) {
    const v = spentOf(e); if (!v) continue;
    const m = methodById(e.methodId);
    const k = m ? m.id : '_none';
    const row = map.get(k) || { method: m || { id: '_none', name: 'Not set', icon: 'dots', color: '#94A3B8' }, amount: 0, count: 0 };
    row.amount += v; row.count += 1; map.set(k, row);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount);
}
function dues() {
  return S.expenses.filter((e) => e.dueDate && !e.paid).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}
/* ---------- receivables & payables ----------
   Both hang off an expense. A receivable is one you paid that someone owes you back
   (stored as `claim`, its original name, so old data and backups keep working).
   A payable is one someone else covered, or you bought on credit, that you still owe. */
const LEDGER = {
  receivable: {
    field: 'claim', who: 'from', done: 'claimed', doneAt: 'claimedAt', route: 'receivables',
    title: 'Receivables', chip: 'Receivable', icon: 'arrowIn', color: 'var(--mint)', tone: 'mint',
    heroLabel: 'Owed to you', pendingTab: 'To receive', doneTab: 'Received', todo: 'Owed to you',
    whoLabel: 'Who owes you?', whoPh: 'Person or company, e.g. Office',
    doneT: 'Received', doneHint: 'Tick once you have the money back', doneOn: 'Money received',
    badge: (who) => `${who || 'Someone'} owes you`, doneBadge: 'Received',
    toast: (amt, who) => `Received ${amt} from ${who}`, allToast: (n) => `${n} items received`,
    emptyTitle: 'Nothing to receive', emptyText: 'When you pay for something someone owes you back, open “Add more” on the expense and pick Receivable. For money you lent, tap Add money you lent.',
    loanTitle: 'Money lent', loanAdd: 'Add money you lent', loanWho: 'Who did you lend to?', loanToast: (amt, who) => `Lent ${amt} to ${who}`,
    repaidLabel: 'Paid back to you'
  },
  payable: {
    field: 'payable', who: 'to', done: 'settled', doneAt: 'settledAt', route: 'payables',
    title: 'Payables', chip: 'Payable', icon: 'arrowOut', color: '#F97316', tone: 'warn',
    heroLabel: 'You owe', pendingTab: 'To pay', doneTab: 'Paid back', todo: 'You owe',
    whoLabel: 'Who do you owe?', whoPh: 'Person or shop, e.g. Hamza',
    doneT: 'Paid back', doneHint: 'Tick once you have paid them', doneOn: 'Paid back',
    badge: (who) => `You owe ${who || 'someone'}`, doneBadge: 'Paid back',
    toast: (amt, who) => `Paid back ${amt} to ${who}`, allToast: (n) => `${n} items paid back`,
    emptyTitle: 'Nothing to pay back', emptyText: 'When someone pays for you, or you buy on credit, open “Add more” on the expense and pick Payable. For money you borrowed, tap Add money you borrowed.',
    loanTitle: 'Money borrowed', loanAdd: 'Add money you borrowed', loanWho: 'Who did you borrow from?', loanToast: (amt, who) => `Borrowed ${amt} from ${who}`,
    repaidLabel: 'You have paid back'
  },
};
const ledgerOf = (e, kind) => e[LEDGER[kind].field];
const ledgerOn = (e, kind) => !!ledgerOf(e, kind)?.on;
const ledgerWho = (e, kind) => (ledgerOf(e, kind)?.[LEDGER[kind].who] || '').trim();
const ledgerDone = (e, kind) => !!ledgerOf(e, kind)?.[LEDGER[kind].done];
const ledgerItems = (kind) => S.expenses.filter((e) => ledgerOn(e, kind));
const ledgerPending = (kind) => ledgerItems(kind).filter((e) => !ledgerDone(e, kind));
const pendingClaims = () => ledgerPending('receivable');

/* ---------- loans ----------
   Money lent (a receivable) or borrowed (a payable) with no expense behind it, so never counted as spending.
   Repayments can come in parts; a loan is done once it is fully repaid. */
const loanRepaid = (l) => sum(l.repayments, (r) => Number(r.amount) || 0);
const loanLeft = (l) => Math.max(0, (Number(l.amount) || 0) - loanRepaid(l));
const loanDone = (l) => loanLeft(l) <= 0;
const loansOf = (kind) => S.loans.filter((l) => l.kind === kind);
const openLoans = (kind) => loansOf(kind).filter((l) => !loanDone(l));

// Still owed either way: open expense items plus what is left on open loans.
const owedCount = (kind) => ledgerPending(kind).length + openLoans(kind).length;
const owedTotal = (kind) => sum(ledgerPending(kind), claimAmt) + sum(openLoans(kind), loanLeft);
const owedPeople = (kind) => [...new Set([...ledgerPending(kind).map((e) => ledgerWho(e, kind)), ...openLoans(kind).map((l) => l.who.trim())].filter(Boolean))];
function owedWith(kind, name) {
  const n = name.trim().toLowerCase();
  return sum(ledgerPending(kind).filter((e) => ledgerWho(e, kind).toLowerCase() === n), claimAmt)
    + sum(openLoans(kind).filter((l) => l.who.trim().toLowerCase() === n), loanLeft);
}
function knownTitles() {
  const seen = new Map();
  for (const t of S.titles) seen.set(t.name.toLowerCase(), { name: t.name, saved: true, t });
  for (const e of sortByDateDesc(S.expenses)) {
    const k = (e.title || '').trim().toLowerCase();
    if (k && !seen.has(k)) seen.set(k, { name: e.title.trim(), saved: false, e });
  }
  return [...seen.values()];
}
function knownPeople() {
  const set = new Map();
  for (const p of S.people) set.set(p.name.toLowerCase(), p.name);
  for (const l of S.loans) { const n = (l.who || '').trim(); if (n && !set.has(n.toLowerCase())) set.set(n.toLowerCase(), n); }
  for (const e of S.expenses) for (const kind of ['receivable', 'payable']) {
    const n = ledgerOn(e, kind) && ledgerWho(e, kind); if (!n) continue;
    const k = n.toLowerCase(); if (!set.has(k)) set.set(k, n);
  }
  return [...set.values()];
}

/* ---------- sample data ---------- */
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function buildSampleData() {
  const st = freshState();
  st.onboarded = true;
  st.settings.monthlyBudget = 180000;
  const budgets = { fuel: 30000, grocery: 50000, 'eat-friends': 12000, 'eat-family': 20000, clothing: 15000, school: 28000, mobile: 3500, utility: 32000 };
  st.categories.forEach((c) => { c.budget = budgets[c.id] || 0; });
  st.titles = [
    { id: 't-petrol', name: 'Petrol', categoryId: 'fuel', methodId: 'credit', expected: 7000 },
    { id: 't-grocery', name: 'Monthly Grocery', categoryId: 'grocery', methodId: 'debit', expected: 30000 },
    { id: 't-veg', name: 'Vegetables & Fruits', categoryId: 'grocery', methodId: 'cash', expected: 3000 },
    { id: 't-electric', name: 'Electricity Bill', categoryId: 'utility', methodId: 'bank', expected: 18000 },
    { id: 't-gas', name: 'Gas Bill', categoryId: 'utility', methodId: 'bank', expected: 4500 },
    { id: 't-internet', name: 'Internet Bill', categoryId: 'utility', methodId: 'bank', expected: 4800 },
    { id: 't-mobile', name: 'Mobile Package', categoryId: 'mobile', methodId: 'debit', expected: 2600 },
    { id: 't-school', name: 'School Fee', categoryId: 'school', methodId: 'bank', expected: 28000 },
    { id: 't-dinner', name: 'Family Dinner', categoryId: 'eat-family', methodId: 'credit', expected: 9000 },
    { id: 't-coffee', name: 'Coffee with friends', categoryId: 'eat-friends', methodId: 'cash', expected: 2500 },
  ];
  st.people = [{ id: 'p1', name: 'Office' }, { id: 'p2', name: 'Hamza' }, { id: 'p3', name: 'Sara' }];
  st.goals = [
    { id: 'g1', name: 'Emergency Fund', target: 500000, saved: 185000, color: '#16A34A', icon: 'shield', due: '2027-06-30' },
    { id: 'g2', name: 'Family Vacation', target: 300000, saved: 92000, color: '#0EA5E9', icon: 'plane', due: '2027-03-31' },
  ];

  const rnd = mulberry32(20251102);
  const r = (a, b) => Math.round((a + rnd() * (b - a)) / 50) * 50;
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const today = todayISO();
  const nowYM = thisMonth();
  const startYM = addMonths(nowYM, -13);
  let t = Date.now() - 1e9;
  const add = (e) => {
    st.expenses.push({
      id: uid() + Math.floor(rnd() * 1e6).toString(36), createdAt: t++, note: '', dueDate: null, paid: true, expected: null, methodId: '',
      ...e, claim: { on: false, from: '', claimed: false, claimedAt: null, ...(e.claim || {}) },
      payable: { on: false, to: '', settled: false, settledAt: null, ...(e.payable || {}) },
    });
  };

  for (let ym = startYM; ym <= nowYM; ym = addMonths(ym, 1)) {
    const dim = daysInMonth(ym);
    const isNow = ym === nowYM;
    const lastDay = isNow ? Number(today.slice(8)) : dim;
    const d = (n) => `${ym}-${pad(clamp(n, 1, dim))}`;
    const day = () => d(1 + Math.floor(rnd() * lastDay));
    const month = Number(ym.slice(5));
    const summer = month >= 5 && month <= 9;

    st.incomes.push({ id: uid() + month + ym, date: d(1), source: 'Salary', amount: 250000 });
    if (month === 6 || month === 12) st.incomes.push({ id: uid() + 'b' + ym, date: d(Math.min(lastDay, 15)), source: 'Bonus', amount: 60000 });

    // Fuel
    const fuelN = 3 + Math.floor(rnd() * 3);
    for (let i = 0; i < fuelN; i++) {
      const dd = day(); const v = r(4000, 8500);
      const claimIt = rnd() < 0.22;
      add({ title: 'Petrol', categoryId: 'fuel', methodId: pick(['credit', 'credit', 'debit', 'cash']), date: dd, actual: v, expected: i === 0 ? 7000 : null,
        claim: claimIt ? { on: true, from: 'Office', claimed: ym < addMonths(nowYM, -1) || rnd() < 0.3, claimedAt: null } : undefined });
    }
    // Grocery
    if (!isNow || lastDay >= 3) add({ title: 'Monthly Grocery', categoryId: 'grocery', methodId: 'debit', date: d(Math.min(3, lastDay)), expected: 30000, actual: r(26000, 36000) });
    const vegN = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < vegN; i++) add({ title: pick(['Vegetables & Fruits', 'Milk & Bread', 'Meat & Chicken']), categoryId: 'grocery', methodId: pick(['cash', 'cash', 'debit']), date: day(), actual: r(1500, 5500) });
    // Eat outs
    const frN = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < frN; i++) {
      const split = rnd() < 0.35; const v = r(2500, 9000);
      const covered = !split && rnd() < 0.3;
      add({ title: pick(['Coffee with friends', 'Dinner with friends', 'Burger night']), categoryId: 'eat-friends', methodId: covered ? '' : pick(['cash', 'credit', 'debit']), date: day(), actual: v,
        claim: split ? { on: true, from: pick(['Hamza', 'Sara']), claimed: ym < nowYM && rnd() < 0.8 } : undefined,
        payable: covered ? { on: true, to: pick(['Hamza', 'Sara']), settled: ym < nowYM && rnd() < 0.85 } : undefined });
    }
    if (rnd() < 0.5 || isNow) add({ title: 'Groceries on credit', categoryId: 'grocery', methodId: '', date: day(), actual: r(2000, 6000), note: 'Corner shop tab',
      payable: { on: true, to: 'Ali General Store', settled: ym < nowYM } });
    const faN = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < faN; i++) add({ title: pick(['Family Dinner', 'Weekend Lunch', 'Ice cream outing']), categoryId: 'eat-family', methodId: pick(['credit', 'debit']), date: day(), expected: i === 0 ? 9000 : null, actual: r(4000, 15000) });
    // Clothing
    if (rnd() < 0.6) add({ title: pick(['Kids clothes', 'Shoes', 'Eid shopping', 'Winter jackets', 'Kurta']), categoryId: 'clothing', methodId: pick(['credit', 'debit']), date: day(), actual: r(4000, 22000) });
    // Other
    if (rnd() < 0.7) add({ title: pick(['Pharmacy', 'Car wash', 'Gift', 'Stationery', 'Haircut']), categoryId: 'other', methodId: pick(['cash', 'debit']), date: day(), actual: r(800, 6000) });

    // Bills with due dates
    const bill = (title, cat, method, exp, act, dueDay, payDay) => {
      const due = d(dueDay);
      if (isNow && due > today) {
        add({ title, categoryId: cat, methodId: method, date: d(Math.min(1, lastDay)), expected: exp, actual: null, dueDate: due, paid: false });
      } else if (isNow && due <= today && dueDay === 5) {
        add({ title, categoryId: cat, methodId: method, date: d(1), expected: exp, actual: act, dueDate: due, paid: false });
      } else {
        add({ title, categoryId: cat, methodId: method, date: d(Math.min(payDay, lastDay)), expected: exp, actual: act, dueDate: due, paid: true });
      }
    };
    bill('Internet Bill', 'utility', 'bank', 4800, 4800, 5, 4);
    bill('School Fee', 'school', 'bank', 28000, 28000, 10, 8);
    bill('Gas Bill', 'utility', 'bank', 4500, r(summer ? 1800 : 4000, summer ? 3200 : 7500), 12, 11);
    bill('Electricity Bill', 'utility', 'bank', 18000, r(summer ? 22000 : 9000, summer ? 31000 : 16000), 15, 14);
    bill('Mobile Package', 'mobile', 'debit', 2600, 2600, 20, 18);
  }
  // A planned-but-not-yet-bought item this month
  add({ title: 'Winter jackets', categoryId: 'clothing', methodId: 'credit', date: today, expected: 15000, actual: null, paid: false, note: 'Planned for the weekend' });
  // Loans with no expense behind them: one partly paid back each way, one settled
  st.loans.push(
    { id: uid() + 'l1', createdAt: t++, kind: 'receivable', who: 'Sara', amount: 20000, date: addDays(today, -40), dueDate: addDays(today, 20), note: 'For her laptop',
      repayments: [{ id: uid() + 'r1', date: addDays(today, -10), amount: 8000 }] },
    { id: uid() + 'l2', createdAt: t++, kind: 'payable', who: 'Bilal', amount: 50000, date: addDays(today, -75), dueDate: null, note: 'Car repair',
      repayments: [{ id: uid() + 'r2', date: addDays(today, -45), amount: 15000 }, { id: uid() + 'r3', date: addDays(today, -15), amount: 15000 }] },
    { id: uid() + 'l3', createdAt: t++, kind: 'receivable', who: 'Hamza', amount: 5000, date: addDays(today, -120), dueDate: null, note: '',
      repayments: [{ id: uid() + 'r4', date: addDays(today, -90), amount: 5000 }] },
  );
  return st;
}
