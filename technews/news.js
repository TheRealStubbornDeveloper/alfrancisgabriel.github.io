const sources = [
  { id: 'yugatech', name: 'YugaTech', url: 'https://www.yugatech.com/feed/' },
  { id: 'noypi', name: 'NoypiGeeks', url: 'https://noypigeeks.com/feed/' },
  { id: 'technobaboy', name: 'Technobaboy', url: 'https://www.technobaboy.com/feed' }
];
const dateFormat = new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium', timeZone: 'Asia/Manila' });
const status = document.querySelector('#feedStatus');
const list = document.querySelector('#newsList');
const retry = document.querySelector('#retry');
const filters = document.querySelector('#sourceBar');
let results = [];
let activeSource = '';
let loading = false;

function articleUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

async function fetchFeed(source) {
  const url = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Feed unavailable');
  const data = await response.json();
  if (data.status !== 'ok') throw new Error('Invalid feed response');
  return (data.items || []).flatMap(item => {
    const link = articleUrl(item.link);
    if (!item.title || !link) return [];
    const date = new Date(item.pubDate || item.published || '');
    const description = (item.description || '').replace(/<[^>]*>/g, '').trim().slice(0, 220);
    return [{ title: item.title, link, date, description, source: source.name }];
  });
}

function render() {
  if (!results.length) return;
  const visible = results.filter(({ source }) => !activeSource || source.id === activeSource);
  const articles = visible.flatMap(result => result.articles).sort((a, b) => (Number(b.date) || 0) - (Number(a.date) || 0));
  const unavailable = visible.filter(result => result.failed).length;
  const count = `${articles.length} ${articles.length === 1 ? 'article' : 'articles'}`;
  status.textContent = unavailable === visible.length ? 'The selected feeds are unavailable.' : `${count}${unavailable ? ` · ${unavailable} feed unavailable` : ''}`;
  retry.hidden = unavailable === 0;
  list.replaceChildren(...articles.map(article => {
    const link = document.createElement('a');
    link.className = 'panel news-card';
    link.href = article.link;
    const meta = document.createElement('p');
    meta.className = 'tag';
    meta.textContent = Number.isFinite(+article.date) ? `${article.source} · ${dateFormat.format(article.date)}` : article.source;
    const title = document.createElement('h2');
    title.textContent = article.title;
    link.append(meta, title);
    if (article.description) {
      const description = document.createElement('p');
      description.textContent = article.description;
      link.append(description);
    }
    return link;
  }));
}

async function loadFeeds() {
  if (loading) return;
  loading = true;
  retry.disabled = true;
  if (!results.length) status.textContent = 'Loading articles…';
  results = await Promise.all(sources.map(async source => {
    try {
      return { source, articles: await fetchFeed(source), failed: false };
    } catch {
      return { source, articles: [], failed: true };
    }
  }));
  render();
  retry.disabled = false;
  loading = false;
}

for (const source of [{ id: '', name: 'All publications' }, ...sources]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button secondary';
  button.textContent = source.name;
  button.setAttribute('aria-pressed', String(source.id === activeSource));
  button.addEventListener('click', () => {
    filters.querySelector('[aria-pressed="true"]').setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    activeSource = source.id;
    render();
  });
  filters.append(button);
}

retry.addEventListener('click', loadFeeds);
loadFeeds();
setInterval(loadFeeds, 300000);
