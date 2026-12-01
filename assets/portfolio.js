const rawRecords = [
  { id: ' 101 ', name: 'juan  D. CRUZ', email: 'JUAN.CRUZ@Example.COM ', date: '03/14/2024', amount: '$1,250.00', status: 'active' },
  { id: '102', name: 'maria santos', email: 'maria.santos@example.com', date: '2024-03-15', amount: 'USD 980.50', status: 'ACTIVE' },
  { id: '103', name: '  ana reyes ', email: ' ana.reyes@example.com ', date: '15 Mar 2024', amount: 'PHP 2,300', status: 'act' },
  { id: '101', name: 'Juan D. Cruz', email: 'juan.cruz@example.com', date: '2024-03-16', amount: '$1,300.00', status: 'active' },
  { id: '104', name: 'Ben Chua', email: 'not-an-email', date: '2024/03/17', amount: 'N/A', status: 'pending' },
  { id: '105', name: '  LEAH  TORRES ', email: 'leah.torres@example.com', date: 'March 18, 2024', amount: '$450', status: 'paid' }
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

function normalizeRecord(raw) {
  const email = raw.email.trim().toLowerCase();
  const date = parseDate(raw.date);
  const amount = parseAmount(raw.amount);
  const status = raw.status.trim().toLowerCase();
  const id = raw.id.trim();
  const errors = [];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('invalid email');
  if (!date) errors.push('invalid date');
  if (!amount) errors.push('missing or invalid amount');
  if (errors.length) return { rejection: `Rejected record ${id}: ${errors.join('; ')}.` };
  const name = raw.name.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\b[a-z]/g, char => char.toUpperCase());
  return { row: { id, name, email, date, ...amount, status: status === 'act' ? 'active' : status } };
}

function renderCleanTable(rows) {
  const table = document.createElement('table');
  table.setAttribute('aria-label', 'Cleaned customer records');
  const header = table.createTHead().insertRow();
  for (const label of ['ID', 'Name', 'Email', 'Date', 'Amount', 'Currency', 'Status']) {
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
  }
  const output = document.querySelector('#cleanOutput');
  output.replaceChildren(table);
  output.tabIndex = 0;
  output.setAttribute('role', 'region');
  output.setAttribute('aria-label', 'Clean output table');
}

const runButton = document.querySelector('#runPipeline');
document.querySelector('#rawData code').textContent = JSON.stringify(rawRecords, null, 2);
runButton.disabled = false;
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
  renderCleanTable(rows);
  document.querySelector('#pipelineStatus').textContent = `${rows.length} clean records · ${rejections.length} rejected · ${duplicates} ${duplicates === 1 ? 'duplicate' : 'duplicates'} removed.`;
  const log = document.querySelector('#pipelineLog');
  log.replaceChildren(...[
    'Normalized names, emails, dates, amounts, and statuses.',
    ...rejections,
    'Kept the latest record for each email address.'
  ].map(text => {
    const line = document.createElement('li');
    line.textContent = text;
    return line;
  }));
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
