/* Expenser — main tab screens: Home, Expenses, Insights */
'use strict';

const ui = {
  month: thisMonth(),
  expView: (() => { try { return localStorage.getItem('expenser.view') === 'table' ? 'table' : 'list'; } catch (_) { return 'list'; } })(),
  expFilter: 'all',
  expCat: '',
  search: '',
  showSearch: false,
  insMode: 'month',
  insMonth: thisMonth(),
  range: { preset: 'ytd', from: todayISO().slice(0, 4) + '-01-01', to: todayISO(), cats: [] },
  claimsTab: 'pending',
  budgetMonth: thisMonth(),
  duesTab: 'open',
};

/* ======================= HOME ======================= */
function renderHome() {
  const ym = thisMonth();
  const st = monthStats(ym);
  const budget = budgetFor(ym);
  const today = todayISO();
  const daysLeft = daysInMonth(ym) - Number(today.slice(8)) + 1;
  const left = budget - st.actual;
  const p = budget ? st.actual / budget : 0;
  const fill = p > 1 ? 'over' : p > 0.85 ? 'warn' : '';
  const due = dues();
  const dueTotal = sum(due, (e) => e.actual ?? e.expected);
  const overdue = due.filter((e) => e.dueDate < today).length;
  const claims = pendingClaims();
  const claimTotal = sum(claims, claimAmt);
  const cats = byCategory(st.list).filter((r) => r.amount > 0);
  const recent = sortByDateDesc(S.expenses.filter((e) => e.actual != null)).slice(0, 5);
  const name = (S.settings.name || '').trim();

  const hero = `
    <section class="hero" aria-label="This month">
      <span class="hero-coin"></span>
      <div class="hero-top"><button type="button" class="pill-glass" data-act="go" data-to="expenses" data-month="${ym}">${ic('calendar', 14, 2.4)}${monthLabel(ym)}</button></div>
      <div class="hero-label">Spent this month</div>
      <div class="hero-amount num"><span class="cur">${esc(cur())}</span>${money(st.actual, { sym: false })}</div>
      ${budget ? `
        <div class="hero-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}"><div class="hero-fill ${fill}" style="width:${clamp(p, 0, 1) * 100}%"></div></div>
        <div class="hero-meta">
          ${left >= 0 ? `<span><b class="num">${money(left)}</b> left of ${money(budget)}</span><span><b class="num">${money(Math.floor(left / daysLeft))}</b>/day</span>`
            : `<span><b class="num">${money(-left)}</b> over budget</span><span>${Math.round(p * 100)}% used</span>`}
        </div>`
        : `<button type="button" class="hero-cta" data-act="go" data-to="budget">${ic('target', 16, 2.4)}Set a monthly budget</button>`}
    </section>`;

  const tiles = `
    <div class="tiles">
      <button type="button" class="tile" data-act="go" data-to="expenses" data-month="${ym}" data-view="table">
        ${bubble('target', 'var(--brand)', '', 17)}
        <div class="tile-label">Expected</div><div class="tile-value num">${money(st.expected)}</div>
      </button>
      <button type="button" class="tile" data-act="go" data-to="dues">
        ${bubble('clock', overdue ? 'var(--danger)' : 'var(--warn)', '', 17)}
        <div class="tile-label">${due.length ? `${due.length} bill${due.length > 1 ? 's' : ''} due` : 'Bills due'}</div><div class="tile-value num">${money(dueTotal)}</div>
      </button>
      <button type="button" class="tile" data-act="go" data-to="claims">
        ${bubble('handCoins', 'var(--mint)', '', 17)}
        <div class="tile-label">To claim</div><div class="tile-value num">${money(claimTotal)}</div>
      </button>
    </div>`;

  const quick = S.titles.length ? `
    <section class="section">
      <div class="section-head"><h2 class="section-title">Quick add</h2><a class="link" href="#/titles">Edit</a></div>
      <div class="chips scroll">
        ${S.titles.map((t) => { const c = catById(t.categoryId); return `<button type="button" class="chip" style="--c:${c.color}" data-act="quick-add" data-id="${t.id}">${ic(c.icon, 16)}${esc(t.name)}</button>`; }).join('')}
        <button type="button" class="chip add" data-act="new-expense">${ic('plus', 16, 2.4)}New</button>
      </div>
    </section>` : '';

  const dueBlock = due.length ? `
    <section class="section">
      <div class="section-head"><h2 class="section-title">Upcoming &amp; overdue</h2><a class="link" href="#/dues">See all</a></div>
      <div class="list">
        ${due.slice(0, 4).map((e) => { const c = catById(e.categoryId); const r = relDue(e.dueDate); return `
          <div class="row">
            ${bubble(c.icon, c.color)}
            <button type="button" class="row-main" style="text-align:left" data-act="edit-expense" data-id="${e.id}">
              <div class="row-title">${esc(e.title || c.name)}</div>
              <div class="row-sub"><span class="badge ${r.tone}">${ic('clock', 11, 2.6)}${esc(r.text)}</span><span class="num">${money(e.actual ?? e.expected)}</span></div>
            </button>
            <button type="button" class="btn sm secondary" data-act="mark-paid" data-id="${e.id}">${ic('check', 16, 2.6)}Paid</button>
          </div>`; }).join('')}
      </div>
    </section>` : '';

  const catBlock = cats.length ? `
    <section class="section">
      <div class="section-head"><h2 class="section-title">Where it went</h2><a class="link" href="#/insights">Insights</a></div>
      <div class="card pad">
        ${stackBar(cats.map((r) => ({ amount: r.amount, color: r.cat.color })), st.actual)}
        <div class="mt-8">
          ${cats.slice(0, 4).map((r) => `
            <button type="button" class="legend-row" data-act="cat-range" data-id="${r.cat.id}">
              ${bubble(r.cat.icon, r.cat.color, 'sm', 17)}
              <div class="main">
                <div class="top"><span class="name">${esc(r.cat.name)}</span><span class="amt num">${money(r.amount)}</span></div>
                <div class="meta" style="margin-bottom:0"><span>${r.count} ${r.count === 1 ? 'entry' : 'entries'}${r.cat.budget ? ` · budget ${money(r.cat.budget)}` : ''}</span><span class="pct num">${pctStr(r.amount / st.actual)}</span></div>
              </div>
            </button>`).join('')}
        </div>
      </div>
    </section>` : '';

  const recentBlock = recent.length ? `
    <section class="section">
      <div class="section-head"><h2 class="section-title">Recent</h2><a class="link" href="#/expenses">See all</a></div>
      <div class="list">${recent.map((e) => expenseRow(e, { showDate: true })).join('')}</div>
    </section>` : '';

  const empty = !S.expenses.length ? `
    <section class="section card">${emptyBlock({
      title: 'Your first expense',
      text: 'Note what you spent, what you expected to spend, how you paid, and who owes you.',
      actions: `<button class="btn primary" type="button" data-act="new-expense">${ic('plus', 18, 2.6)}Add expense</button>
                <button class="btn ghost" type="button" data-act="load-sample">${ic('sparkles', 18)}Explore with sample data</button>`,
    })}</section>` : '';

  return `<div class="screen">
    <header class="topbar">
      <div class="brandmark grow">
        <img src="icons/favicon.svg" alt="" width="34" height="34">
        <div>
          <div class="hello">${greeting()}${name ? ',' : ''}</div>
          <div class="hello-name">${name ? esc(name) : 'Expenser'}</div>
        </div>
      </div>
      <button type="button" class="icon-btn soft" data-act="go" data-to="dues" aria-label="Bills due">${ic('bell', 20)}${due.length ? `<span class="dot">${due.length}</span>` : ''}</button>
    </header>
    ${hero}
    ${tiles}
    ${empty}
    ${dueBlock}
    ${quick}
    ${catBlock}
    ${recentBlock}
  </div>`;
}

/* ======================= EXPENSES ======================= */
const EXP_FILTERS = [
  { id: 'all', name: 'All', test: () => true },
  { id: 'unpaid', name: 'Unpaid', test: (e) => !e.paid },
  { id: 'due', name: 'Due dates', test: (e) => !!e.dueDate },
  { id: 'claim', name: 'To claim', test: (e) => e.claim?.on && !e.claim.claimed },
  { id: 'claimed', name: 'Claimed', test: (e) => e.claim?.on && e.claim.claimed },
  { id: 'planned', name: 'Planned only', test: (e) => e.actual == null },
];

function filteredMonth() {
  const st = monthStats(ui.month);
  const f = EXP_FILTERS.find((x) => x.id === ui.expFilter) || EXP_FILTERS[0];
  const q = ui.search.trim().toLowerCase();
  let list = st.list.filter(f.test);
  if (ui.expCat) list = list.filter((e) => catById(e.categoryId).id === ui.expCat);
  if (q) list = list.filter((e) => [e.title, e.note, catById(e.categoryId).name, methodById(e.methodId)?.name, e.claim?.from].join(' ').toLowerCase().includes(q));
  return { st, list };
}

function renderExpenses() {
  const { st, list } = filteredMonth();
  const budget = budgetFor(ui.month);
  const diffCls = st.diff >= 0 ? 'good' : 'bad';
  const selCat = ui.expCat ? catById(ui.expCat) : null;

  const header = `
    <header class="topbar">
      <div class="grow">
        <h1 class="page-title">Expenses</h1>
        <p class="page-sub">${st.count} ${st.count === 1 ? 'entry' : 'entries'} in ${MONTHS[Number(ui.month.slice(5)) - 1]}</p>
      </div>
      <button type="button" class="icon-btn soft" data-act="toggle-search" aria-label="Search">${ic(ui.showSearch ? 'x' : 'search', 20)}</button>
      <div class="seg icons" role="tablist" aria-label="View">
        <button type="button" class="${ui.expView === 'list' ? 'on' : ''}" data-act="exp-view" data-v="list" aria-label="List view">${ic('list', 18)}</button>
        <button type="button" class="${ui.expView === 'table' ? 'on' : ''}" data-act="exp-view" data-v="table" aria-label="Sheet view, expected and actual columns">${ic('table', 18)}</button>
      </div>
    </header>`;

  const search = ui.showSearch ? `<div class="search">${ic('search', 18)}<input class="input" type="search" placeholder="Search title, note, person…" value="${esc(ui.search)}" data-on="exp-search" autofocus></div>` : '';

  const summary = `
    <div class="card summary-card mt-12">
      <div class="summary" style="margin:0">
        <div><div class="k">Expected</div><div class="v num">${money(st.expected)}</div></div>
        <div><div class="k">Actual</div><div class="v num">${money(st.actual)}</div></div>
        <div><div class="k">${!st.compared ? 'Difference' : st.diff >= 0 ? 'Under plan' : 'Over plan'}</div><div class="v num ${st.compared ? diffCls : ''}">${st.compared ? money(Math.abs(st.diff)) : '—'}</div></div>
      </div>
      ${st.pendingPlan ? `<div class="summary-foot small muted flex" style="gap:8px;font-weight:600">${ic('clock', 15)}<span><b class="num" style="color:var(--text)">${money(st.pendingPlan)}</b> expected but not spent yet</span></div>` : ''}
      ${budget ? `<div class="summary-foot">${progressBar(st.actual, budget)}<div class="bar-meta"><span>Budget ${money(budget)}</span><span class="num">${Math.round((st.actual / budget) * 100)}% used</span></div></div>` : ''}
    </div>`;

  const counts = Object.fromEntries(EXP_FILTERS.map((f) => [f.id, st.list.filter(f.test).length]));
  const filters = `
    <div class="chips scroll mt-16" role="toolbar" aria-label="Filters">
      ${EXP_FILTERS.filter((f) => f.id === 'all' || counts[f.id]).map((f) => `<button type="button" class="chip pill ${ui.expFilter === f.id ? 'on' : ''}" data-act="exp-filter" data-f="${f.id}">${f.name}<span class="count">${counts[f.id]}</span></button>`).join('')}
      <button type="button" class="chip pill ${selCat ? 'on' : ''}" data-act="exp-cat">${selCat ? `${ic(selCat.icon, 15)}${esc(selCat.name)}${ic('x', 14, 2.6)}` : `${ic('filter', 15)}Category${ic('down', 14, 2.6)}`}</button>
    </div>`;

  const planTools = st.count ? `
    <div class="grid-2 mt-20">
      <button type="button" class="dashed" data-act="plan-month">${ic('layers', 18)}Plan from titles</button>
      <button type="button" class="dashed" data-act="export-month">${ic('download', 18)}Export CSV</button>
    </div>` : '';

  return `<div class="screen">${header}${search}<div class="mt-8">${monthSwitch(ui.month, 'exp-month')}</div>${summary}${filters}<div id="expBody">${expensesBody()}</div>${planTools}</div>`;
}

function expensesBody() {
  const { st, list } = filteredMonth();
  let body;
  if (!st.count) {
    const prev = byMonth(addMonths(ui.month, -1)).length;
    body = `<div class="card mt-16">${emptyBlock({
      title: `Nothing in ${MONTHS[Number(ui.month.slice(5)) - 1]} yet`,
      text: 'Add an expense, or plan the month ahead with expected amounts from your saved titles.',
      actions: `<button class="btn primary" type="button" data-act="new-expense">${ic('plus', 18, 2.6)}Add expense</button>
        <button class="btn secondary" type="button" data-act="plan-month">${ic('layers', 18)}Plan from saved titles</button>
        ${prev ? `<button class="btn ghost" type="button" data-act="copy-last">${ic('copy', 18)}Copy last month as plan</button>` : ''}`,
    })}</div>`;
  } else if (!list.length) {
    body = `<div class="card mt-16"><div class="empty"><h3>No matches</h3><p>Try another filter or search.</p><button class="btn ghost sm" type="button" data-act="exp-clear">Clear filters</button></div></div>`;
  } else if (ui.expView === 'table') {
    body = expenseTable(list);
  } else {
    const groups = new Map();
    for (const e of sortByDateDesc(list)) { if (!groups.has(e.date)) groups.set(e.date, []); groups.get(e.date).push(e); }
    body = [...groups.entries()].map(([d, items]) => `
      <div class="day-head"><span>${fmtDate(d, { dow: true, year: false })}</span><span class="num">${items.some((e) => e.actual != null) ? money(sum(items, spentOf)) : `<span class="faint">${money(sum(items, (e) => e.expected))} planned</span>`}</span></div>
      <div class="list">${items.map((e) => expenseRow(e)).join('')}</div>`).join('');
  }

  return body;
}

function expenseTable(list) {
  const rows = [...list].sort((a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0));
  const cell = (v) => (v == null ? '<span class="empty-cell">—</span>' : money(v, { sym: false }));
  const diffCell = (e) => {
    if (e.expected == null || e.actual == null) return '<span class="empty-cell">—</span>';
    const d = e.expected - e.actual;
    return `<span class="${d >= 0 ? 'pos' : 'neg'}">${d === 0 ? '0' : money(d, { sign: true, sym: false })}</span>`;
  };
  const tExp = sum(rows, (e) => e.expected), tAct = sum(rows, spentOf);
  const tDiff = sum(rows.filter((e) => e.expected != null && e.actual != null), (e) => e.expected - e.actual);
  return `<div class="table-wrap">
    <table class="xtable num">
      <colgroup><col style="width:40%"><col style="width:20%"><col style="width:20%"><col style="width:20%"></colgroup>
      <thead><tr><th>Item</th><th>Expected</th><th>Actual</th><th>Diff</th></tr></thead>
      <tbody>${rows.map((e) => { const c = catById(e.categoryId); return `
        <tr data-act="edit-expense" data-id="${e.id}" tabindex="0">
          <td><div class="item"><i class="cdot" style="background:${c.color}"></i><span>${esc(e.title || c.name)}</span></div></td>
          <td>${cell(e.expected)}</td><td>${cell(e.actual)}</td><td>${diffCell(e)}</td>
        </tr>`; }).join('')}
      </tbody>
      <tfoot><tr><td>Total (${esc(cur())})</td><td>${money(tExp, { sym: false })}</td><td>${money(tAct, { sym: false })}</td><td class="${tDiff >= 0 ? 'pos' : 'neg'}">${money(tDiff, { sign: true, sym: false })}</td></tr></tfoot>
    </table>
  </div>
  <p class="hint mt-8" style="margin-top:8px">Diff = expected − actual. Green is under plan, red is over.</p>`;
}

/* ======================= INSIGHTS ======================= */
const RANGE_PRESETS = [
  { id: 'month', name: 'This month' },
  { id: 'last', name: 'Last month' },
  { id: '3m', name: '3 months' },
  { id: '6m', name: '6 months' },
  { id: 'ytd', name: 'This year' },
  { id: '12m', name: '12 months' },
  { id: 'all', name: 'All time' },
];
function presetDates(id) {
  const t = todayISO(), ym = thisMonth();
  switch (id) {
    case 'month': return [monthStart(ym), t];
    case 'last': { const p = addMonths(ym, -1); return [monthStart(p), monthEnd(p)]; }
    case '3m': return [monthStart(addMonths(ym, -2)), t];
    case '6m': return [monthStart(addMonths(ym, -5)), t];
    case 'ytd': return [t.slice(0, 4) + '-01-01', t];
    case '12m': return [monthStart(addMonths(ym, -11)), t];
    case 'all': { const first = S.expenses.reduce((m, e) => (e.date < m ? e.date : m), t); return [first, t]; }
    default: return [ui.range.from, ui.range.to];
  }
}

function renderInsights() {
  const seg = `<div class="seg mt-8" role="tablist">
    <button type="button" class="${ui.insMode === 'month' ? 'on' : ''}" data-act="ins-mode" data-m="month">${ic('pie', 16)}Monthly</button>
    <button type="button" class="${ui.insMode === 'range' ? 'on' : ''}" data-act="ins-mode" data-m="range">${ic('calendar', 16)}Date range</button>
  </div>`;
  return `<div class="screen">
    <header class="topbar"><div class="grow"><h1 class="page-title">Insights</h1><p class="page-sub">See where every rupee goes</p></div></header>
    ${seg}
    ${ui.insMode === 'month' ? insightsMonth() : insightsRange()}
  </div>`;
}

function categoryLegend(rows, total, { budgets = false } = {}) {
  return rows.map((r) => {
    const p = total ? r.amount / total : 0;
    const b = budgets && r.cat.budget ? r.cat.budget : 0;
    return `<button type="button" class="legend-row" data-act="cat-range" data-id="${r.cat.id}">
      ${bubble(r.cat.icon, r.cat.color, 'sm', 17)}
      <div class="main">
        <div class="top"><span class="name">${esc(r.cat.name)}</span><span class="amt num">${money(r.amount)}</span></div>
        <div class="meta"><span>${r.count} ${r.count === 1 ? 'entry' : 'entries'}${b ? ` · ${r.amount > b ? `<b class="neg">${money(r.amount - b)} over</b>` : `${money(b - r.amount)} left`}` : ''}</span><span class="pct num">${pctStr(p)}</span></div>
        <div class="bar thin"><i style="width:${(b ? clamp(r.amount / b, 0, 1) : p) * 100}%;--c:${b && r.amount > b ? 'var(--danger)' : r.cat.color}"></i></div>
      </div>
    </button>`;
  }).join('');
}

function insightsMonth() {
  const ym = ui.insMonth;
  const st = monthStats(ym);
  const rows = byCategory(st.list);
  const spentRows = rows.filter((r) => r.amount > 0);
  const methods = byMethod(st.list);
  const prev = monthStats(addMonths(ym, -1)).actual;
  const change = prev ? (st.actual - prev) / prev : null;

  const trend = [];
  for (let i = 5; i >= 0; i--) { const m = addMonths(ym, -i); trend.push({ label: MON[Number(m.slice(5)) - 1], value: monthStats(m).actual, hi: i === 0 }); }

  if (!st.actual && !st.expected) {
    return `<div class="mt-16">${monthSwitch(ym, 'ins-month')}</div><div class="card mt-16">${emptyBlock({ title: 'No spending this month', text: 'Add expenses and your breakdown by category will appear here.' })}</div>`;
  }

  const center = `<div class="k">Spent</div><div class="v num">${money(st.actual)}</div>${change != null ? `<div class="s">${change >= 0 ? '▲' : '▼'} ${pctStr(Math.abs(change))} vs ${MON[Number(addMonths(ym, -1).slice(5)) - 1]}</div>` : ''}`;

  const evaRows = rows.filter((r) => r.expected > 0 || r.amount > 0);
  const evaMax = Math.max(1, ...evaRows.map((r) => Math.max(r.expected, r.amount)));

  return `
    <div class="mt-16">${monthSwitch(ym, 'ins-month')}</div>
    <section class="card pad mt-12">
      <div class="card-title"><span>By category</span><span class="faint tiny">${spentRows.length} categories</span></div>
      ${donut(spentRows.map((r) => ({ amount: r.amount, color: r.cat.color })), st.actual, { center })}
      ${categoryLegend(spentRows, st.actual, { budgets: true })}
    </section>

    ${evaRows.some((r) => r.expected > 0) ? `
    <section class="card pad">
      <div class="card-title"><span>Expected vs actual</span><span class="flex tiny faint" style="gap:12px"><span class="flex" style="gap:5px"><i style="width:10px;height:6px;border-radius:3px;background:color-mix(in srgb,var(--brand) 35%,transparent)"></i>Expected</span><span class="flex" style="gap:5px"><i style="width:10px;height:6px;border-radius:3px;background:var(--brand)"></i>Actual</span></span></div>
      ${evaRows.map((r) => `
        <div style="padding:8px 0">
          <div class="flex between small" style="font-weight:700;margin-bottom:6px"><span class="flex" style="gap:8px"><i class="cdot" style="width:9px;height:9px;border-radius:3px;background:${r.cat.color}"></i>${esc(r.cat.name)}</span>
            <span class="num ${r.expected && r.amount > r.expected ? 'neg' : ''}">${money(r.amount)} <span class="faint" style="font-weight:600">/ ${r.expected ? money(r.expected) : 'not planned'}</span></span></div>
          <div class="pair" style="--c:${r.cat.color}">
            <div class="bar exp"><i style="width:${(r.expected / evaMax) * 100}%"></i></div>
            <div class="bar"><i style="width:${(r.amount / evaMax) * 100}%;--c:${r.cat.color}"></i></div>
          </div>
        </div>`).join('')}
    </section>` : ''}

    ${methods.length ? `
    <section class="card pad">
      <div class="card-title"><span>Paid with</span></div>
      ${stackBar(methods.map((m) => ({ amount: m.amount, color: m.method.color })), st.actual)}
      <div class="mt-8">${methods.map((m) => `
        <div class="legend-row">
          ${bubble(m.method.icon, m.method.color, 'sm', 17)}
          <div class="main"><div class="top"><span class="name">${esc(m.method.name)}</span><span class="amt num">${money(m.amount)}</span></div>
          <div class="meta" style="margin-bottom:0"><span>${m.count} ${m.count === 1 ? 'payment' : 'payments'}</span><span class="pct num">${pctStr(m.amount / st.actual)}</span></div></div>
        </div>`).join('')}</div>
    </section>` : ''}

    <section class="card pad">
      <div class="card-title"><span>Last 6 months</span><span class="faint tiny num">avg ${money(sum(trend, (t) => t.value) / 6)}</span></div>
      ${vbars(trend)}
    </section>`;
}

function insightsRange() {
  const r = ui.range;
  const from = r.from <= r.to ? r.from : r.to;
  const to = r.from <= r.to ? r.to : r.from;
  const all = inRange(from, to).filter((e) => spentOf(e) > 0);
  const total = sum(all, spentOf);
  const sel = r.cats.length ? all.filter((e) => r.cats.includes(catById(e.categoryId).id)) : all;
  const selTotal = sum(sel, spentOf);
  const months = monthsInRange(from, to);
  const days = daysBetween(from, to) + 1;
  const rows = byCategory(sel).filter((x) => x.amount > 0);
  const methods = byMethod(sel);
  const selCats = r.cats.map(catById);
  const what = selCats.length === 1 ? esc(selCats[0].name) : selCats.length ? `${selCats.length} categories` : 'All categories';
  const share = total ? selTotal / total : 0;

  const titles = new Map();
  for (const e of sel) { const k = (e.title || catById(e.categoryId).name).trim(); const t = titles.get(k.toLowerCase()) || { name: k, amount: 0, count: 0, cat: catById(e.categoryId) }; t.amount += spentOf(e); t.count++; titles.set(k.toLowerCase(), t); }
  const topTitles = [...titles.values()].sort((a, b) => b.amount - a.amount).slice(0, 6);

  const color = selCats.length === 1 ? selCats[0].color : 'var(--brand)';
  const monthBars = months.map((m) => ({ label: months.length > 12 ? MON[Number(m.slice(5)) - 1].slice(0, 1) + "'" + m.slice(2, 4) : MON[Number(m.slice(5)) - 1], value: sum(sel.filter((e) => e.date.startsWith(m)), spentOf), color, hi: true }));

  const controls = `
    <section class="card pad mt-16">
      <div class="grid-2">
        <label class="field" style="margin:0"><span class="lbl">From</span><input class="input" type="date" value="${from}" data-on="range-from"></label>
        <label class="field" style="margin:0"><span class="lbl">To</span><input class="input" type="date" value="${to}" data-on="range-to"></label>
      </div>
      <div class="chips scroll mt-12">${RANGE_PRESETS.map((p) => `<button type="button" class="chip pill ${r.preset === p.id ? 'on' : ''}" data-act="range-preset" data-p="${p.id}">${p.name}</button>`).join('')}</div>
      <div class="lbl mt-16">Categories <span class="opt">${r.cats.length ? `${r.cats.length} selected` : 'All'}</span></div>
      <div class="chips">
        <button type="button" class="chip ${!r.cats.length ? 'on' : ''}" data-act="range-cat" data-id="">${ic('grid', 16)}All</button>
        ${S.categories.map((c) => `<button type="button" class="chip ${r.cats.includes(c.id) ? 'on' : ''}" style="--c:${c.color}" data-act="range-cat" data-id="${c.id}">${ic(c.icon, 16)}${esc(c.name)}</button>`).join('')}
      </div>
    </section>`;

  const hero = `
    <section class="range-hero mt-16">
      <div class="when">${ic('calendar', 14, 2.4)}${fmtDate(from, { ord: true })} → ${fmtDate(to, { ord: true })} · ${days} days</div>
      <div class="what">${what}</div>
      <div class="big num">${money(selTotal)}</div>
      ${r.cats.length ? `<div class="share">
          <span class="ring-wrap" style="width:46px;height:46px">${ring(share, { size: 46, stroke: 6, color: '#6BFFD8', track: 'rgba(255,255,255,.18)' })}</span>
          <span><b class="num">${pctStr(share)}</b> of all spending in this period<br><span style="opacity:.8" class="num">Total ${money(total)}</span></span>
        </div>` : ''}
      <div class="kpis">
        <div class="kpi"><div class="k">Entries</div><div class="v num">${sel.length}</div></div>
        <div class="kpi"><div class="k">Avg / month</div><div class="v num">${money(Math.round(selTotal / Math.max(1, months.length)))}</div></div>
        <div class="kpi"><div class="k">Avg / day</div><div class="v num">${money(Math.round(selTotal / Math.max(1, days)))}</div></div>
      </div>
    </section>`;

  if (!sel.length) {
    return controls + hero + `<div class="card mt-12">${emptyBlock({ title: 'No spending found', text: 'Nothing matches these dates and categories. Try widening the range.' })}</div>`;
  }

  return `${controls}${hero}
    <section class="card pad mt-12">
      <div class="card-title"><span>${r.cats.length === 1 ? 'Share of total' : 'By category'}</span><span class="faint tiny">% of all spending</span></div>
      ${r.cats.length === 1 ? '' : donut(rows.map((x) => ({ amount: x.amount, color: x.cat.color })), selTotal, { size: 180, stroke: 20, center: `<div class="k">${r.cats.length ? 'Selected' : 'Total'}</div><div class="v num" style="font-size:18px">${money(selTotal)}</div>` })}
      ${categoryLegend(rows, total)}
    </section>
    <section class="card pad">
      <div class="card-title"><span>Month by month</span><span class="faint tiny">${months.length} months</span></div>
      <div style="overflow-x:auto;margin:0 -4px;padding:0 4px"><div style="min-width:${Math.max(0, months.length * 30)}px">${vbars(monthBars, { labels: months.length <= 12 })}</div></div>
    </section>
    <section class="card pad">
      <div class="card-title"><span>Top items</span></div>
      ${topTitles.map((t) => `<div class="legend-row">${bubble(t.cat.icon, t.cat.color, 'sm', 17)}<div class="main"><div class="top"><span class="name">${esc(t.name)}</span><span class="amt num">${money(t.amount)}</span></div><div class="meta" style="margin-bottom:0"><span>${t.count}×</span><span class="pct num">${pctStr(t.amount / selTotal)}</span></div></div></div>`).join('')}
    </section>
    ${methods.length ? `<section class="card pad">
      <div class="card-title"><span>Paid with</span></div>
      ${stackBar(methods.map((m) => ({ amount: m.amount, color: m.method.color })), selTotal)}
      <div class="mt-8">${methods.map((m) => `<div class="legend-row">${bubble(m.method.icon, m.method.color, 'sm', 17)}<div class="main"><div class="top"><span class="name">${esc(m.method.name)}</span><span class="amt num">${money(m.amount)}</span></div><div class="meta" style="margin-bottom:0"><span>${m.count}×</span><span class="pct num">${pctStr(m.amount / selTotal)}</span></div></div></div>`).join('')}</div>
    </section>` : ''}`;
}
