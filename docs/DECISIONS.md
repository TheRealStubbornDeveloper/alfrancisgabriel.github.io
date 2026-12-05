# Decision log

Architecture Decision Records for the public ETL demo on the homepage. Each record is short enough to read in a minute and specific enough to argue with. The implementation is in [`assets/portfolio.js`](../assets/portfolio.js); the rules these decisions assume are written down in [DATA-CONTRACT.md](DATA-CONTRACT.md).

---

## ADR 01 — Reject with a reason; never silently drop rows

**Status:** Applied in the public demo.

**Context.** Source records arrive with inconsistent emails, dates, and amounts. A pipeline that quietly discards bad rows makes upstream breakage invisible and quietly shrinks the curated table.

**Decision.** Validate each row. Return either a normalized row or an explicit rejection reason. Valid rows continue; every rejection is written to the run log with the offending record ID.

**Alternatives considered.**
- Skip invalid rows silently — simplest, but destroys the signal that something is wrong upstream.
- Fail the whole batch — safe, but one bad record blocks all good data.

**Trade-off.** The pipeline is noisier and needs a human owner for the review queue. That is intentional: silent data loss costs more than a visible queue.

**Verify.** Run the demo and read the log — the invalid-email row is named with its reason.

---

## ADR 02 — Upsert by identity and newest date, not by file order

**Status:** Applied in the public demo.

**Context.** Replays, corrections, and duplicate events are normal. The order records appear in a file is not evidence of which one is current.

**Decision.** Normalize email as the identity key, keep the newest valid record per key, then sort the published rows by date.

**Alternatives considered.**
- Keep the last row seen — depends on producer ordering and breaks on replay.
- Keep every row — pushes deduplication onto every downstream consumer.

**Trade-off.** This assumes email is a stable identity. That assumption must be written into the data contract, and raw history must remain available so a replay can rebuild the result.

**Verify.** The record for `juan.cruz@example.com` (ID `101`) appears twice in the raw input; the newer one wins and the status line reports one duplicate removed.

---

## ADR 03 — Money is integer cents plus an explicit currency

**Status:** Applied in the public demo.

**Context.** Floating-point arithmetic and mixed currencies produce incorrect aggregates and misleading reports. `"$1,250.00"`, `"USD 980.50"`, and `"PHP 2,300"` are not the same kind of value.

**Decision.** Parse amounts into integer cents and store currency in its own column, so no consumer can accidentally combine values from different currencies. Formatting happens only at the presentation edge.

**Alternatives considered.**
- Store a float with a `$` prefix — convenient until reconciliation.
- Store a decimal string — parses differently in every consumer.

**Trade-off.** Extra formatting code at the edge, in exchange for deterministic math.

**Verify.** Inspect `parseAmount` and the "Amount / Currency" columns in the clean output.

---

## ADR 04 — Median/MAD scoring per currency, with guardrails

**Status:** Applied in the public demo.

**Context.** Mean and standard deviation are distorted by the very outlier you are trying to catch. Comparing USD and PHP amounts directly is meaningless. Small groups produce unstable scores.

**Decision.** Compute an absolute modified z-score within each currency: `0.6745 × |x − median| / MAD`. Skip scoring when a currency has fewer than five records or when the median absolute deviation is zero. Label those rows "Not scored" rather than inventing a score.

**Alternatives considered.**
- Classic z-score — outliers inflate the standard deviation and hide themselves.
- A fixed amount threshold — breaks across currencies and scales.

**Trade-off.** Deliberately conservative: small groups get no score. A missing score is visible in the output instead of being mistaken for a clean bill of health.

**Verify.** Change the threshold select from 2.5 to 5.0 and watch the review queue shrink; the `$7,450.00` record is the flagged outlier at the default threshold.

---

## How to read these as a reviewer

If these decisions look reasonable to you, the next useful question is: *what would make me change them?* Good candidates:

- Identity is not stable → introduce an explicit `customer_id` in the contract and re-key.
- More currencies or higher volume → move scoring into the warehouse and add a per-currency baseline table.
- Near-real-time requirements → keep the same validation rules but move them into a streaming job with watermarks.

That list is the point: the rules are separable from the runtime, which is what makes the design portable.
