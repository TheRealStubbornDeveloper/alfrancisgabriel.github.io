const account = 'TheRealStubbornDeveloper';
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function loadJson(url, cache = 'default') {
  const response = await fetch(url, { cache, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  return response.json();
}

function metric(label, value) {
  const card = element('div', undefined, 'panel metric');
  card.append(element('dt', label), element('dd', value));
  return card;
}

function renderBars(list, entries) {
  if (!entries.length) {
    list.append(element('li', 'No data available.'));
    return;
  }
  for (const { label, width, value } of entries) {
    const line = element('li');
    const track = element('span', undefined, 'bar-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = element('span', undefined, 'bar-fill');
    fill.style.width = `${Math.max(0, Math.min(width, 100))}%`;
    track.append(fill);
    line.append(element('span', label), track, element('span', value));
    list.append(line);
  }
}

function repositoryDetail(repo) {
  const detail = element('details', undefined, 'repo-detail');
  const summary = element('summary', repo.name);
  summary.append(element('small', [repo.language, `${repo.stars} ${repo.stars === 1 ? 'star' : 'stars'}`, `${repo.forks} ${repo.forks === 1 ? 'fork' : 'forks'}`].filter(Boolean).join(' · ')));
  const body = element('div', undefined, 'repo-detail-body');
  const link = element('a', 'View on GitHub ↗');
  const name = encodeURIComponent(repo.name);
  link.href = `https://github.com/${account}/${name}`;
  const updated = repo.updated_at ? `Updated ${dateFormat.format(new Date(repo.updated_at))} · ` : '';
  const metadata = element('p', updated);
  metadata.append(link);
  const languageStatus = element('p', 'Loading repository languages…');
  languageStatus.setAttribute('role', 'status');
  body.append(element('p', repo.description || 'No description provided.'), metadata, languageStatus);
  detail.append(summary, body);

  detail.addEventListener('toggle', async function loadLanguages() {
    if (!detail.open) return;
    detail.removeEventListener('toggle', loadLanguages);
    try {
      const raw = await loadJson(`https://api.github.com/repos/${account}/${name}/languages`);
      const languages = Object.entries(raw).sort((a, b) => b[1] - a[1]);
      const total = languages.reduce((sum, [, bytes]) => sum + bytes, 0);
      if (!total) {
        languageStatus.textContent = 'GitHub has no language data for this repository.';
        return;
      }
      const bars = element('ul', undefined, 'bar-list');
      renderBars(bars, languages.map(([label, bytes]) => ({ label, width: bytes / total * 100, value: `${(bytes / total * 100).toFixed(1)}%` })));
      languageStatus.textContent = 'Repository languages';
      body.append(bars);
    } catch {
      languageStatus.textContent = 'Repository languages are temporarily unavailable.';
    }
  });
  return detail;
}

async function init() {
  const status = document.querySelector('#snapshotStatus');
  try {
    const [summary, repos, languages] = await Promise.all([
      loadJson('data/summary.json', 'no-cache'),
      loadJson('data/repos.json', 'no-cache'),
      loadJson('data/languages.json', 'no-cache')
    ]);
    const metrics = document.querySelector('#summaryGrid');
    metrics.append(
      metric('Repositories', summary.total_repos),
      metric('Stars', summary.total_stars),
      metric('Forks', summary.total_forks),
      metric('Primary languages', summary.languages_used),
      metric('Largest language by bytes', languages[0]?.name || '—'),
      metric('Repository size', `${summary.total_size_mb} MB`)
    );
    renderBars(document.querySelector('#languages'), languages.map(lang => ({ label: lang.name, width: lang.pct, value: `${lang.pct}%` })));
    const maxStars = Math.max(1, ...repos.map(repo => repo.stars));
    renderBars(document.querySelector('#stars'), repos.slice(0, 15).map(repo => ({ label: repo.name, width: repo.stars / maxStars * 100, value: repo.stars })));
    const list = document.querySelector('#repoList');
    list.append(...repos.map(repositoryDetail));
    if (!repos.length) list.append(element('p', 'No repositories in this snapshot.', 'tool-panel'));
    status.textContent = `Snapshot from ${dateFormat.format(new Date(summary.updated_at))}`;
    for (const panel of [metrics, document.querySelector('#charts'), document.querySelector('#repositories')]) panel.hidden = false;
  } catch {
    status.textContent = 'The repository snapshot is temporarily unavailable.';
  }
}

init();
