// views.js — one render function per page of the site.
// One job: turn the store's numbers into the HTML the browser shows.

import { money, moneySigned, monthLabel, monthShort, dayLabel, prevMonth, nextMonth, pct } from './format.js';
import { CATEGORIES, CATEGORY_COLORS, PEOPLE, PERSON_COLORS, personFor, getBudgets, summary, spendingByCategory, spendingByPerson, sharedFixedCosts, transactionsFor, lastMonths, cutSaving, whatIfTotals } from './data.js';
import { monthBars, houseSVG, river } from './charts.js';

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function monthNav(ym, route = '') {
  const q = (m) => (route ? `#/${route}?m=${m}` : `#/?m=${m}`);
  return `<div class="month-nav">
    <a class="btn btn-ghost" href="${q(prevMonth(ym))}" aria-label="Previous month">&larr; ${monthShort(prevMonth(ym))}</a>
    <h2>${monthLabel(ym)}</h2>
    <a class="btn btn-ghost" href="${q(nextMonth(ym))}" aria-label="Next month">${monthShort(nextMonth(ym))} &rarr;</a>
  </div>`;
}

function budgetBar(category, spent, limit) {
  const p = limit > 0 ? Math.min(Math.round((spent / limit) * 100), 100) : 0;
  const over = spent > limit;
  const left = Math.round((limit - spent) * 100) / 100;
  return `<div class="budget-row${over ? ' over' : ''}">
    <div class="budget-head">
      <span class="dot" style="background:${CATEGORY_COLORS[category] || '#8a7b68'}"></span>
      <span class="budget-name">${esc(category)}</span>
      <span class="budget-fig">${money(spent)} <span class="muted">of ${money(limit)}</span></span>
    </div>
    <div class="bar" role="img" aria-label="${esc(category)}: ${money(spent)} of ${money(limit)}">
      <div class="bar-fill${over ? ' over' : ''}" style="width:${p}%"></div>
    </div>
    <div class="budget-foot">
      <span>${p}% used</span>
      <span>${over ? `${money(Math.abs(left))} over budget` : `${money(left)} left`}</span>
    </div>
  </div>`;
}

function txRow(t) {
  const sign = t.type === 'income' ? '+' : '−';
  const who = personFor(t);
  return `<tr>
    <td class="tx-date">${dayLabel(t.date)}</td>
    <td class="tx-note">${esc(t.note) || '<span class="muted">No note</span>'}</td>
    <td><span class="chip" style="--chip:${CATEGORY_COLORS[t.category] || '#8a7b68'}">${esc(t.category)}</span></td>
    <td><span class="who"><span class="who-dot" style="background:${PERSON_COLORS[who] || '#8a7b68'}">${esc(who[0])}</span>${esc(who)}</span></td>
    <td class="tx-amount ${t.type}">${sign}${money(t.amount)}</td>
    <td class="tx-actions">
      <button type="button" class="btn btn-small" data-action="edit" data-id="${t.id}">Edit</button>
      <button type="button" class="btn btn-small btn-danger" data-action="delete" data-id="${t.id}">Delete</button>
    </td>
  </tr>`;
}

// ---------- Dashboard ----------

export function dashboard(ym) {
  const s = summary(ym);
  const byCat = spendingByCategory(ym);
  const budgets = getBudgets();
  const recent = transactionsFor(ym).slice(0, 8);
  const topBudgets = byCat.slice(0, 5);
  const spentMap = Object.fromEntries(byCat.map((c) => [c.category, c.amount]));

  const empty = s.count === 0;
  const teaser = whatIfTotals(ym, { 'Dining out': 50 });
  return `${monthNav(ym)}
  <section class="cards" aria-label="Month summary">
    <div class="card stat"><span class="stat-label">Money in</span><span class="stat-value income">${money(s.income)}</span><span class="stat-sub">${s.count} transactions this month</span></div>
    <div class="card stat"><span class="stat-label">Money out</span><span class="stat-value expense">${money(s.spending)}</span><span class="stat-sub">across ${byCat.length} categories</span></div>
    <div class="card stat"><span class="stat-label">Left over</span><span class="stat-value ${s.balance >= 0 ? 'income' : 'expense'}">${moneySigned(s.balance)}</span><span class="stat-sub">${s.rate}% of income kept</span></div>
  </section>

  ${empty ? `<section class="card empty-state"><h3>Nothing here yet</h3><p>No transactions in ${monthLabel(ym)}. Add your first one and the summary, chart and budgets will fill in.</p><button type="button" class="btn btn-primary" data-action="open-add">+ Add a transaction</button></section>` : `
  ${teaser.monthly > 0 ? `<section class="card wi-teaser" aria-label="What if">
    <div class="card-head"><h3>What if we spent a little less?</h3><a href="#/what-if?m=${ym}">Try the simulator &rarr;</a></div>
    <p>Cut dining out in half and save <strong>${money(teaser.monthly)} a month</strong> — ${money(teaser.yearly)} over a year. Drag the sliders and see what the year would look like.</p>
  </section>` : ''}
  <section class="card house-card" aria-label="The house that spends">
    <div class="card-head"><h3>The house that spends</h3><a href="#/budgets?m=${ym}">Budgets &rarr;</a></div>
    <p class="lede">Every room is a budget. The colour rises as the money goes out — a red room is over budget. Click any room to see what it spent.</p>
    ${houseSVG(ym, spentMap, budgets, CATEGORY_COLORS)}
  </section>
  <div class="two-col">
    <section class="card" aria-label="Budgets">
      <div class="card-head"><h3>Budgets</h3><a href="#/budgets?m=${ym}">Manage &rarr;</a></div>
      ${topBudgets.map((c) => budgetBar(c.category, c.amount, budgets[c.category] ?? 0)).join('') || '<p class="muted">No spending yet this month.</p>'}
      <p class="card-note">Housing and other fixed costs are tracked on the Budgets page.</p>
    </section>
    <section class="card" aria-label="Where the money went">
      <div class="card-head"><h3>Where the money went</h3><a href="#/insights?m=${ym}">Insights &rarr;</a></div>
      <ul class="legend">
        ${byCat.slice(0, 6).map((c) => `<li><span class="dot" style="background:${CATEGORY_COLORS[c.category] || '#8a7b68'}"></span><span class="lg-name">${esc(c.category)}</span><span class="lg-val">${money(c.amount)}</span></li>`).join('')}
      </ul>
      <p class="card-note">${money(s.spending)} spent across ${byCat.length} categories in ${monthLabel(ym)}.</p>
    </section>
  </div>

  <section class="card" aria-label="Recent transactions">
    <div class="card-head"><h3>Recent transactions</h3><a href="#/transactions?m=${ym}">See all &rarr;</a></div>
    <div class="table-scroll"><table class="tx-table">
      <thead><tr><th>Date</th><th>Note</th><th>Category</th><th>Who</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${recent.map(txRow).join('')}</tbody>
    </table></div>
  </section>`}`;
}

// ---------- Transactions ----------

export function transactions(ym, filter) {
  let list = transactionsFor(ym);
  if (filter.type !== 'all') list = list.filter((t) => t.type === filter.type);
  if (filter.category !== 'all') list = list.filter((t) => t.category === filter.category);
  if (filter.person && filter.person !== 'all') list = list.filter((t) => personFor(t) === filter.person);
  if (filter.q) {
    const q = filter.q.toLowerCase();
    list = list.filter((t) => (t.note || '').toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  }
  const cats = filter.type === 'income' ? CATEGORIES.income : filter.type === 'expense' ? CATEGORIES.expense : [...CATEGORIES.expense, ...CATEGORIES.income];
  const s = summary(ym);
  return `${monthNav(ym, 'transactions')}
  <section class="card">
    <div class="card-head"><h3>Transactions — ${monthLabel(ym)}</h3>
      <div class="tx-tools">
        <button type="button" class="btn btn-small" data-action="export-csv">Download CSV</button>
        <button type="button" class="btn btn-small btn-primary" data-action="open-add">+ Add</button>
      </div>
    </div>
    <form class="filters" id="tx-filters" onsubmit="return false">
      <label>Type
        <select name="type">
          <option value="all"${filter.type === 'all' ? ' selected' : ''}>All</option>
          <option value="expense"${filter.type === 'expense' ? ' selected' : ''}>Spending</option>
          <option value="income"${filter.type === 'income' ? ' selected' : ''}>Income</option>
        </select>
      </label>
      <label>Category
        <select name="category">
          <option value="all">All categories</option>
          ${cats.map((c) => `<option${filter.category === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </label>
      <label>Who
        <select name="person">
          <option value="all">Everyone</option>
          ${PEOPLE.map((p) => `<option value="${p.id}"${filter.person === p.id ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}
        </select>
      </label>
      <label>Search
        <input type="search" name="q" placeholder="Search notes…" value="${esc(filter.q)}">
      </label>
    </form>
    <p class="muted">${list.length} of ${s.count} transactions &middot; ${money(s.income)} in, ${money(s.spending)} out</p>
    ${list.length ? `<div class="table-scroll"><table class="tx-table">
      <thead><tr><th>Date</th><th>Note</th><th>Category</th><th>Who</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${list.map(txRow).join('')}</tbody>
    </table></div>` : `<p class="empty-note">No transactions match these filters. <button type="button" class="btn btn-small" data-action="clear-filters">Clear filters</button></p>`}
  </section>`;
}

// ---------- Budgets: envelopes ----------
// Each category is a paper envelope holding that month's money. The cash
// inside drains as the household spends; an over-budget envelope is empty
// and bursting. The figures are always printed on the envelope.
function envelope(category, spent, limit) {
  const left = Math.round((limit - spent) * 100) / 100;
  const over = spent > limit;
  const fill = limit > 0 ? Math.max(0, Math.min(100, Math.round(((limit - spent) / limit) * 100))) : 0;
  const color = CATEGORY_COLORS[category] || '#8a7b68';
  const state = over ? 'Empty — bursting' : fill <= 20 ? 'Nearly empty' : fill === 100 && spent === 0 ? 'Still full' : 'On track';
  return `<div class="envelope${over ? ' over' : ''}">
    <div class="env-flap" aria-hidden="true"></div>
    ${over ? '<span class="env-stamp">Over</span>' : ''}
    <div class="env-pocket" role="img" aria-label="${esc(category)} envelope: ${money(left)} left of ${money(limit)}">
      <div class="env-cash" style="height:${fill}%;background:${over ? 'var(--red)' : color}"></div>
      <span class="env-fill-label">${fill}% full</span>
    </div>
    <p class="env-big ${over ? 'over' : ''}">${over ? `${money(Math.abs(left))} over budget` : `${money(left)} left`}</p>
    <p class="env-name"><span class="dot" style="background:${color}"></span>${esc(category)}</p>
    <p class="env-figs">${money(spent)} spent of ${money(limit)} limit</p>
    <p class="env-state">${state}</p>
    <label class="limit-edit">Monthly limit
      <span class="limit-input">$<input type="number" min="0" step="1" value="${limit}" data-budget-for="${esc(category)}" aria-label="Monthly limit for ${esc(category)}"></span>
    </label>
  </div>`;
}

export function budgets(ym) {
  const b = getBudgets();
  const byCat = spendingByCategory(ym);
  const spentMap = Object.fromEntries(byCat.map((c) => [c.category, c.amount]));
  const rows = Object.keys(b).map((cat) => {
    const spent = spentMap[cat] || 0;
    return { category: cat, spent, limit: b[cat] };
  });
  const totalLimit = rows.reduce((a, r) => a + r.limit, 0);
  const totalSpent = rows.reduce((a, r) => a + r.spent, 0);
  const overCount = rows.filter((r) => r.spent > r.limit).length;
  return `${monthNav(ym, 'budgets')}
  <section class="card">
    <div class="card-head"><h3>Monthly budgets — ${monthLabel(ym)}</h3><span class="muted">${money(totalSpent)} of ${money(totalLimit)} planned</span></div>
    <p class="lede">Every category is an envelope with its month's money inside. Spend, and the envelope empties. ${overCount ? `<strong>${overCount} categor${overCount === 1 ? 'y is' : 'ies are'} over budget this month.</strong>` : 'Nothing is over budget this month.'} Limits are saved on this device and carry to every month.</p>
    <div class="envelope-grid">
      ${rows.map((r) => envelope(r.category, r.spent, r.limit)).join('')}
    </div>
  </section>`;
}

// ---------- Family ----------

function personCard(p, ym) {
  const color = PERSON_COLORS[p.id];
  const extra =
    p.id === 'Biscuit'
      ? `<p class="person-note">Biscuit's job is to be fed, walked and loved. It costs ${money(p.spent)} a month and is worth every cent.</p>`
      : p.id === 'Maya'
        ? `<p class="person-note">Rent and bills run through Maya's account, so her total includes the fixed costs.</p>`
        : '';
  return `<article class="card person-card">
    <div class="person-head">
      <span class="avatar" style="background:${color}">${esc(p.name[0])}</span>
      <div><h3>${esc(p.name)}</h3><p class="muted">${esc(p.role)}</p></div>
    </div>
    <p class="person-spent">${money(p.spent)} <span class="muted">spent this month</span></p>
    <p class="muted">${p.count} transaction${p.count === 1 ? '' : 's'}${p.income ? ` &middot; ${money(p.income)} earned` : ''}</p>
    ${p.topCategory ? `<p>Biggest: <strong>${esc(p.topCategory)}</strong> — ${money(p.topAmount)}</p>` : '<p class="muted">No spending this month.</p>'}
    ${extra}
    <p><a href="#/transactions?m=${ym}&amp;person=${p.id}">See ${esc(p.name)}'s transactions &rarr;</a></p>
  </article>`;
}

export function family(ym) {
  const s = summary(ym);
  const people = spendingByPerson(ym);
  const fixed = sharedFixedCosts(ym);
  const segments = people
    .filter((p) => p.spent > 0)
    .map((p) => ({ ...p, share: s.spending > 0 ? Math.round((p.spent / s.spending) * 1000) / 10 : 0 }));
  return `${monthNav(ym, 'family')}
  <section class="card">
    <div class="card-head"><h3>Who spent what — ${monthLabel(ym)}</h3><span class="muted">${money(s.spending)} out, ${money(s.income)} in</span></div>
    <p class="lede">One household, five people, one pot of money. Each bar below is one person's share of this month's spending.</p>
    ${s.spending > 0 ? `
    <div class="stack-bar" role="img" aria-label="Share of spending: ${segments.map((p) => `${p.name} ${p.share}%`).join(', ')}">
      ${segments.map((p) => `<span style="width:${p.share}%;background:${PERSON_COLORS[p.id]}" title="${esc(p.name)} — ${money(p.spent)}"></span>`).join('')}
    </div>
    <ul class="stack-key">
      ${segments.map((p) => `<li><span class="dot" style="background:${PERSON_COLORS[p.id]}"></span><span class="lg-name">${esc(p.name)}</span><span class="lg-val">${money(p.spent)} · ${p.share}%</span></li>`).join('')}
    </ul>` : '<p class="muted">No spending this month yet.</p>'}
  </section>
  <div class="family-grid">
    ${people.map((p) => personCard(p, ym)).join('')}
  </div>
  <section class="card pot-card">
    <div class="card-head"><h3>The shared pot</h3></div>
    <p class="lede">What stays after everyone is the household's savings and buffer — the pot the whole family draws on.</p>
    <dl class="facts">
      <div><dt>Money in this month</dt><dd>${money(s.income)}</dd></div>
      <div><dt>Money out this month</dt><dd>${money(s.spending)}</dd></div>
      <div><dt>Shared fixed costs (rent + bills)</dt><dd>${money(fixed.total)}</dd></div>
      <div><dt>Left in the pot</dt><dd>${moneySigned(s.balance)}</dd></div>
    </dl>
  </section>`;
}

// ---------- What if ----------

export function whatIf(ym) {
  const t = whatIfTotals(ym, {});
  if (t.rows.length === 0) {
    return `${monthNav(ym, 'what-if')}
    <section class="card empty-state"><h3>Nothing to trim yet</h3><p>No spending in ${monthLabel(ym)}. Add some transactions and the simulator will show what a small cut would save.</p></section>`;
  }
  return `${monthNav(ym, 'what-if')}
  <section class="card">
    <div class="card-head"><h3>What if we spent a little less?</h3><span class="muted">Based on ${monthLabel(ym)}'s actual spending</span></div>
    <p class="lede">Drag a slider and watch the month — and the year — change. Housing is fixed (rent), so it has no slider. The numbers are computed from this month's real spending, not guesses.</p>
    <div class="wi-summary" id="wi-summary">
      <div><span class="stat-label">You'd save</span><span class="stat-value income" id="wi-monthly">${money(t.monthly)} / month</span></div>
      <div><span class="stat-label">Over a year</span><span class="stat-value income" id="wi-yearly">${money(t.yearly)}</span></div>
      <div><span class="stat-label">Left over would be</span><span class="stat-value" id="wi-newleft">${money(t.newBalance)}</span></div>
      <div><span class="stat-label">That's about</span><span class="stat-value" id="wi-rent">${t.rentMonths != null ? `${t.rentMonths.toFixed(1)} months of rent` : '—'}</span></div>
    </div>
    <div class="wi-presets">
      <button type="button" class="btn btn-small" data-action="wi-preset" data-preset="trim">Trim a little — 10% off everything</button>
      <button type="button" class="btn btn-small" data-action="wi-preset" data-preset="nightin">Big night in — 50% off Dining out &amp; Fun</button>
      <button type="button" class="btn btn-small btn-ghost" data-action="wi-reset">Reset</button>
    </div>
    <div class="wi-list" id="whatif">
      ${t.rows.map((r) => `
      <div class="wi-row">
        <div class="wi-head"><span class="dot" style="background:${CATEGORY_COLORS[r.category] || '#8a7b68'}"></span><span class="wi-name">${esc(r.category)}</span><span class="wi-spent">spends ${money(r.amount)} / month</span></div>
        <div class="wi-controls">
          <input type="range" min="0" max="100" step="5" value="0" data-whatif="${esc(r.category)}" data-spent="${r.amount}" aria-label="Cut ${esc(r.category)} by percent">
          <span class="wi-cut">cut by 0%</span>
          <span class="wi-save">saves $0.00 / mo</span>
        </div>
      </div>`).join('')}
    </div>
    <p class="card-note">Cuts are computed from this month's real spending. Nothing is saved until you actually spend less — this is the size of the prize.</p>
  </section>`;
}

// ---------- Insights ----------

export function insights(ym) {
  const months6 = lastMonths(ym, 6);
  const rows = months6.map((m) => {
    const s = summary(m);
    return { label: monthShort(m), income: s.income, spending: s.spending };
  });
  const riverData = months6.map((m) => ({ key: m, label: monthShort(m), total: summary(m).spending, byCat: spendingByCategory(m) }));
  const biggestMonth = riverData.reduce((a, b) => (b.total > a.total ? b : a), riverData[0]);
  const s = summary(ym);
  const byCat = spendingByCategory(ym);
  const top = byCat[0];
  const topEveryday = byCat.find((c) => c.category !== 'Housing') || top;
  const biggest = transactionsFor(ym).filter((t) => t.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const daysInMonth = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)), 0).getDate();
  const daily = Math.round((s.spending / daysInMonth) * 100) / 100;
  const rates = months6.map((m) => summary(m).rate);
  const avgRate = Math.round(rates.reduce((a, b) => a + b, 0) / rates.length);
  const over = byCat.filter((c) => c.amount > (getBudgets()[c.category] ?? 0));
  const tips = [];
  if (over.length) {
    const o = over.sort((a, b) => (b.amount - (getBudgets()[b.category] ?? 0)) - (a.amount - (getBudgets()[a.category] ?? 0)))[0];
    tips.push(`<strong>${esc(o.category)} is ${money(o.amount - (getBudgets()[o.category] ?? 0))} over its limit.</strong> One fewer takeout order a week usually closes a gap this size.`);
  }
  if (topEveryday) {
    tips.push(`<strong>${esc(topEveryday.category)} is your biggest everyday cost</strong> at ${money(topEveryday.amount)} this month. A weekly shop with a list, instead of several small trips, is the usual fix.`);
  }
  tips.push(`<strong>You kept ${s.rate}% of November's income.</strong> Moving what is left into savings on payday — before it can be spent — beats saving "whatever is left" at month's end.`);
  return `${monthNav(ym, 'insights')}
  <section class="card" aria-label="The money river">
    <div class="card-head"><h3>The money river — six months of spending</h3></div>
    <p class="lede">One river, six months. The wider the water, the more the household spent; each colour is a category. ${monthLabel(biggestMonth.key)} is the widest month, at ${money(biggestMonth.total)}.</p>
    ${river(riverData, CATEGORY_COLORS)}
  </section>
  <div class="two-col">
    <section class="card" aria-label="Six month trend">
      <div class="card-head"><h3>Income vs spending, last 6 months</h3></div>
      ${monthBars(rows)}
      <p class="card-note">Spending has stayed under income every month since June. The gap is what the household saves.</p>
    </section>
    <section class="card" aria-label="This month in numbers">
      <div class="card-head"><h3>This month in numbers</h3></div>
      <dl class="facts">
        <div><dt>Average day of spending</dt><dd>${money(daily)}</dd></div>
        <div><dt>Biggest single expense</dt><dd>${biggest ? `${money(biggest.amount)} — ${esc(biggest.note || biggest.category)}` : '—'}</dd></div>
        <div><dt>Top category</dt><dd>${top ? `${esc(top.category)} — ${money(top.amount)}` : '—'}</dd></div>
        <div><dt>Income kept, 6-month average</dt><dd>${avgRate}%</dd></div>
      </dl>
    </section>
  </div>
  <section class="card" aria-label="What to do next">
    <div class="card-head"><h3>What to do next</h3></div>
    <ul class="tips">${tips.map((t) => `<li>${t}</li>`).join('')}</ul>
  </section>`;
}
