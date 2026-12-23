/* Expenser — secondary pages: More, Budget, Receivables, Payables, Due dates, Goals, lists, settings */
'use strict';

function subbar(title, action = '') {
  return `<header class="subbar ${action ? 'has-action' : ''}">
    <button type="button" class="icon-btn" data-act="back" aria-label="Back">${ic('left', 24, 2.4)}</button>
    <h1>${esc(title)}</h1>${action}
  </header>`;
}
const addBtn = (act, label = 'Add') => `<button type="button" class="icon-btn" data-act="${act}" aria-label="${esc(label)}">${ic('plus', 24, 2.4)}</button>`;

/* ======================= MORE ======================= */
function renderMore() {
  const due = dues();
  const goals = S.goals;
  const ym = thisMonth();
  const budget = budgetFor(ym);
  const spent = monthStats(ym).actual;
  const themeName = { system: 'Automatic', light: 'Light', dark: 'Dark' }[S.settings.theme] || 'Automatic';
  const navRow = (to, icon, color, title, val = '') => `<a class="row" href="#/${to}">${bubble(icon, color, 'sm', 18)}<div class="row-main"><div class="row-title">${title}</div></div>${val ? `<span class="val num">${val}</span>` : ''}<span class="chev">${ic('right', 18)}</span></a>`;
  const actRow = (act, icon, color, title, sub = '', extra = '') => `<button type="button" class="row" data-act="${act}" ${extra}>${bubble(icon, color, 'sm', 18)}<div class="row-main"><div class="row-title">${title}</div>${sub ? `<div class="row-sub">${sub}</div>` : ''}</div><span class="chev">${ic('right', 18)}</span></button>`;

  return `<div class="screen">
    <header class="topbar"><div class="grow"><h1 class="page-title">More</h1></div></header>
    <div class="card profile">
      <img src="icons/favicon.svg" alt="Expenser logo" width="56" height="56">
      <div class="grow" style="flex:1;min-width:0"><div class="name">${S.settings.name ? esc(S.settings.name) : 'Expenser'}</div><div class="muted small">${S.expenses.length} expenses noted · v${APP_VERSION}</div></div>
      <button type="button" class="btn sm ghost" data-act="edit-name">${ic('edit', 15)}Name</button>
    </div>

    <div class="quick-grid mt-16">
      <a class="quick" href="#/budget">${bubble('target', 'var(--brand)', 'sm', 18)}<div><div class="t">Budget &amp; income</div><div class="s num">${budget ? `${Math.round((spent / budget) * 100)}% used` : 'Not set'}</div></div></a>
      <a class="quick" href="#/dues">${bubble('clock', 'var(--warn)', 'sm', 18)}<div><div class="t">Due dates</div><div class="s">${due.length ? `${due.length} unpaid` : 'Nothing due'}</div></div></a>
      <a class="quick" href="#/receivables">${bubble(LEDGER.receivable.icon, LEDGER.receivable.color, 'sm', 18)}<div><div class="t">Receivables</div><div class="s num">${owedCount('receivable') ? `${money(owedTotal('receivable'))} owed to you` : 'All received'}</div></div></a>
      <a class="quick" href="#/payables">${bubble(LEDGER.payable.icon, LEDGER.payable.color, 'sm', 18)}<div><div class="t">Payables</div><div class="s num">${owedCount('payable') ? `${money(owedTotal('payable'))} you owe` : 'All paid back'}</div></div></a>
      <a class="quick wide" href="#/goals">${bubble('coins', '#0EA5E9', 'sm', 18)}<div><div class="t">Savings goals</div><div class="s">${goals.length ? `${goals.length} active` : 'Start one'}</div></div></a>
    </div>

    <div class="list mt-16">
      <a class="row" href="#/barakah">${bubble('sparkles', '#0D9488', 'sm', 18)}<div class="row-main"><div class="row-title">Barakah in Rizq</div><div class="row-sub">10 points on blessing in your provision</div></div><span class="chev">${ic('right', 18)}</span></a>
    </div>

    <div class="group-label">Your lists</div>
    <div class="list">
      ${navRow('categories', 'grid', '#F97316', 'Categories', S.categories.length)}
      ${navRow('methods', 'card', '#4F46E5', 'Payment methods', S.methods.length)}
      ${navRow('titles', 'type', '#16A34A', 'Saved expense titles', S.titles.length)}
      ${navRow('people', 'users', '#DB2777', 'People', knownPeople().length)}
    </div>

    <div class="group-label">Preferences</div>
    <div class="list">
      ${actRow('pick-currency', 'banknote', '#0D9488', 'Currency', `<span class="num">${esc(cur())} · ${money(1234567)}</span>`)}
      ${actRow('pick-theme', S.settings.theme === 'dark' ? 'moon' : 'sun', '#8B5CF6', 'Appearance', themeName)}
    </div>

    <div class="group-label">Help us improve</div>
    <div class="list">
      ${actRow('suggest', 'heart', '#DB2777', 'Suggestions box', 'Tell us what works and what to improve')}
    </div>

    <div class="group-label">Your data</div>
    <div class="list">
      ${actRow('export-json', 'download', '#2563EB', 'Back up data', backupLog.saved ? `Last backup: ${fmtDate(backupLog.saved)}` : 'Save a .json file you can restore later')}
      ${actRow('import-json', 'upload', '#2563EB', 'Restore from backup')}
      ${actRow('export-csv', 'sheet', '#16A34A', 'Export expenses &amp; loans (CSV)', 'Opens in Excel or Google Sheets')}
      ${actRow('load-sample', 'sparkles', '#D946EF', 'Load sample data', 'Replaces your data with a demo')}
      ${actRow('erase-all', 'trash', '#E5484D', 'Erase all data')}
    </div>
    <p class="foot-note">Expenser keeps your data on this device only.<br>Back up regularly.</p>
  </div>`;
}

/* ======================= BUDGET & INCOME ======================= */
function renderBudget() {
  const ym = ui.budgetMonth;
  const st = monthStats(ym);
  const budget = budgetFor(ym);
  const override = S.monthBudgets[ym] != null;
  const incomes = S.incomes.filter((i) => i.date.startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date));
  const incomeTotal = sum(incomes, (i) => i.amount);
  const balance = incomeTotal - st.actual;
  const cats = byCategory(st.list);
  const catMap = Object.fromEntries(cats.map((r) => [r.cat.id, r]));
  const catBudgetTotal = sum(S.categories, (c) => c.budget);
  const p = budget ? st.actual / budget : 0;

  return `<div class="screen">
    ${subbar('Budget & income')}
    ${monthSwitch(ym, 'budget-month')}

    <section class="card pad mt-12">
      <div class="flex between">
        <div><div class="muted small" style="font-weight:700">Monthly budget${override ? ' · this month only' : ''}</div>
        <div class="num" style="font-size:26px;font-weight:800;letter-spacing:-.03em">${budget ? money(budget) : 'Not set'}</div></div>
        <span class="ring-wrap">${ring(p, { color: p > 1 ? 'var(--danger)' : p > 0.85 ? 'var(--warn)' : 'var(--mint)' })}<span class="p num">${budget ? Math.round(p * 100) + '%' : '—'}</span></span>
      </div>
      ${budget ? `<div class="kpis"><div class="kpi"><div class="k">Spent</div><div class="v num">${money(st.actual)}</div></div><div class="kpi"><div class="k">${budget - st.actual >= 0 ? 'Left' : 'Over'}</div><div class="v num ${budget - st.actual >= 0 ? 'pos' : 'neg'}">${money(Math.abs(budget - st.actual))}</div></div><div class="kpi"><div class="k">Planned</div><div class="v num">${money(st.expected)}</div></div></div>` : ''}
      <button type="button" class="btn secondary block mt-16" data-act="edit-budget">${ic('edit', 16)}${budget ? 'Change budget' : 'Set monthly budget'}</button>
      ${catBudgetTotal && budget && catBudgetTotal > budget ? `<div class="note-box mt-12">${ic('info', 16)}<span>Category budgets add up to ${money(catBudgetTotal)}, which is more than your monthly budget.</span></div>` : ''}
    </section>

    <section class="section">
      <div class="section-head"><h2 class="section-title">Income</h2><button type="button" class="link" data-act="add-income">+ Add income</button></div>
      <div class="card">
        <div class="summary" style="margin:0">
          <div><div class="k">Income</div><div class="v num pos">${money(incomeTotal)}</div></div>
          <div><div class="k">Spent</div><div class="v num">${money(st.actual)}</div></div>
          <div><div class="k">${balance >= 0 ? 'Saved' : 'Short'}</div><div class="v num ${balance >= 0 ? 'good' : 'bad'}">${money(Math.abs(balance))}</div></div>
        </div>
        ${incomes.length ? `<div style="border-top:1px solid var(--border)">${incomes.map((i) => `
          <button type="button" class="row" data-act="edit-income" data-id="${i.id}">${bubble('arrowIn', 'var(--mint)', 'sm', 18)}
            <div class="row-main"><div class="row-title">${esc(i.source || 'Income')}</div><div class="row-sub">${fmtDate(i.date)}</div></div>
            <div class="row-end"><div class="row-amt num pos">+${money(i.amount)}</div></div></button>`).join('')}</div>` : ''}
      </div>
    </section>

    <section class="section">
      <div class="section-head"><h2 class="section-title">Category budgets</h2><span class="faint tiny num">${catBudgetTotal ? money(catBudgetTotal) + ' total' : ''}</span></div>
      <div class="list">${S.categories.map((c) => {
        const r = catMap[c.id]; const spent = r ? r.amount : 0;
        return `<button type="button" class="row" data-act="edit-cat-budget" data-id="${c.id}">
          ${bubble(c.icon, c.color, 'sm', 18)}
          <div class="row-main">
            <div class="flex between"><span class="row-title">${esc(c.name)}</span><span class="small num" style="font-weight:750">${money(spent)}${c.budget ? `<span class="faint" style="font-weight:600"> / ${money(c.budget)}</span>` : ''}</span></div>
            ${c.budget ? `<div class="mt-8">${progressBar(spent, c.budget, c.color)}</div>
              <div class="bar-meta" style="margin-top:5px"><span>${spent > c.budget ? `<b class="neg">${money(spent - c.budget)} over</b>` : `${money(c.budget - spent)} left`}</span><span class="num">${Math.round((spent / c.budget) * 100)}%</span></div>`
              : `<div class="row-sub">Tap to set a budget</div>`}
          </div>
        </button>`; }).join('')}
      </div>
    </section>
  </div>`;
}

/* ======================= RECEIVABLES & PAYABLES ======================= */
// Expense items (someone paid, or you bought on credit) and loans (money lent or borrowed), side by side.
function ledgerEntries(kind) {
  return [
    ...ledgerItems(kind).map((e) => { const done = ledgerDone(e, kind); return { type: 'exp', e, at: e, who: ledgerWho(e, kind), date: e.date, done, open: done ? 0 : claimAmt(e), back: done ? claimAmt(e) : 0 }; }),
    ...loansOf(kind).map((l) => ({ type: 'loan', l, at: l, who: l.who.trim(), date: l.date, done: loanDone(l), open: loanLeft(l), back: loanRepaid(l) })),
  ];
}

function renderLedger(kind) {
  const L = LEDGER[kind];
  const entries = ledgerEntries(kind);
  const pending = entries.filter((x) => !x.done);
  const done = entries.filter((x) => x.done);
  const tab = ui.ledgerTab[kind];
  const list = tab === 'pending' ? pending : tab === 'done' ? done : entries;
  const groups = new Map();
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date) || ((b.at.createdAt || 0) - (a.at.createdAt || 0)));
  for (const x of sorted) { const k = x.who || 'Not specified'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  const colors = ['#4F46E5', '#DB2777', '#0D9488', '#F97316', '#2563EB', '#8B5CF6', '#16A34A', '#B45309'];
  const colorFor = (name) => colors[[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % colors.length];
  const people = new Set(pending.map((x) => x.who || '?')).size;
  const strike = (on) => (on ? 'text-decoration:line-through;color:var(--text-3)' : '');

  const expRow = (x) => { const e = x.e, c = catById(e.categoryId), at = ledgerOf(e, kind)[L.doneAt]; return `
    <div class="row">
      <button type="button" class="check-hit" data-act="toggle-settled" data-k="${kind}" data-id="${e.id}" aria-label="${x.done ? `Mark as not ${L.doneT.toLowerCase()}` : `Mark as ${L.doneT.toLowerCase()}`}" aria-pressed="${x.done}"><span class="check ${x.done ? 'on' : ''}">${ic('check', 16, 3)}</span></button>
      <button type="button" class="row-main" style="text-align:left" data-act="edit-expense" data-id="${e.id}">
        <div class="row-title" style="${strike(x.done)}">${esc(e.title || c.name)}</div>
        <div class="row-sub">${fmtDate(e.date)}<i class="sep-dot"></i>${esc(c.name)}${x.done && at ? `<span class="badge">${ic('check', 11, 3)}${fmtDate(at, { year: false })}</span>` : ''}</div>
      </button>
      <div class="row-end"><div class="row-amt num">${money(claimAmt(e))}</div></div>
    </div>`; };

  const loanRow = (x) => {
    const l = x.l, due = !x.done && l.dueDate ? relDue(l.dueDate) : null;
    if (due && !due.tone) due.text = `Repay by ${fmtDate(l.dueDate, { year: false })}`;
    const part = !x.done && x.back > 0;
    return `
    <div class="row">
      <button type="button" class="check-hit" data-act="repay-loan" data-id="${l.id}" aria-label="${x.done ? 'Open this loan' : 'Record a repayment'}"><span class="check ${x.done ? 'on' : ''}">${ic('check', 16, 3)}</span></button>
      <button type="button" class="row-main" style="text-align:left" data-act="edit-loan" data-id="${l.id}">
        <div class="row-title" style="${strike(x.done)}">${esc(l.note || L.loanTitle)}</div>
        <div class="row-sub"><span class="badge ${x.done ? '' : L.tone}">${ic('banknote', 11, 2.4)}Loan</span>${fmtDate(l.date)}${due ? `<span class="due-text ${due.tone}">${esc(due.text)}</span>` : ''}</div>
        ${part ? `<div class="mt-8">${progressBar(x.back, l.amount, L.color)}</div>` : ''}
      </button>
      <div class="row-end"><div class="row-amt num">${money(x.done ? l.amount : x.open)}</div>${part ? `<div class="small muted num" style="font-weight:600">of ${money(l.amount)}</div>` : ''}</div>
    </div>`;
  };

  return `<div class="screen">
    ${subbar(L.title)}
    <section class="hero ${kind === 'payable' ? 'hero-owe' : ''}" style="padding-bottom:20px">
      <span class="hero-coin"></span>
      <div class="hero-label">${L.heroLabel}</div>
      <div class="hero-amount num" style="margin-bottom:6px"><span class="cur">${esc(cur())}</span>${money(sum(pending, (x) => x.open), { sym: false })}</div>
      <div class="hero-meta" style="margin-top:0"><span>${pending.length} item${pending.length === 1 ? '' : 's'} · ${people} ${people === 1 ? 'person' : 'people'}</span><span>${L.doneTab} <b class="num">${money(sum(entries, (x) => x.back))}</b></span></div>
    </section>
    <button type="button" class="btn secondary block mt-16" data-act="add-loan" data-k="${kind}">${ic('plus', 18, 2.6)}${L.loanAdd}</button>
    <div class="seg mt-16">
      <button type="button" class="${tab === 'pending' ? 'on' : ''}" data-act="ledger-tab" data-k="${kind}" data-t="pending">${L.pendingTab} · ${pending.length}</button>
      <button type="button" class="${tab === 'done' ? 'on' : ''}" data-act="ledger-tab" data-k="${kind}" data-t="done">${L.doneTab} · ${done.length}</button>
      <button type="button" class="${tab === 'all' ? 'on' : ''}" data-act="ledger-tab" data-k="${kind}" data-t="all">All</button>
    </div>
    ${!list.length ? `<div class="card mt-16">${emptyBlock({ title: tab === 'pending' ? L.emptyTitle : 'Nothing here yet', text: L.emptyText })}</div>` : ''}
    ${[...groups.entries()].map(([who, items]) => {
      const open = items.filter((x) => !x.done);
      return `<section class="list mt-16">
        <div class="person-head">
          <span class="avatar" style="--c:${colorFor(who)}">${esc(who.slice(0, 1).toUpperCase())}</span>
          <div class="row-main"><div class="row-title">${esc(who)}</div><div class="row-sub num">${open.length ? `${money(sum(open, (x) => x.open))} open` : `All ${L.doneTab.toLowerCase()}`} · ${items.length} item${items.length === 1 ? '' : 's'}</div></div>
          ${open.length > 1 ? `<button type="button" class="btn sm secondary" data-act="settle-all" data-k="${kind}" data-who="${esc(who)}">Mark all</button>` : ''}
        </div>
        ${items.map((x) => (x.type === 'loan' ? loanRow(x) : expRow(x))).join('')}
      </section>`;
    }).join('')}
  </div>`;
}

/* ======================= DUE DATES ======================= */
function renderDues() {
  const t = todayISO();
  const all = S.expenses.filter((e) => e.dueDate);
  const open = all.filter((e) => !e.paid).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paid = all.filter((e) => e.paid).sort((a, b) => b.dueDate.localeCompare(a.dueDate)).slice(0, 40);
  const overdue = open.filter((e) => e.dueDate < t);
  const week = open.filter((e) => e.dueDate >= t && e.dueDate <= addDays(t, 7));
  const later = open.filter((e) => e.dueDate > addDays(t, 7));
  const row = (e) => { const c = catById(e.categoryId); const r = relDue(e.dueDate); return `
    <div class="row">
      ${bubble(c.icon, c.color)}
      <button type="button" class="row-main" style="text-align:left" data-act="edit-expense" data-id="${e.id}">
        <div class="row-title">${esc(e.title || c.name)}</div>
        <div class="row-sub">${e.paid ? `<span class="badge mint">${ic('check', 11, 3)}Paid</span>Due ${fmtDate(e.dueDate)}` : `<span class="badge ${r.tone}">${esc(r.text)}</span>${fmtDate(e.dueDate, { dow: true, year: false })}`}</div>
      </button>
      <div class="row-end">
        <div class="row-amt num">${money(e.actual ?? e.expected)}</div>
        ${!e.paid ? `<button type="button" class="link" data-act="mark-paid" data-id="${e.id}" style="padding:4px 0">Mark paid</button>` : ''}
      </div>
    </div>`; };
  const block = (title, items, tone = '') => items.length ? `<div class="day-head"><span class="${tone}">${title}</span><span class="num">${money(sum(items, (e) => e.actual ?? e.expected))}</span></div><div class="list">${items.map(row).join('')}</div>` : '';

  return `<div class="screen">
    ${subbar('Due dates', addBtn('new-bill', 'Add a bill'))}
    <div class="tiles" style="margin-top:4px">
      <div class="tile">${bubble('alert', 'var(--danger)', '', 17)}<div class="tile-label">Overdue</div><div class="tile-value num">${money(sum(overdue, (e) => e.actual ?? e.expected))}</div></div>
      <div class="tile">${bubble('clock', 'var(--warn)', '', 17)}<div class="tile-label">Next 7 days</div><div class="tile-value num">${money(sum(week, (e) => e.actual ?? e.expected))}</div></div>
      <div class="tile">${bubble('calendar', 'var(--brand)', '', 17)}<div class="tile-label">Later</div><div class="tile-value num">${money(sum(later, (e) => e.actual ?? e.expected))}</div></div>
    </div>
    <div class="seg mt-16">
      <button type="button" class="${ui.duesTab === 'open' ? 'on' : ''}" data-act="dues-tab" data-t="open">Unpaid · ${open.length}</button>
      <button type="button" class="${ui.duesTab === 'paid' ? 'on' : ''}" data-act="dues-tab" data-t="paid">Paid</button>
    </div>
    ${ui.duesTab === 'open'
      ? (open.length ? block('Overdue', overdue, 'neg') + block('Due in the next 7 days', week) + block('Later', later)
        : `<div class="card mt-16">${emptyBlock({ title: 'All bills are paid', text: 'Add a due date to any expense and it will show up here until you mark it paid.', actions: `<button class="btn primary" type="button" data-act="new-bill">${ic('plus', 18, 2.6)}Add a bill</button>` })}</div>`)
      : (paid.length ? `<div class="list mt-16">${paid.map(row).join('')}</div>` : `<div class="card mt-16"><div class="empty"><h3>No paid bills yet</h3></div></div>`)}
  </div>`;
}

/* ======================= GOALS ======================= */
function renderGoals() {
  const total = sum(S.goals, (g) => g.saved), target = sum(S.goals, (g) => g.target);
  return `<div class="screen">
    ${subbar('Savings goals', addBtn('add-goal', 'Add goal'))}
    ${S.goals.length ? `
      <section class="card pad">
        <div class="flex between"><div><div class="muted small" style="font-weight:700">Saved towards goals</div><div class="num" style="font-size:26px;font-weight:800;letter-spacing:-.03em">${money(total)}</div><div class="faint small num">of ${money(target)}</div></div>
        <span class="ring-wrap">${ring(target ? total / target : 0, { color: 'var(--mint)' })}<span class="p num">${target ? Math.round((total / target) * 100) : 0}%</span></span></div>
      </section>
      ${S.goals.map((g) => { const p = g.target ? g.saved / g.target : 0; const left = Math.max(0, g.target - g.saved);
        let perMonth = '';
        if (g.due && left > 0) { const m = Math.max(1, monthsInRange(todayISO(), g.due).length - 1); perMonth = `${money(Math.ceil(left / m))}/month to reach it by ${fmtDate(g.due, { year: true })}`; }
        return `<section class="card goal">
          <div class="goal-top">
            <span class="ring-wrap">${ring(p, { color: g.color })}<span class="p">${ic(g.icon || 'target', 20)}</span></span>
            <button type="button" class="row-main" style="text-align:left" data-act="edit-goal" data-id="${g.id}">
              <div class="row-title">${esc(g.name)}</div>
              <div class="row-sub num">${money(g.saved)} of ${money(g.target)} · ${Math.round(p * 100)}%</div>
            </button>
            <button type="button" class="btn sm secondary" data-act="goal-add-money" data-id="${g.id}">${ic('plus', 15, 2.6)}Add</button>
          </div>
          ${left === 0 ? `<div class="note-box mt-12" style="background:var(--mint-soft);color:var(--mint-text)">${ic('checkCircle', 16)}<span>Goal reached. Well done!</span></div>` : perMonth ? `<p class="small muted" style="margin:12px 0 0">${ic('info', 14).replace('class="ic"', 'class="ic" style="display:inline;vertical-align:-2px;margin-right:4px"')}Save <b class="num">${perMonth}</b></p>` : ''}
        </section>`; }).join('')}`
      : `<div class="card">${emptyBlock({ title: 'Save for what matters', text: 'Set a target such as an emergency fund or a holiday, and add money as you save.', actions: `<button class="btn primary" type="button" data-act="add-goal">${ic('plus', 18, 2.6)}Create a goal</button>` })}</div>`}
  </div>`;
}

/* ======================= LISTS ======================= */
function renderCategories() {
  const counts = {}; for (const e of S.expenses) { const k = catById(e.categoryId).id; counts[k] = (counts[k] || 0) + 1; }
  return `<div class="screen">
    ${subbar('Categories', addBtn('add-category', 'Add category'))}
    <p class="hint" style="margin:0 2px 12px">Tap to rename, recolour, change icon or set a budget.</p>
    <div class="list">${S.categories.map((c) => `
      <button type="button" class="row" data-act="edit-category" data-id="${c.id}">${bubble(c.icon, c.color)}
        <div class="row-main"><div class="row-title">${esc(c.name)}</div><div class="row-sub">${counts[c.id] || 0} expenses${c.budget ? ` · budget ${money(c.budget)}` : ''}</div></div>
        <span class="chev">${ic('right', 18)}</span></button>`).join('')}</div>
    <button type="button" class="dashed mt-16" data-act="add-category">${ic('plus', 18, 2.4)}New category</button>
  </div>`;
}
function renderMethods() {
  const counts = {}; for (const e of S.expenses) counts[e.methodId] = (counts[e.methodId] || 0) + 1;
  return `<div class="screen">
    ${subbar('Payment methods', addBtn('add-method', 'Add payment method'))}
    <p class="hint" style="margin:0 2px 12px">How you paid: cards, cash, bank account, wallets and more.</p>
    <div class="list">${S.methods.map((m) => `
      <button type="button" class="row" data-act="edit-method" data-id="${m.id}">${bubble(m.icon, m.color)}
        <div class="row-main"><div class="row-title">${esc(m.name)}</div><div class="row-sub">${counts[m.id] || 0} payments</div></div>
        <span class="chev">${ic('right', 18)}</span></button>`).join('') || '<div class="empty"><p>No payment methods yet.</p></div>'}</div>
    <button type="button" class="dashed mt-16" data-act="add-method">${ic('plus', 18, 2.4)}New payment method</button>
  </div>`;
}
function renderTitles() {
  return `<div class="screen">
    ${subbar('Saved titles', addBtn('add-title', 'Add title'))}
    <p class="hint" style="margin:0 2px 12px">Re-use titles for quick entry. Each can remember a category, payment method and expected amount.</p>
    <div class="list">${S.titles.map((t) => { const c = catById(t.categoryId); const m = methodById(t.methodId); return `
      <button type="button" class="row" data-act="edit-title" data-id="${t.id}">${bubble(c.icon, c.color)}
        <div class="row-main"><div class="row-title">${esc(t.name)}</div><div class="row-sub">${esc(c.name)}${m ? `<i class="sep-dot"></i>${esc(m.name)}` : ''}${t.expected != null ? `<i class="sep-dot"></i><span class="num">exp. ${money(t.expected)}</span>` : ''}</div></div>
        <span class="chev">${ic('right', 18)}</span></button>`; }).join('') || '<div class="empty"><p>No saved titles yet.</p></div>'}</div>
    <button type="button" class="dashed mt-16" data-act="add-title">${ic('plus', 18, 2.4)}New saved title</button>
  </div>`;
}
function renderPeople() {
  const names = knownPeople();
  return `<div class="screen">
    ${subbar('People', addBtn('add-person', 'Add person'))}
    <p class="hint" style="margin:0 2px 12px">People or companies who owe you, or whom you owe.</p>
    <div class="list">${names.map((n) => {
      const owesYou = owedWith('receivable', n), youOwe = owedWith('payable', n);
      const sub = [owesYou ? `Owes you ${money(owesYou)}` : '', youOwe ? `You owe ${money(youOwe)}` : ''].filter(Boolean).join(' · ') || 'All settled';
      return `<button type="button" class="row" data-act="edit-person" data-name="${esc(n)}"><span class="avatar" style="--c:var(--brand)">${esc(n.slice(0, 1).toUpperCase())}</span>
        <div class="row-main"><div class="row-title">${esc(n)}</div><div class="row-sub num">${sub}</div></div><span class="chev">${ic('right', 18)}</span></button>`; }).join('') || '<div class="empty"><p>No one yet. Add people here or while noting an expense.</p></div>'}</div>
    <button type="button" class="dashed mt-16" data-act="add-person">${ic('plus', 18, 2.4)}Add person</button>
  </div>`;
}

/* ======================= ONBOARDING ======================= */
function renderOnboarding() {
  const f = (icon, color, t, s) => `<div class="feature">${bubble(icon, color, 'sm', 18)}<div><div class="t">${t}</div><div class="s">${s}</div></div></div>`;
  return `<div class="onboard">
    <img class="logo" src="icons/favicon.svg" alt="Expenser logo" width="96" height="96">
    <h1>Expenser</h1>
    <p class="tag">Know where your money goes, month after month.</p>
    <div class="feature-list">
      ${f('table', 'var(--brand)', 'Expected vs actual', 'Plan each month, then note what you really spent')}
      ${f('pie', '#F97316', 'Category insights', 'Totals and percentages for any date range')}
      ${f('clock', 'var(--warn)', 'Due dates &amp; budgets', 'Never miss a bill, stay inside your limits')}
      ${f(LEDGER.receivable.icon, LEDGER.receivable.color, 'Receivables &amp; payables', 'Track who owes you and whom you owe')}
    </div>
    <label class="field"><span class="lbl">Your name <span class="opt">optional</span></span><input class="input" id="obName" placeholder="Your first name" autocomplete="given-name"></label>
    <div class="spacer"></div>
    <div style="display:grid;gap:10px">
      <button type="button" class="btn primary block" data-act="ob-start">Start fresh</button>
      <button type="button" class="btn ghost block" data-act="ob-sample">${ic('sparkles', 18)}Explore with sample data</button>
    </div>
  </div>`;
}
