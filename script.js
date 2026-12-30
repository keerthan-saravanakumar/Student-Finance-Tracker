'use strict';

const form = document.getElementById('fForm');
const amount = document.getElementById('amtIn');
const category = document.getElementById('catIn');
const date = document.getElementById('dateIn');
const list = document.getElementById('finList');
const filters = document.querySelectorAll('[data-filter]');
const message = document.getElementById('message');
const undo = document.getElementById('undo');
const error = document.getElementById('storageError');
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2
});
const calendar = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
});

let transactions = [];
let filter = 'all';
let deleted = null;
let storedValue;
let readable = false;

function today() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function validRecord(record) {
  return record && Number.isSafeInteger(record.id) &&
    ['income', 'expense'].includes(record.type) &&
    typeof record.category === 'string' && Boolean(record.category.trim()) &&
    Number.isFinite(record.amount) && Number.isSafeInteger(Math.round(record.amount * 100)) &&
    typeof record.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.date) &&
    Number.isFinite(Date.parse(record.date)) && new Date(record.date).toISOString().startsWith(record.date);
}

function load() {
  try {
    const raw = localStorage.getItem('fin');
    const data = JSON.parse(raw ?? '[]');
    if (!Array.isArray(data) || !data.every(validRecord)) throw new Error('Invalid data');
    storedValue = raw;
    transactions = data;
    readable = true;
    error.textContent = '';
    notify('');
  } catch {
    readable = false;
    error.textContent = 'Could not read your transactions. Check browser storage and reload. Your saved data is protected from overwrites.';
  }
  render();
}

function save(next) {
  if (!readable) {
    error.focus();
    return false;
  }
  try {
    if (localStorage.getItem('fin') !== storedValue) {
      load();
      error.textContent = 'Transactions changed in another tab. Review the updated list and try again.';
      return false;
    }
    const raw = JSON.stringify(next);
    localStorage.setItem('fin', raw);
    storedValue = raw;
    transactions = next;
    error.textContent = '';
    render();
    return true;
  } catch {
    error.textContent = 'Could not save changes. Check browser storage space and permissions, then try again.';
    return false;
  }
}

function notify(text, removed = null) {
  message.textContent = text;
  deleted = removed;
  undo.hidden = !removed;
}

function renderTotals() {
  let income = 0;
  let expenses = 0;
  for (const item of transactions) {
    const paise = Math.round(item.amount * 100);
    if (item.type === 'income') income += paise;
    else expenses += paise;
  }
  document.getElementById('totInc').textContent = currency.format(income / 100);
  document.getElementById('totExp').textContent = currency.format(expenses / 100);
  document.getElementById('bal').textContent = currency.format((income - expenses) / 100);
  const total = Math.abs(income) + Math.abs(expenses);
  document.getElementById('incomeShare').style.width = total ? Math.abs(income) / total * 100 + '%' : '0';
  document.getElementById('expenseShare').style.width = total ? Math.abs(expenses) / total * 100 + '%' : '0';
}

function createRow(item, index) {
  const row = document.createElement('li');
  row.className = item.type;
  const icon = document.createElement('span');
  icon.className = 'direction';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = item.type === 'income' ? '↙' : '↗';
  const details = document.createElement('div');
  const title = document.createElement('strong');
  title.textContent = item.category;
  const time = document.createElement('time');
  time.dateTime = item.date;
  time.textContent = calendar.format(new Date(item.date));
  details.append(title, time);
  const value = document.createElement('strong');
  value.className = 'value';
  const signed = item.type === 'income' ? item.amount : -item.amount;
  value.textContent = (signed > 0 ? '+' : '') + currency.format(signed);
  const remove = document.createElement('button');
  remove.className = 'delete';
  remove.dataset.index = index;
  remove.setAttribute('aria-label', 'Delete ' + item.category + ' on ' + time.textContent);
  remove.title = 'Delete transaction';
  remove.textContent = '×';
  row.append(icon, details, value, remove);
  return row;
}

function render() {
  renderTotals();
  const rows = document.createDocumentFragment();
  for (let index = transactions.length - 1; index >= 0; index--) {
    const item = transactions[index];
    if (filter === 'all' || item.type === filter) rows.append(createRow(item, index));
  }
  document.getElementById('empty').textContent = rows.childElementCount ? '' :
    !readable ? '' : transactions.length ? 'No matching transactions. Try All.' :
    'No transactions yet. Add your first income or expense to get started.';
  list.replaceChildren(rows);
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
}

category.addEventListener('input', () => category.setCustomValidity(''));
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = category.value.trim();
  if (!name) {
    category.setCustomValidity('Enter a category.');
    category.reportValidity();
    return;
  }
  const type = form.elements.type.value;
  const item = {
    id: Date.now(), amount: Math.round(amount.valueAsNumber * 100) / 100,
    category: name, type, date: date.value
  };
  if (!save([...transactions, item])) return;
  if (filter !== 'all' && filter !== type) {
    filter = 'all';
    render();
  }
  amount.value = '';
  category.value = '';
  date.value = today();
  notify('Transaction added.');
  amount.focus();
});

for (const button of filters) {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    render();
  });
}

list.addEventListener('click', event => {
  const button = event.target.closest('button[data-index]');
  if (!button) return;
  const index = Number(button.dataset.index);
  const next = transactions.slice();
  const [item] = next.splice(index, 1);
  if (save(next)) {
    notify('Transaction deleted.', { item, index });
    undo.focus();
  }
});

undo.addEventListener('click', () => {
  if (!deleted) return;
  const next = transactions.slice();
  next.splice(deleted.index, 0, deleted.item);
  if (save(next)) {
    notify('Transaction restored.');
    filters[0].focus();
  }
});

window.addEventListener('storage', event => {
  if (event.key === 'fin' || event.key === null) load();
});
date.value = today();
load();
