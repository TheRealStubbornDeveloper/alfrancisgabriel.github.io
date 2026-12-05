const rawRecords = [
  { id: ' 101 ', name: 'juan  D. CRUZ', email: 'JUAN.CRUZ@Example.COM ', date: '03/14/2024', amount: '$1,250.00', status: 'active' },
  { id: '102', name: 'maria santos', email: 'maria.santos@example.com', date: '2024-03-15', amount: 'USD 980.50', status: 'ACTIVE' },
  { id: '103', name: '  ana reyes ', email: ' ana.reyes@example.com ', date: '15 Mar 2024', amount: 'PHP 2,300', status: 'act' },
  { id: '101', name: 'Juan D. Cruz', email: 'juan.cruz@example.com', date: '2024-03-16', amount: '$1,300.00', status: 'active' },
  { id: '104', name: 'Ben Chua', email: 'not-an-email', date: '2024/03/17', amount: 'N/A', status: 'pending' },
  { id: '105', name: '  LEAH  TORRES ', email: 'leah.torres@example.com', date: 'March 18, 2024', amount: '$450', status: 'paid' },
  { id: '106', name: 'paolo villanueva', email: 'paolo.v@example.com', date: '03/19/2024', amount: 'USD 1,100.00', status: 'PAID' },
  { id: '107', name: ' rina lim ', email: 'RINA.LIM@example.com', date: '20 Mar 2024', amount: '$1,210.00', status: 'paid' },
  { id: '108', name: 'marco tan', email: 'marco.tan@example.com', date: '2024-03-21', amount: '$7,450.00', status: 'active' }
];

const months = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const pad = value => String(value).padStart(2, '0');

function parseDate(value) {
  const text = value.trim();
  let year, month, day, monthName;
  let match = text.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (match) {
    [, year, month, day] = match;
  } else if ((match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) {
    [, month, day, year] = match;
  } else {
    const dayFirst = text.match(/^(\d{1,2}) ([a-z]{3,9}) (\d{4})$/i);
    const monthFirst = text.match(/^([a-z]{3,9}) (\d{1,2}), (\d{4})$/i);
    if (dayFirst) [, day, monthName, year] = dayFirst;
    else if (monthFirst) [, monthName, day, year] = monthFirst;
    else return null;
    const name = monthName.toLowerCase();
    month = months.findIndex(full => name === full || name === full.slice(0, 3)) + 1;
  }
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  const parsed = new Date(`${iso}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso ? iso : null;
}

function parseAmount(value) {
  const match = value.trim().match(/^(\$|USD |PHP )(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{2}))?$/);
  if (!match) return null;
  const [, currency, whole, fraction = '00'] = match;
  const cents = Number(whole.replaceAll(',', '') + fraction);
  return Number.isSafeInteger(cents) ? { cents, currency: currency.trim() === 'PHP' ? 'PHP' : 'USD' } : null;
}

// Data contract: docs/DATA-CONTRACT.md. Status aliases are the only accepted shortcuts.
const STATUS_ALIASES = { act: 'active' };
const ALLOWED_STATUSES = new Set(['active', 'pending', 'paid']);

function normalizeRecord(raw) {
  const email = raw.email.trim().toLowerCase();
  const name = raw.name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\b[a-z]/g, char => char.toUpperCase());
  const date = parseDate(raw.date);
  const amount = parseAmount(raw.amount);
  const statusInput = raw.status.trim().toLowerCase();
  const status = STATUS_ALIASES[statusInput] ?? statusInput;
  const id = raw.id.trim();
  const errors = [];
  if (!name) errors.push('missing name');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('invalid email');
  if (!date) errors.push('invalid date');
  if (!amount) errors.push('missing or invalid amount');
  if (!ALLOWED_STATUSES.has(status)) errors.push(`unsupported status '${statusInput}'`);
  if (errors.length) return { rejection: `Rejected record ${id}: ${errors.join('; ')}.` };
  return { row: { id, name, email, date, ...amount, status } };
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function scoreAmounts(rows) {
  const byCurrency = new Map();
  for (const row of rows) {
    if (!byCurrency.has(row.currency)) byCurrency.set(row.currency, []);
    byCurrency.get(row.currency).push(row);
  }
  const scores = new Map();
  const baselines = [];
  for (const [currency, group] of byCurrency) {
    if (group.length < 5) {
      baselines.push(`${currency} · ${group.length} ${group.length === 1 ? 'record' : 'records'} · at least 5 required to score`);
      continue;
    }
    const center = median(group.map(row => row.cents));
    const deviations = group.map(row => Math.abs(row.cents - center));
    const spread = median(deviations);
    if (spread === 0) {
      baselines.push(`${currency} · median absolute deviation is zero · no scores`);
      continue;
    }
    baselines.push(`${currency} · ${group.length} records · median ${formatMoney(center, currency)}`);
    group.forEach((row, index) => scores.set(row, 0.6745 * deviations[index] / spread));
  }
  return { scores, baselines };
}

function formatMoney(cents, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code' }).format(cents / 100);
}

function renderList(list, items) {
  list.replaceChildren(...items.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}

function renderCleanTable(rows, scores, flagged) {
  const table = document.createElement('table');
  table.setAttribute('aria-label', 'Cleaned transaction records');
  const header = table.createTHead().insertRow();
  for (const label of ['ID', 'Name', 'Email', 'Date', 'Amount', 'Currency', 'Status', 'Quality check']) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = label;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const row of rows) {
    const amount = `${Math.floor(row.cents / 100)}.${pad(row.cents % 100)}`;
    const values = [row.id, row.name, row.email, row.date, amount, row.currency, row.status];
    const line = body.insertRow();
    for (const value of values) line.insertCell().textContent = value;
    const score = scores.get(row);
    const isFlagged = flagged.has(row);
    const badge = document.createElement('span');
    badge.className = 'quality-label';
    if (isFlagged) line.dataset.review = 'flagged';
    badge.textContent = score === undefined ? 'Not scored' : `${isFlagged ? 'Review' : 'No flag'} · ${score.toFixed(2)}`;
    line.insertCell().append(badge);
  }
  const output = document.querySelector('#cleanOutput');
  output.replaceChildren(table);
  output.tabIndex = 0;
  output.setAttribute('role', 'region');
  output.setAttribute('aria-label', 'Clean output table');
}

const runButton = document.querySelector('#runPipeline');
const thresholdControl = document.querySelector('#anomalyThreshold');
let batch;

function showScoredBatch() {
  const { rows, scores, baselines } = batch;
  const threshold = Number(thresholdControl.value);
  const flagged = new Map([...scores].filter(([, score]) => score > threshold).sort((a, b) => b[1] - a[1]));
  renderCleanTable(rows, scores, flagged);
  const unscored = rows.length - scores.size;
  document.querySelector('#anomalyStatus').textContent = `${flagged.size} flagged · ${scores.size} scored · ${unscored} not scored`;
  renderList(document.querySelector('#reviewList'), [...flagged].map(([row, score]) => (
    `#${row.id} · ${row.name} · ${formatMoney(row.cents, row.currency)} · score ${score.toFixed(2)}`
  )));
  renderList(document.querySelector('#anomalyBaselines'), baselines);
}

document.querySelector('#rawData code').textContent = JSON.stringify(rawRecords, null, 2);
document.querySelector('#sampleDescription').textContent = `${rawRecords.length} synthetic transaction records · runs in your browser`;
runButton.disabled = false;
thresholdControl.addEventListener('change', showScoredBatch);
runButton.addEventListener('click', () => {
  const results = rawRecords.map(normalizeRecord);
  const accepted = results.flatMap(result => result.row ? [result.row] : []);
  const rejections = results.flatMap(result => result.rejection ? [result.rejection] : []);
  const latestByEmail = new Map();
  for (const row of accepted) {
    const earlier = latestByEmail.get(row.email);
    if (!earlier || row.date > earlier.date) latestByEmail.set(row.email, row);
  }
  const rows = [...latestByEmail.values()].sort((a, b) => a.date.localeCompare(b.date));
  const duplicates = accepted.length - rows.length;
  batch = { rows, ...scoreAmounts(rows) };
  thresholdControl.disabled = false;
  showScoredBatch();
  document.querySelector('#pipelineStatus').textContent = `${rows.length} clean records · ${rejections.length} rejected · ${duplicates} ${duplicates === 1 ? 'duplicate' : 'duplicates'} removed.`;
  const log = document.querySelector('#pipelineLog');
  renderList(log, [
    'Normalized names, emails, dates, amounts, and statuses.',
    ...rejections,
    'Kept the latest record for each email address, then scored unusual amounts.'
  ]);
  log.hidden = false;
});

fetch('stubborn-stats/data/summary.json', { cache: 'no-cache' })
  .then(response => {
    if (!response.ok) throw new Error('Snapshot unavailable');
    return response.json();
  })
  .then(summary => {
    const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(summary.updated_at));
    document.querySelector('#snapshot').textContent = `${summary.total_repos} repositories in the public snapshot · ${date}`;
  })
  .catch(() => {}); // Keep the static dashboard description when the snapshot is unavailable.
