# 04 Scaffold `services/analyzer/` with `uv`, salvaged core modules, and `StorageBackend`

Status: open
Blocked by: none, can start immediately

**What to build:** Create a fresh, clean Python 3.12 service at `services/analyzer/` (outside `npm` workspaces so `npm` ignores Python) managed with `uv`, `ruff`, and `pytest`. Salvage only the proven modules from `/home/rahul/projects/Purusharth-Studio-Analyzer` (`face_engine.py`, `image_utils.py`, `matcher.py`, `telemetry.py`, `Dockerfile` base, and `tests/`). Replace `config.py` with clean `.env`-driven `pydantic-settings` (no Windows OAuth path, no hardcoded Cloudflare account IDs or bucket names), add `INSIGHTFACE_MODEL` defaulting to `buffalo_l`, and introduce a pluggable `StorageBackend` interface (`r2` | `local_s3` | `filesystem`).

## Acceptance criteria

- [ ] `services/analyzer/` contains `pyproject.toml`, `uv.lock`, `Dockerfile`, `.env.example`, `app/` (`config.py`, `storage.py`, `face_engine.py`, `image_utils.py`, `matcher.py`, `telemetry.py`, `schemas.py`), and `tests/` (zero copies of `scripts/supabase_schema.sql`, `workers/r2-auto-indexer/`, `app/static/index.html`, or stale `.md` docs).
- [ ] `config.py` has zero Windows `AppData` paths and zero hardcoded Cloudflare account IDs or bucket name fallbacks.
- [ ] `INSIGHTFACE_MODEL` defaults to `buffalo_l` (env-configurable to `buffalo_s` etc.) and `Dockerfile` downloads/prunes only unused auxiliary ONNX files for the selected model.
- [ ] `StorageBackend` cleanly supports `r2` (S3 endpoint), `local_s3` (custom endpoint e.g. RustFS Docker), and `filesystem` (local directory for future NAS testing).
- [ ] `uv sync --frozen && uv run ruff check && uv run pytest` passes using `MockFaceEngine` (no live model download or secrets required).
- [ ] Root `package.json` workspaces remain `["apps/*", "packages/*"]` (untouched by Python).

## Comments
