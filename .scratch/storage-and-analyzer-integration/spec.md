# Storage Adapter & Analyzer Integration — Spec

**Status:** blocked (by `supabase-unified-schema` for DB-wired tickets; `04` scaffold can start immediately)  
**Owner scope:** `packages/shared`, `services/analyzer/` (outside `npm` workspaces), `apps/web`, `apps/mobile`  
**Skills:** `supabase`, `supabase-postgres-best-practices`, `codebase-architecture`

## Outcome

Bring the face-recognition service cleanly into this monorepo as **`services/analyzer/`** (outside `npm` workspaces `apps/*` / `packages/*` so npm ignores Python), unify storage behind one adapter (`r2` | `local_s3` | `smb` / `filesystem`), connect photo upload → quarantine → moderation → `background_jobs` → `face_detections` / `face_matches` / `memory_telemetry` → `audit_logs`, and replace the old unauthenticated Render-free-tier Analyzer with a clean, accuracy-first Python 3.12 (`uv` + `ruff` + `pytest`) service.

> Source repo salvaged from: `/home/rahul/projects/Purusharth-Studio-Analyzer` (~532 KB, keep archived read-only on GitHub as backup).

### Acceptance criteria (feature-level)
1. One `StorageProvider` contract in `packages/shared` (`r2` | `local_s3` | `smb`) and matching Python `StorageBackend` in `services/analyzer/` (`r2` | `local_s3` | `filesystem`) — zero hardcoded bucket names, account IDs, Windows paths, or SMB paths.
2. `services/analyzer/` defaults to `INSIGHTFACE_MODEL=buffalo_l` (accuracy-first for Indian wedding photography), env-configurable so `buffalo_l` vs `buffalo_s` can be benchmarked locally on gitignored sample photos (`MockFaceEngine` in CI).
3. Unified Supabase `background_jobs` (`SKIP LOCKED`) worker handles photo indexing; thin HTTP API handles public `/health`, **Supabase JWT-verified** `/selfie/*`, and **`X-Internal-API-Key`-protected** `/telemetry` & ops endpoints (no open `/test/upload-photo` in production).
4. A clean, minimal, **gated diagnostics UI** (`/ui`, enabled only when `ANALYZER_ENABLE_UI=true` + auth check / local dev) is available directly on the Python service for inspection/testing, alongside job & telemetry visibility inside `apps/web` Studio Console.
5. Pre-launch licensing check documents commercial-use terms for InsightFace pre-trained weights (`buffalo_l` / `buffalo_s`).

## Decisions

| Question | Choice | Decided by / when |
|---|---|---|
| Placement | Inside monorepo as `services/analyzer/` (outside `npm` workspaces) | User, 2027-01-02 |
| Rebuild strategy | Fresh FastAPI + worker layout salvaging `face_engine.py`, `image_utils.py`, `matcher.py`, `telemetry.py`, `Dockerfile` base, and `tests/` | User, 2027-01-02 |
| Python toolchain | Python 3.12 + `uv` + `ruff` + `pytest` | User, 2027-01-02 |
| Model default | `INSIGHTFACE_MODEL=buffalo_l` (accuracy first, env-configurable, benchmark vs `buffalo_s` locally) | User, 2027-01-02 |
| Hosting | Test locally first; deploy `services/analyzer/Dockerfile` to Railway/Fly.io (1–2 GB RAM) once logins/GitHub connected | User, 2027-01-02 |
| Trigger model | Supabase `background_jobs` worker (`SKIP LOCKED`) + thin HTTP API for live selfie analysis/matching | User, 2027-01-02 |
| HTTP auth | Public `/health`; Supabase JWT on `/selfie/*`; `X-Internal-API-Key` on `/telemetry` & ops routes | User, 2027-01-02 |
| Python service UI | Keep a minimal, clean, **env- and auth-gated `/ui` diagnostics page** on the Python service for direct checking/testing, plus Studio Console integration in `apps/web` | User, 2027-01-02 |
| Future NAS watcher | Build `StorageBackend` (`r2` \| `local_s3` \| `filesystem`) now; defer live NAS folder-watcher daemon to a future phase | User, 2027-01-02 |
| Benchmark privacy | Real wedding test photos stay strictly outside git (gitignored local folder); CI uses `MockFaceEngine` | User, 2027-01-02 |
| Old Analyzer repo | Keep `RahulPranami/Purusharth-Studio-Analyzer` archived read-only as backup after salvage | User, 2027-01-02 |

## Slices

| # | File | Title | Blocked by |
|---|---|---|---|
| 01 | `issues/01-storage-provider-adapter.md` | Define storage provider interface (`r2` \| `local_s3` \| `smb`) in `packages/shared` | `supabase-unified-schema/04` |
| 02 | `issues/02-upload-quarantine-moderation-flow.md` | Wire upload → quarantine → moderation approve/reject → `audit_logs` end-to-end | `01`, `auth-migration-supabase/02`, `auth-migration-supabase/03` |
| 03 | `issues/03-face-match-and-analyzer-auth-contract.md` | Wire guest face-match flow and authenticated `analyzer.ts` client contract | `01`, `auth-migration-supabase/03` |
| 04 | `issues/04-scaffold-services-analyzer.md` | Scaffold `services/analyzer/` (`uv`, `ruff`, `pytest`, `Dockerfile`, salvaged core, `StorageBackend`) | none |
| 05 | `issues/05-analyzer-background-jobs-worker.md` | Build `background_jobs` (`SKIP LOCKED`) indexing worker writing unified Postgres tables | `04`, `supabase-unified-schema/01`, `supabase-unified-schema/02` |
| 06 | `issues/06-analyzer-http-api-and-diagnostics-ui.md` | Build auth-guarded HTTP API + gated `/ui` diagnostics console + Studio Console link | `04`, `05`, `03` |
| 07 | `issues/07-analyzer-accuracy-benchmark-and-license.md` | Add local `buffalo_l` vs `buffalo_s` benchmark harness & pre-launch model-license check | `04` |

## Boundaries
- Retire old `workers/r2-auto-indexer/` CF keep-alive cron, `config.py` Windows OAuth hack, hardcoded Cloudflare account/bucket fallbacks, duplicate `scripts/supabase_schema.sql`, and stale Analyzer markdown docs (do not copy them into `services/analyzer/`).
- Check **InsightFace pre-trained model licensing** inside ticket `07` before shipping commercial production traffic.
