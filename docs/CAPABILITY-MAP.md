# Capability map — Al Francis Gabriel Bolima

A short guide to verifying what this portfolio claims. Client work is confidential, so every item here is a public artifact you can open and inspect.

> Nothing on this page asks you to take a claim on faith. If a capability is not backed by something you can click, it is not listed. The tool list on the site is familiarity; this table is the evidence.

## Read in this order

| # | Artifact | What it proves | Time |
|---|---|---|---|
| 1 | [Reference architecture](https://stubborndeveloper.top/#architecture-title) on the homepage | How I structure ingestion → validation → publication → serving, and where quality checks live | 2 min |
| 2 | [Interactive ETL demo](https://stubborndeveloper.top/#pipeline-demo) | I can turn messy records into a deterministic, replayable result | 3 min |
| 3 | [Decision log](DECISIONS.md) | I can explain trade-offs, not just name tools | 4 min |
| 4 | [Standards & review checklist](STANDARDS.md) | The defaults I apply before anything reaches production | 4 min |
| 5 | [Data contract](DATA-CONTRACT.md) | Fields, types, allowed values, identity key, and owner | 2 min |
| 6 | [Repository snapshot](https://stubborndeveloper.top/stubborn-stats/) | Public code and infrastructure artifacts | 2 min |

## Capability → evidence

| Capability | Public evidence | Where to verify |
|---|---|---|
| Data ingestion design | Reference architecture (API / event / batch sources landing in raw storage) | Homepage, "Production data & AI pipeline" |
| ETL logic & normalization | Browser-side pipeline: trims, canonicalizes, parses dates and amounts | `assets/portfolio.js` → `normalizeRecord`, `parseDate`, `parseAmount` |
| Data quality gates | Rejection reasons, run log, dedupe by identity + newest date | `assets/portfolio.js` → `normalizeRecord`, run handler |
| Anomaly detection | Median/MAD modified z-score, per currency, with sample-size and zero-MAD guards | `assets/portfolio.js` → `scoreAmounts`, `median` |
| Deterministic money handling | Amounts stored as integer cents with currency in a separate field | `assets/portfolio.js` → `parseAmount`, `formatMoney` |
| Data contract | Fields, types, allowed status values, identity key, owner | [DATA-CONTRACT.md](DATA-CONTRACT.md) |
| Architecture decision records | Four ADRs with context, decision, and trade-off | [DECISIONS.md](DECISIONS.md) |
| Engineering standards | Contract-first, replayability, observability, privacy | [STANDARDS.md](STANDARDS.md) |
| Web delivery | This site: responsive, accessible, no framework, static deploy | `index.html`, `assets/site.css`, `.github/workflows/` |
| Infrastructure as code | CloudFormation EC2/Redis orchestration | [databar-redis-ec2](https://github.com/TheRealStubbornDeveloper/databar-redis-ec2) |
| Privacy tooling | Extension that masks sensitive text in an agent workflow | [pi-pii-mask](https://github.com/TheRealStubbornDeveloper/pi-pii-mask) |
| Database fundamentals (learning project) | Public practice project on database concepts — familiarity, not production evidence | [database-learning-app](https://github.com/TheRealStubbornDeveloper/database-learning-app) |

## What is deliberately not shown

- Client and employer code, schemas, dashboards, and data.
- Names, dates, and figures from confidential engagements.
- Unverified performance or savings numbers. The demo reports what it actually computes; nothing is inflated.

If a role needs a specific engagement discussed, ask — I can describe patterns and decisions without disclosing identities or data.

## Honest positioning

I am strongest in **logic, architecture, and data-flow design** — how data enters a system, how it is validated, how it is made repeatable, and how failures are surfaced. I use AI-assisted tooling in my workflow and verify every output against the checklist above. The artifacts are the proof of what I can deliver.

_Last updated: December 2026_
