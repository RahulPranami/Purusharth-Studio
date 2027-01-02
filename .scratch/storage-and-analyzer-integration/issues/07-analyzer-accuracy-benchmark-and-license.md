# 07 Add local `buffalo_l` vs `buffalo_s` accuracy benchmark & model-license check

Status: open
Blocked by: 04

**What to build:** Salvage and upgrade `services/analyzer/scripts/benchmark.py` so you can run a repeatable local accuracy/memory comparison between `buffalo_l` and `buffalo_s` (detection recall, precision/false-positive separation, latency/photo, and peak RSS MB) on real wedding photos stored **strictly outside git** (gitignored folder path passed via CLI flag). Record a clear licensing review note verifying commercial-use rights for InsightFace pre-trained weights (`buffalo_l` / `buffalo_s`) before launching to paying clients.

## Acceptance criteria

- [ ] `services/analyzer/scripts/benchmark.py --model <name> --samples <path>` outputs JSON + readable table with faces detected, recall/false-match metrics (when labelled manifest provided), median ms/photo, and peak RSS MB.
- [ ] Real sample photos and generated reports are gitignored (verified zero image samples committed to git).
- [ ] `services/analyzer/README.md` documents how to run the benchmark locally, how to switch `INSIGHTFACE_MODEL`, and exact hosting RAM sizing guidance (Railway/Fly.io 1–2 GB RAM for `buffalo_l`).
- [ ] Documents a pre-launch **commercial model license check** note flagging InsightFace pre-trained weight terms (and listing commercially licensed fallback options if required).
- [ ] `uv run ruff check && uv run pytest` passes.

## Comments
