# Hive Network — AI/ML Phase 1 Task Document

| Field | Value |
|-------|-------|
| **Document ID** | `HN-AI-ML-P1-001` |
| **Product** | Hive Network dApp — Agent Hub / Markets / Predictions |
| **Phase** | Phase 1 (replaces Phase 0 AI stubs) |
| **Status** | Ready for implementation |
| **Owner** | AI/ML + Backend + Frontend |
| **Related UI** | Agent Hub, Wallet profile, Tx Monitor, Predictions, Verification |
| **Related APIs** | `/api/ai/*`, `/api/model-metrics`, `/api/predictions`, `PredictionRegistry` |
| **Date** | 2026-11-24 |

---

## 1. Goal

Ship **real, versioned, explainable ML inference** for wallet risk and transaction anomaly signals so the Hive Network frontend can replace PoC placeholders with live model predictions — while keeping outputs clearly labeled as **model predictions**, not verified fraud findings.

Phase 0 today:

- Indexing, CEX/DEX tape, Agent Hub UI, and prediction **metadata hashes** work as demo/PoC.
- `/api/ai/analyze-wallet`, `/detect-anomalies`, `/classify-transaction` return **HTTP 501**.
- UI copy states: *“No live indexer or ML fraud scores”* / *“Phase 1 AI/ML”*.

Phase 1 must flip `ml_ready: true` and populate risk, anomaly, and metrics surfaces end-to-end.

---

## 2. Scope

### In scope

1. **Feature engineering** from indexed on-chain activity (+ optional CEX/DEX context features).
2. **Unsupervised anomaly model** (Isolation Forest or equivalent) for wallets / tx batches.
3. **Supervised classifier** (Random Forest / gradient boosting) when labeled data exists.
4. **Hybrid scoring**: ML score + deterministic rule floors (known high-risk patterns).
5. **Inference service** that fulfills existing Node API contracts (replace 501 stubs).
6. **Model metrics & versioning** for Agent Hub (`/api/model-metrics`, `/api/ai/model-*`).
7. **Frontend wiring**: Wallet risk panel, Tx anomaly flags, Predictions list with scores, Hub KPIs.
8. **Optional on-chain attestation**: hash of prediction payload → `PredictionRegistry`.
9. **Evaluation report** before any production “accuracy” claims.

### Out of scope (Phase 1)

- Training on private KYC / off-chain PII.
- Guaranteeing legal “fraud” determinations or automated blocking of funds.
- Full sanctions-oracle product (may consume lists later as **features**, not as this task’s core).
- Replacing CEX/DEX price ingestion (markets remain separate; may only **consume** tape features).

---

## 3. Current system baseline (Phase 0)

| Layer | State |
|-------|--------|
| Frontend Agent Hub | PoC demo data, architecture diagram, throughput chart, director/hero UI |
| Wallet detail | `riskAssessment` message placeholder — “Phase 1 AI/ML” |
| Transactions | Lists indexed txs; anomaly flags deferred |
| Predictions page | Demo hash recording; not ML output |
| Backend `/api/ai/*` | Stubs: health OK, inference **501** |
| `/api/model-metrics` | `available: false`, phase messaging only |
| On-chain | `PredictionRegistry` stores **metadata hashes only** (no weights / PII) |

### Stub contracts to implement (must stay compatible)

```
GET  /api/ai/health
GET  /api/ai/status
POST /api/ai/analyze-wallet        body: { address, include_features? }
POST /api/ai/detect-anomalies      body: { transactions: object[] }
POST /api/ai/classify-transaction  body: { tx_hash, features? }
GET  /api/ai/model-metrics
GET  /api/ai/model-version
GET  /api/model-metrics            (dashboard helper)
```

---

## 4. Product requirements

### 4.1 Wallet intelligence (`POST /api/ai/analyze-wallet`)

**Input**

```json
{
  "address": "0x…",
  "include_features": true
}
```

**Output (Phase 1 target)**

```json
{
  "status": "ok",
  "phase": 1,
  "model_version": "hive-risk-v1.0.0",
  "address": "0x…",
  "score": 0.0,
  "score_scale": "0_1",
  "risk_level": "clean|low|medium|high|critical|insufficient_data",
  "confidence": 0.0,
  "data_quality": "full|partial_data|insufficient_data",
  "top_drivers": [
    { "feature": "tx_velocity_1h", "impact": 0.18, "direction": "increase_risk" }
  ],
  "rule_floors_applied": [],
  "features": {},
  "analyzed_at": "ISO-8601",
  "disclaimer": "Model prediction — not a verified fraud finding."
}
```

**UI**

- Wallet profile **Risk assessment** panel shows score, tier, drivers, model version.
- Never imply regulatory certainty; keep disclaimer visible.

### 4.2 Batch anomaly detection (`POST /api/ai/detect-anomalies`)

**Input:** `{ "transactions": [ { ...indexed tx fields } ] }`

**Output:** per-tx or per-window anomaly scores + flags for Tx Monitor.

### 4.3 Transaction classification (`POST /api/ai/classify-transaction`)

**Input:** `{ "tx_hash": "0x…", "features": {} }`

**Output:** class label (e.g. `baseline`, `elevated_activity`, `suspicious_layering`) + score + drivers.

### 4.4 Model metrics (Agent Hub)

Expose training/eval summary when available:

- accuracy, precision, recall, FPR (supervised)
- contamination / decision threshold (unsupervised)
- train window, eval window, sample counts
- `model_version`, `trained_at`, `available: true`

### 4.5 Predictions + registry

- Persist each scored prediction locally with `model_version`, score, label, wallet, timestamp.
- Optionally compute `metadata_hash = keccak256(canonical_json)` and submit via existing demo/registry path.
- Predictions UI must distinguish **ML scores** vs **demo hash-only** rows.

---

## 5. ML architecture

```text
 Indexed txs / wallets          CEX·DEX tape (optional)
        │                              │
        ▼                              ▼
 ┌──────────────────┐         ┌─────────────────┐
 │ Feature platform │◄────────│ Market features │
 └────────┬─────────┘         └─────────────────┘
          │
          ▼
 ┌─────────────────────────────────────────────┐
 │ Behavioural representation (shared vector)  │
 └────────┬───────────────────────┬────────────┘
          │                       │
          ▼                       ▼
 ┌─────────────────┐     ┌──────────────────────┐
 │ Isolation Forest│     │ Supervised RF / GBM  │
 │ (anomaly)       │     │ (when labels exist)  │
 └────────┬────────┘     └──────────┬───────────┘
          │                         │
          └───────────┬─────────────┘
                      ▼
           ┌─────────────────────┐
           │ Hybrid scorer       │
           │ ML + rule floors    │
           └──────────┬──────────┘
                      ▼
           Node /api/ai/*  →  Frontend
                      │
                      └→ optional PredictionRegistry hash
```

### 5.1 Feature families (minimum set)

| Family | Examples |
|--------|----------|
| Activity | `tx_count_1h/24h/7d`, burst ratio, idle gaps |
| Value | avg/median/max wei, value z-score vs wallet history |
| Graph | unique counterparties, new-counterparty rate, reciprocity |
| Direction | in/out ratio, self-transfer rate |
| Age / maturity | blocks since first seen, lifetime intensity |
| Spike | delta vs rolling mean for count & volume |
| Market (optional) | venue spread shock co-occurrence, tape vs on-chain lag |
| Exposure (optional later) | mixer/bridge/protocol tags if available |

**Requirements**

- Document each feature: definition, window, null handling, scaling.
- Leakage checks: no future-block features in training rows.
- Version feature schema (`feature_schema_version`).

### 5.2 Models

| Model | Role | Notes |
|-------|------|-------|
| Isolation Forest | Unsupervised anomaly | Primary for Phase 1 launch if labels are scarce |
| Random Forest / GBM | Supervised risk class | Train only with holdout + labeled set |
| Rule floors | Deterministic overrides | e.g. extreme velocity bursts; floors must be auditable |

### 5.3 Runtime options (pick one primary)

1. **ONNX in Node** — export sklearn → ONNX; serve inside existing Express `/api/ai`.
2. **ML sidecar** — Python/FastAPI or similar; Node proxies `/api/ai/*`.
3. Hybrid: feature build in Node/SQL; inference in sidecar.

Health must report: `ml_ready`, `model_version`, `runtime`.

---

## 6. Evaluation methodology (required)

Before marketing or UI claims of model quality:

1. Hold out a labeled evaluation set (or clearly mark **synthetic-only** eval).
2. Report at minimum: **accuracy, precision, recall, FPR** (supervised); score distribution & precision@k for unsupervised proxies.
3. Document synthetic-data limitations.
4. Shadow mode: log scores without driving automated product actions until thresholds are reviewed.
5. UI copy must say **model predictions**, not verified fraud.

---

## 7. Frontend task breakdown

| ID | Task | Acceptance |
|----|------|------------|
| FE-1 | Wire Wallet detail to live `analyze-wallet` | Score + drivers + disclaimer render; handles `insufficient_data` |
| FE-2 | Tx Monitor anomaly badges | Flags from `detect-anomalies` / classify |
| FE-3 | Predictions table shows score + model_version | Distinguishes demo vs ML rows |
| FE-4 | Agent Hub model metrics panel | Uses `/api/model-metrics` when `available: true` |
| FE-5 | Keep PoC mock fallback only when `VITE_POC_MOCK` / AI unreachable | No silent fake “live” scores |
| FE-6 | Disclaimers on Hub / Markets / Predictions | Consistent Phase 1 wording |

---

## 8. Backend / ML task breakdown

| ID | Task | Acceptance |
|----|------|------------|
| BE-1 | Implement feature builder from indexer store | Unit tests for feature math |
| BE-2 | Train Isolation Forest baseline | Artifact + version pinned |
| BE-3 | Implement `analyze-wallet` 200 path | Schema matches §4.1 |
| BE-4 | Implement `detect-anomalies` + `classify-transaction` | Replace 501 |
| BE-5 | `/api/ai/health` → `ml_ready: true` when loaded | Tests green |
| BE-6 | Persist predictions + optional registry hash | Matches existing prediction rows |
| BE-7 | Publish metrics endpoint | Non-null metrics object when trained |
| BE-8 | Eval report under `doc/` or `ai-service/docs/` | Linked from this task |

---

## 9. Data & labeling plan

1. Export indexed wallet/tx windows from Phase 0 SQLite / memory store.
2. Bootstrap labels via: analyst review, known-bad public lists (careful licensing), synthetic attack scripts.
3. Maintain `label_source`, `labeled_at`, `labeler_id` for audit.
4. Retrain cadence: start **manual**; target quarterly once live feedback exists.

---

## 10. Security, ethics, compliance

- No personal data or model weights on-chain — **hashes only**.
- Do not auto-block wallets from Phase 1 scores without human policy.
- Rate-limit inference endpoints; validate address / tx_hash inputs (existing Zod patterns).
- Log model_version with every score for dispute / replay.
- Treat `partial_data` / `insufficient_data` as non-actionable for alerts.

---

## 11. Deliverables checklist

- [ ] Feature schema document
- [ ] Trained model artifact(s) + `model_version`
- [ ] Inference live on `/api/ai/*` (no 501 for happy paths)
- [ ] Evaluation metrics report
- [ ] Frontend risk / anomaly / metrics UI wired
- [ ] Disclaimers verified on all AI surfaces
- [ ] Tests: stub replacement + feature unit tests + API contract tests
- [ ] Optional: PredictionRegistry attestation path for ML payloads

---

## 12. Definition of Done

Phase 1 AI/ML is **done** when:

1. A real model scores a wallet from indexed data via `POST /api/ai/analyze-wallet` with explainable drivers.
2. Agent Hub shows real model metrics (`available: true`) or an honest “training pending” state — never fake live fraud certainty.
3. Wallet / Tx / Predictions UIs consume live scores with disclaimers.
4. Evaluation methodology (§6) is documented and linked.
5. On-chain registry remains hash-only verification, not “proof of fraud.”

---

## 13. References (internal)

- `docs/ml-phase1-deferred.md` (repo root docs — deferred architecture note)
- `docs/api.md` — Phase 0 API surface
- Backend stubs: `backend-*/src/routes/ai.ts`
- Frontend: `src/pages/WalletDetail.tsx`, `Predictions.tsx`, `Dashboard.tsx`, `src/lib/api.ts`, `src/lib/pocMock.ts`
- Contract: `PredictionRegistry` (metadata hashes only)

---

## 14. Suggested milestones

| Milestone | Outcome |
|-----------|---------|
| M1 — Features | Feature builder + schema doc |
| M2 — Unsupervised | Isolation Forest scoring in API |
| M3 — UI | Wallet + Hub metrics wired |
| M4 — Supervised | Labeled RF/GBM + eval report |
| M5 — Harden | Rule floors, shadow alerts, registry hash for ML rows |
