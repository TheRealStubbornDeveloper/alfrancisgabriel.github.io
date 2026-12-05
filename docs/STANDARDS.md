# Engineering standards & review checklist

The defaults I apply when designing and shipping a data platform. These are working rules, not slogans — each one has a way to check it.

## The standards

### 1. Contract before code
Define field names, types, allowed values, nullability, identity key, and owner before writing a transformation. A schema change is a versioned decision, not a surprise in a pull request.

**Check:** Can I point to the contract that justifies each transformation rule?

### 2. Idempotent and replayable
Given the same input and run parameters, the output is the same — no matter how many times the job runs. Backfills use the same code path as production runs.

**Check:** Does re-running the demo produce an identical table? Can I reprocess last month without a special script?

### 3. Quality gates with quarantine
Invalid records are not dropped and do not block valid ones. Each rejection carries a reason and a record ID, and lands somewhere a human can review.

**Check:** Is there a reason for every rejected row? Does the run log name it?

### 4. Observability shipped with the job
Row counts, rejections, duplicates removed, baselines, and a readable run log are part of the output. If a run fails at 2 a.m., the next person should know why without reading the source.

**Check:** Can I explain a run from its log alone?

### 5. Isolated, named configuration
Reusable values such as allowed statuses and anomaly thresholds are declared once, apart from the transformation logic, so a change is a one-line edit.

**Check:** Is the value I need to change named in one place instead of scattered through the rules?

### 6. Deterministic numeric handling
Money is integer minor units plus an explicit currency. Never sum across currencies. Never rely on float equality.

**Check:** Are amounts and currencies stored in separate fields?

### 7. Privacy by default
Demos use synthetic or masked data. Secrets never enter source control. Client data does not go into public AI tools without explicit approval. When in doubt, escalate instead of guessing.

**Check:** Could this artifact be published tomorrow without redaction?

### 8. Verify before delivery
Run the thing. Compare the output against the contract. Check names, dates, numbers, and claims. Keep a short verification note with the deliverable.

**Check:** Is there evidence of a run, not just an intention?

## Pre-delivery review checklist

- [ ] Contract/schema documented and versioned
- [ ] Run is idempotent; output is deterministic for the same input
- [ ] Quality gates emit reasons, not silent drops
- [ ] Row counts and rejections visible in the log
- [ ] Config values separated from logic
- [ ] Currency and numeric handling verified
- [ ] No real client data or secrets in artifacts
- [ ] Output spot-checked against the contract
- [ ] Decision log updated if a trade-off changed
- [ ] README says how to run and how to verify

## Where to see these in the public demo

| Standard | Artifact |
|---|---|
| Contract first | [DATA-CONTRACT.md](DATA-CONTRACT.md) → fields, types, allowed statuses, identity key |
| Idempotency & dedupe | `assets/portfolio.js` run handler → newest record per email wins |
| Quality gates | `normalizeRecord` → explicit rejection reasons, including unsupported status |
| Observability | `#pipelineLog`, `#anomalyStatus`, `#reviewList` in the DOM |
| Isolated, named configuration | `STATUS_ALIASES` / `ALLOWED_STATUSES` constants; `#anomalyThreshold` select |
| Deterministic money | `parseAmount` → integer cents, separate currency |
| Privacy | Synthetic records only, hard-coded in `assets/portfolio.js`; nothing leaves the browser |
