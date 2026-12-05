# stubborndeveloper.top

Portfolio of **Al Francis Gabriel Bolima** — Developer / Data Engineer, based in Antipolo, PH.

The site makes one argument: the proof is public, reproducible artifacts you can inspect.

## What is here

| Path | Purpose |
|---|---|
| `index.html` | Home page: reference architecture, interactive ETL demo, decision log, standards, stack, experience, repos |
| `assets/site.css` | Shared design system (light/dark sections, responsive grids, accessible controls) |
| `assets/portfolio.js` | The ETL demo: normalization, validation, dedupe, median/MAD anomaly scoring |
| `assets/img/og-card.png` | 1200×630 social preview card |
| `docs/CAPABILITY-MAP.md` | Short verification guide: capability → public evidence → where to check |
| `docs/DECISIONS.md` | Architecture Decision Records for the demo |
| `docs/DATA-CONTRACT.md` | Fields, types, allowed statuses, identity key, and owner |
| `docs/STANDARDS.md` | Engineering standards and pre-delivery review checklist |
| `stubborn-stats/` | Public GitHub snapshot dashboard |
| `weather/`, `technews/` | Small public tools using the shared CSS |
| `scripts/check_site.py` | Offline checks for internal links, fragments, assets, and required meta tags |
| `scripts/make_og_image.py` | Regenerates the social preview card (Pillow 10.1+; uses DejaVu fonts when available, falls back to Pillow's default) |
| `.github/workflows/` | GitHub Pages deploy + site validation |

Documentation stays as Markdown (single source of truth) and is linked from the site to GitHub's rendered view — GitHub Pages serves `.md` as raw text, so the repo is the better reader.

## Run locally

No build step. Either:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

or just open `index.html` directly in a browser (the GitHub snapshot fetch will gracefully fall back).

## Validate before pushing

```bash
python3 scripts/check_site.py
```

The check verifies that internal `href`/`src`/`srcset` targets exist, that fragment links point to real IDs, that IDs are unique, that GitHub/social URLs resolve to local files, and that the home page keeps its SEO/social meta tags. It runs in CI on pull requests and on pushes to `main`.

## Deploy

Pushes to `main` deploy to GitHub Pages via `.github/workflows/static.yml`. Custom domain is in `CNAME`. To preview a change without touching production, push a branch and open a pull request — validation runs automatically; deploy only happens on merge to `main`.

## Refresh the GitHub snapshot

```bash
python scripts/fetch-data.py
```

Uses an authenticated GitHub CLI token. The dashboard keeps showing the last committed snapshot when the file is stale.

## Editing guide

- Keep new claims backed by a clickable artifact. If it cannot be verified, do not claim it.
- Label demos as demonstrations with synthetic data; never publish client data.
- If a transformation rule changes, update `docs/DATA-CONTRACT.md` and `docs/DECISIONS.md` in the same commit.
- Bump the `?v=` query on `assets/site.css` / `assets/portfolio.js` after editing them to bust the CDN cache.
