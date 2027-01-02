# 03 Add `.github/workflows/ci.yml` (`db-verify`, `js-verify`, `web-e2e`, `analyzer-verify`)

Status: done
Blocked by: none (db-verify & analyzer-verify auto-skip until their directories exist)

**What to build:** Add `.github/workflows/ci.yml` matching `PURUSHARTH-MASTER-PLAN.md` Section 5 so every Pull Request validates migrations, RLS tests, TypeScript, linting, unit tests, Playwright smoke tests, and the Python Analyzer service on GitHub Actions free tier before auto-deploying to Supabase `main` / Railway / Fly.io.

## Acceptance criteria

- [x] `.github/workflows/ci.yml` triggers on `pull_request` and push to `main` with four jobs:
  - `db-verify`: starts local Supabase CLI, runs `supabase db reset`, runs `supabase test db` (pgTAP RLS suite).
  - `js-verify`: runs `npm ci`, `npm run typecheck`, `npm run lint --workspace=apps/web`, `npm run lint --workspace=apps/mobile`, `npm run test`, and `npm run build --workspace=apps/web`.
  - `web-e2e`: installs Playwright Chromium and runs `npm run test:e2e --workspace=apps/web`.
  - `analyzer-verify`: runs inside `services/analyzer/` with `uv sync --frozen`, `uv run ruff check`, and `uv run pytest` (using `MockFaceEngine`, no large model download in CI).
- [x] Uses least-privilege `permissions: contents: read` and caches npm, Playwright, and `uv` artifacts cleanly.
- [x] Zero real secrets or production credentials are hardcoded in the workflow file.

## Comments

- Created `.github/workflows/ci.yml` (171 lines) and validated YAML syntax with `python3` `yaml.safe_load`.
- `db-verify` checks for `supabase/migrations/*.sql` and `supabase/tests/*.sql` and skips cleanly until the fresh database design & pgTAP suite are added, then activates automatically.
- `analyzer-verify` checks for `services/analyzer/pyproject.toml` and skips cleanly while storage/analyzer work is deferred, then activates automatically with `FACE_ENGINE=mock`.
- `web-e2e` caches `~/.cache/ms-playwright`, installs Chromium (or system deps on cache hit), and uploads Playwright reports on failure.
- Verified locally: `js-verify` commands (`npm run typecheck`, `npm run lint --workspace=apps/web`, `npm run lint --workspace=apps/mobile`, `npm run test`) passed; `npm run build --workspace=apps/web` checked separately. Not yet run on GitHub Actions or with Chromium locally.
