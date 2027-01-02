# 06 Build auth-guarded HTTP API, gated `/ui` diagnostics page, and Studio Console link

Status: open
Blocked by: 04, 05, 03

**What to build:** Build the clean, thin FastAPI app in `services/analyzer/app/main.py` with explicit auth boundaries on every route:
- `GET/HEAD /health` — public diagnostic status (model name, loaded flag, DB ready — zero secrets/internal URLs).
- `POST /selfie/analyze` & `POST /selfie/match` — **verified Supabase user JWT** (`Authorization: Bearer <jwt>`).
- `GET /telemetry`, `GET /jobs`, `POST /jobs/{id}/retry`, and `POST /index/enqueue` — **`X-Internal-API-Key`** only.
- **Lightweight diagnostics UI (`/ui`)** — clean, single-page HTML console served only when `ANALYZER_ENABLE_UI=true` (default `false` in production unless explicitly enabled) and protected behind `X-Internal-API-Key` / session gate so you can inspect health, model pack, `memory_telemetry`, recent `background_jobs`, and run test selfie matches directly on the Python service whenever needed. No open `/test/upload-photo` endpoint in production.
- Add a clean Analyzer status / recent jobs / RAM summary card inside `apps/web` Studio Console (`admin/page.tsx`) via server-side proxy using `X-Internal-API-Key` (never in `NEXT_PUBLIC_*`).

## Acceptance criteria

- [ ] Every endpoint except `GET/HEAD /health` (and gated `/ui` login shell when enabled) rejects unauthenticated requests with `401`.
- [ ] `/selfie/*` validates the Supabase JWT signature/issuer and extracts the authenticated user ID before matching against `face_matches` / `face_detections`.
- [ ] `/ui` is disabled (`404`) when `ANALYZER_ENABLE_UI=false`, and when enabled displays live health, active model (`buffalo_l`/`buffalo_s`), recent jobs with retry trigger, RSS telemetry, and a gated test-selfie matcher — styled cleanly in Purusharth Studio palette (`#F8F6F1`, `#8C5851`, `#1A1615`).
- [ ] No `/test/upload-photo` endpoint exists in production mode (`ENVIRONMENT=production`).
- [ ] Studio Console (`apps/web/src/app/admin/page.tsx`) reads Analyzer health/telemetry server-side (zero `ANALYZER_API_KEY` in `NEXT_PUBLIC_*`).
- [ ] `uv run ruff check && uv run pytest` passes with explicit auth tests proving `401` on missing/invalid JWT and missing/invalid `X-Internal-API-Key`, plus `404` on `/ui` when disabled.

## Comments
