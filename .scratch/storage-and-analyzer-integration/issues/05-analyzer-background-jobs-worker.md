# 05 Build `background_jobs` (`SKIP LOCKED`) indexing worker for unified schema

Status: open
Blocked by: 04, supabase-unified-schema/01, supabase-unified-schema/02

**What to build:** Implement a clean Python worker loop in `services/analyzer/` that polls the unified Postgres `background_jobs` table via `claim_next_jobs()` (`SKIP LOCKED`, `service_role` DB URL), fetches images through `StorageBackend`, runs face detection & embedding (`face_engine.py`), writes directly to `face_detections` (`vector(512)`), computes/upserts `face_matches` against enrolled `face_profiles`, updates `photos.ai_status` (`queued` → `indexed` / `failed`), and logs RSS peaks to `memory_telemetry`. Add retry backoff and graceful shutdown handling.

## Acceptance criteria

- [ ] Worker claims jobs exclusively via `claim_next_jobs()` (zero duplicate `indexed_images`, `face_embeddings`, or `batch_jobs` tables).
- [ ] Processed photos write normalized 512-d embeddings into `face_detections`, populate `face_matches` for matching `face_profiles` in the event, and set `photos.ai_status = 'indexed'`.
- [ ] Failures record `error_message`, increment `attempts`, respect `max_attempts`, and set `ai_status = 'failed'` after exhaustion without crashing the loop.
- [ ] Peak RSS / stage timings persist to `memory_telemetry`.
- [ ] Unit/integration tests verify job claiming, retry/error state transitions, and match upserts against mock DB/engine (`uv run pytest`).

## Comments
