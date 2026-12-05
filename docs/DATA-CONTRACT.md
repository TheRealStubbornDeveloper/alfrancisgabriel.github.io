# Data contract — synthetic transaction demo

This is the contract the public demo implements. It exists so the transformation rules are reviewable before you read any code. The implementation is in [`assets/portfolio.js`](../assets/portfolio.js), with the status rules at [lines 47–48](../assets/portfolio.js#L47-L48) and validation at [lines 50–66](../assets/portfolio.js#L50-L66).

**Owner:** Al Francis Gabriel Bolima (public demonstration, synthetic data only).
**Version:** 2026-12-05.
**Scope:** one batch of transaction-like records; no client data.

## Fields

| Field | Type | Required | Rule |
|---|---|---|---|
| `id` | string | yes | Trimmed; display label and rejection reference, not the identity key |
| `name` | string | yes | Trimmed, whitespace collapsed, title-cased; empty is rejected |
| `email` | string | yes | Trimmed, lowercased; must match `^[^\s@]+@[^\s@]+\.[^\s@]+$`; identity key |
| `date` | string → ISO `YYYY-MM-DD` | yes | Accepts `YYYY-MM-DD`, `YYYY/MM/DD`, `M/D/YYYY`, `D Mon YYYY`, `Mon D, YYYY`; reject impossible dates |
| `amount` | string → integer cents | yes | Accepts `$1,234.56` / `USD 1,234.56` / `PHP 2,300`; reject anything else |
| `currency` | string | derived | `USD` or `PHP`; never store it inside the amount |
| `status` | string | yes | One of `active`, `pending`, `paid`; `act` is accepted as an alias for `active` |

## Identity and publication

- **Identity key:** normalized `email`. One row per email in the published table.
- **Winner:** the valid record with the newest `date`. Ties are not expected in this sample; a production contract would add a deterministic tiebreaker (source + ingest time).
- **Order:** published rows sort ascending by `date`.
- **Replay:** re-running with the same input yields the same output. Raw input is retained in `assets/portfolio.js` so a reviewer can reproduce every row.

## Quality rules

1. Reject with a reason; never drop silently.
2. Never sum across currencies. Store cents as integers.
3. Score amounts within each currency using absolute modified z-score on median/MAD.
4. Skip scoring when a currency has fewer than five records or MAD is zero; label those rows "Not scored".
5. A record above the selected threshold enters the review queue; it is not deleted.

## Not in scope

- Real names, emails, or amounts. All nine input records are invented literals in `assets/portfolio.js`.
- Cross-currency conversion, late-arriving events, and streaming watermarks — those belong to a different demo.

## Changes

Update this file in the same commit as any change to `normalizeRecord`, `parseDate`, `parseAmount`, or `scoreAmounts`. If a rule changes, add a line to [`DECISIONS.md`](DECISIONS.md) explaining why.
