// main.js — boot, routing and wiring.
// One job: connect the views to the store and the browser.

import { CATEGORIES, PEOPLE, load, latestMonth, addTransaction, updateTransaction, deleteTransaction, setBudget, toCSV, resetDemo, clearAll, transactionsFor, whatIfTotals, cutSaving } from './data.js';
import { dashboard, transactions, budgets, family, whatIf, insights } from './views.js';
import { money, todayStr } from './format.js';

const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const form = document.getElementById('tx-form');
const formTitle = document.getElementById('sheet-title');
const typeInputs = [...form.querySelectorAll('input[name="type"]')];
const categorySelect = form.querySelector('#f-category');
const amountInput = form.querySelector('#f-amount');
const dateInput = form.querySelector('#f-date');
const noteInput = form.querySelector('#f-note');
const personInput = form.querySelector('#f-person');
const idInput = form.querySelector('#f-id');
const formError = document.getElementById('form-error');

let currentMonth = latestMonth();
let txFilter = { type: 'all', category: 'all', person: 'all', q: '' };

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, query] = raw.split('?');
  const params = new URLSearchParams(query || '');
  const m = params.get('m');
  if (m && /^\d{4}-\d{2}$/.test(m)) currentMonth = m;
  const person = params.get('person');
  const category = params.get('category');
  const allCats = [...CATEGORIES.expense, ...CATEGORIES.income];
  return {
    route: path || '',
    person: person && PEOPLE.some((p) => p.id === person) ? person : null,
    category: category && allCats.includes(category) ? category : null,
  };
}

// Filters belong to the Transactions page: moving to another page clears
// them, so a stale search can never leak into a later visit. A ?person=
// link still applies when you arrive from a family card.
let lastRoute = null;

function render() {
  const { route, person, category } = parseHash();
  if (lastRoute !== null && route !== lastRoute) {
    // A ?person= or ?category= link (family card, house room) applies when
    // you arrive; moving to another page clears the filters.
    txFilter = { type: 'all', category: category || 'all', person: person || 'all', q: '' };
  } else if (person) {
    txFilter.person = person;
  }
  lastRoute = route;
  document.querySelectorAll('.main-nav a').forEach((a) => {
    const r = a.getAttribute('data-route');
    a.classList.toggle('active', r === route);
  });
  if (route === 'transactions') app.innerHTML = transactions(currentMonth, txFilter);
  else if (route === 'budgets') app.innerHTML = budgets(currentMonth);
  else if (route === 'family') app.innerHTML = family(currentMonth);
  else if (route === 'what-if') app.innerHTML = whatIf(currentMonth);
  else if (route === 'insights') app.innerHTML = insights(currentMonth);
  else app.innerHTML = dashboard(currentMonth);
  window.scrollTo(0, 0);
}

function fillCategories(type) {
  const keep = categorySelect.value;
  categorySelect.innerHTML = CATEGORIES[type].map((c) => `<option>${c}</option>`).join('');
  if (CATEGORIES[type].includes(keep)) categorySelect.value = keep;
}

function openSheet(editing) {
  form.reset();
  formError.textContent = '';
  if (editing) {
    formTitle.textContent = 'Edit transaction';
    idInput.value = editing.id;
    form.querySelector(`input[name="type"][value="${editing.type}"]`).checked = true;
    fillCategories(editing.type);
    categorySelect.value = editing.category;
    amountInput.value = editing.amount;
    dateInput.value = editing.date;
    noteInput.value = editing.note || '';
    personInput.value = editing.person || 'Maya';
  } else {
    formTitle.textContent = 'Add a transaction';
    idInput.value = '';
    form.querySelector('input[name="type"][value="expense"]').checked = true;
    fillCategories('expense');
    dateInput.value = todayStr();
    personInput.value = 'Maya';
  }
  sheet.hidden = false;
  amountInput.focus();
}

function closeSheet() {
  sheet.hidden = true;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const type = form.querySelector('input[name="type"]:checked').value;
  const amount = Number(amountInput.value);
  const date = dateInput.value;
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    formError.textContent = 'Pick a date for this transaction.';
    return;
  }
  if (!amount || amount <= 0) {
    formError.textContent = 'Enter an amount greater than zero.';
    return;
  }
  const data = { type, category: categorySelect.value, person: personInput.value, amount, date, note: noteInput.value };
  if (idInput.value) updateTransaction(idInput.value, data);
  else addTransaction(data);
  currentMonth = date.slice(0, 7);
  closeSheet();
  render();
});

typeInputs.forEach((input) => input.addEventListener('change', () => fillCategories(input.value)));
document.getElementById('sheet-close').addEventListener('click', closeSheet);
document.getElementById('sheet-cancel').addEventListener('click', closeSheet);
sheet.addEventListener('click', (e) => {
  if (e.target === sheet) closeSheet();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheet.hidden) closeSheet();
});

document.getElementById('add-btn').addEventListener('click', () => openSheet(null));

document.getElementById('reset-demo').addEventListener('click', () => {
  if (window.confirm('Bring back the demo household data? Your current entries will be replaced.')) {
    resetDemo();
    txFilter = { type: 'all', category: 'all', person: 'all', q: '' };
    render();
  }
});

document.getElementById('clear-all').addEventListener('click', () => {
  if (window.confirm('Delete every transaction? This clears the whole ledger.')) {
    clearAll();
    txFilter = { type: 'all', category: 'all', person: 'all', q: '' };
    render();
  }
});

// What-if simulator: recompute live from the sliders, without re-rendering
// (a re-render would reset the slider positions).
function recomputeWhatIf() {
  const root = document.getElementById('whatif');
  if (!root) return;
  const cuts = {};
  root.querySelectorAll('input[data-whatif]').forEach((el) => {
    const pctCut = Number(el.value) || 0;
    cuts[el.getAttribute('data-whatif')] = pctCut;
    const row = el.closest('.wi-row');
    const spent = Number(el.getAttribute('data-spent')) || 0;
    const saved = cutSaving(spent, pctCut);
    row.querySelector('.wi-cut').textContent = `cut by ${pctCut}%`;
    row.querySelector('.wi-save').textContent = `saves ${money(saved)} / mo`;
  });
  const t = whatIfTotals(currentMonth, cuts);
  const set = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.textContent = v;
  };
  set('wi-monthly', `${money(t.monthly)} / month`);
  set('wi-yearly', money(t.yearly));
  set('wi-newleft', money(t.newBalance));
  set('wi-rent', t.rentMonths != null ? `${t.rentMonths.toFixed(1)} months of rent` : '—');
}

// Clicks inside the rendered views: edit, delete, CSV, filters.
app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.getAttribute('data-action');
  const id = btn.getAttribute('data-id');
  if (action === 'open-add') {
    openSheet(null);
  } else if (action === 'edit') {
    const tx = transactionsFor(currentMonth).find((t) => t.id === id) ||
      load().transactions.find((t) => t.id === id);
    if (tx) openSheet(tx);
  } else if (action === 'delete') {
    if (btn.dataset.armed) {
      deleteTransaction(id);
      render();
    } else {
      btn.dataset.armed = '1';
      btn.textContent = 'Sure?';
      setTimeout(() => {
        if (btn.isConnected) {
          delete btn.dataset.armed;
          btn.textContent = 'Delete';
        }
      }, 4000);
    }
  } else if (action === 'export-csv') {
    const blob = new Blob([toCSV(currentMonth)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `hearth-ledger-${currentMonth}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } else if (action === 'clear-filters') {
    txFilter = { type: 'all', category: 'all', person: 'all', q: '' };
    render();
  } else if (action === 'wi-preset') {
    const root = document.getElementById('whatif');
    if (!root) return;
    const preset = btn.getAttribute('data-preset');
    root.querySelectorAll('input[data-whatif]').forEach((el) => {
      const cat = el.getAttribute('data-whatif');
      if (preset === 'trim') el.value = '10';
      else if (preset === 'nightin') el.value = cat === 'Dining out' || cat === 'Fun' ? '50' : '0';
    });
    recomputeWhatIf();
  } else if (action === 'wi-reset') {
    const root = document.getElementById('whatif');
    if (!root) return;
    root.querySelectorAll('input[data-whatif]').forEach((el) => {
      el.value = '0';
    });
    recomputeWhatIf();
  }
});

// Filter controls re-render on change / typing.
app.addEventListener('change', (e) => {
  const f = e.target.closest('#tx-filters');
  if (!f) return;
  txFilter = {
    type: f.type.value,
    category: f.category.value,
    person: f.person.value,
    q: f.q.value.trim(),
  };
  if (e.target.name === 'type') txFilter.category = 'all';
  render();
  const again = document.querySelector('#tx-filters input[name="q"]');
  if (again && e.target.name === 'q') again.focus();
});

app.addEventListener('input', (e) => {
  if (e.target.matches('input[data-whatif]')) {
    recomputeWhatIf();
    return;
  }
  const f = e.target.closest('#tx-filters');
  if (!f || e.target.name !== 'q') return;
  txFilter.q = e.target.value;
  const pos = e.target.selectionStart;
  render();
  const again = document.querySelector('#tx-filters input[name="q"]');
  if (again) {
    again.focus();
    again.setSelectionRange(pos, pos);
  }
});

// Budget limit edits save on change.
app.addEventListener('change', (e) => {
  const input = e.target.closest('input[data-budget-for]');
  if (!input) return;
  setBudget(input.getAttribute('data-budget-for'), input.value);
  render();
});

window.addEventListener('hashchange', render);

load();
fillCategories('expense');
render();
