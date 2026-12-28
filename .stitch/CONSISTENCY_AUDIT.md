# Purusharth Studio — Consistency Audit Report

**Project:** `Purusharth Studio` (`projects/4714850438645165046`)
**Live Canvas:** **38 screens** (19 Mobile + 19 Desktop) — **36 unique** + **2 flagged duplicates**.
*(Note: `67867dbb...` Dark Theme Desktop Profile is no longer on the live canvas; 4 new Desktop screens — Add Guest, AI Scanning, Multi-Select & Upload, Role Management — are now present and synced into `.stitch/metadata.json`.)*

## What Passed (100% Consistent)
- **Typography:** `Bodoni Moda` + `Plus Jakarta Sans` on all 38 screens. Zero `Inter` or stray font leaks.
- **Palette:** `#8C5851` Rosewood Terracotta + `#FBF9F4` / `#F8F6F1` Warm Ivory + `#1B1C19` Espresso Charcoal everywhere. Zero Kwikpic cyan or pure `#000000`.
- **Copy & Tone:** `Purusharth Studio`, `Since 1995 · Rajkot`, British spelling (`Favourite` / `Favourites`), zero SaaS clutter (`Wallet`, `Transactions`, `Upgrade`, `Storage Limit`, `U-Code`, `Viewer - Partial`).
- **Standout Screen:** `d11-onboarding-join.png` (Desktop 55/45 split-screen) — production-ready.

## Top 5 Issues Found (Prioritized)
1. **CRITICAL — `d6-photo-lightbox` (`6f9afe14...`):** Center photo is a fake **macOS window screenshot of a lightbox** nested inside our lightbox. Also `Album Pick` and `Download Original` buttons wrap to 2 lines.
   - *Fix:* Run `edit_screens` to swap the center photo for a full-bleed wedding photo and add `whitespace-nowrap` to toolbar buttons.
2. **MEDIUM — `d2-event-gallery` (`2ab3718f...`):** Floating `Upload Photos` pill overlaps row 1 col 4 thumbnail (`position` is inside content flow, not `fixed bottom-6 right-6`). Thumbnail #2 (row 1 col 2) is also a webpage mockup screenshot instead of a clean photo.
   - *Fix:* Run `edit_screens` to pin `Upload Photos` fixed bottom-right and replace thumbnail #2 with a wedding portrait.
3. **MEDIUM — `m2-events-home` (`6db71dc4...`):** Header badge uses a generic camera icon (`photo_camera`) instead of the **`PS` monogram** used on Desktop (`d2`, `d11`, `d14`).
   - *Fix:* Swap icon for circular `PS` monogram (or real `Brand/instagram/media/logo_profile_pic.jpg` in code).
4. **LOW — `d14-notifications-popover` (`7b96196c...`):** Row 5 (*read* item: `"Dhaval Kakadiya updated the event cover"`) still renders a right-side dot indicator, and popover elevation needs a stronger shadow over the underlying card title.
   - *Fix:* Remove the read-row dot and deepen popover border/shadow (easily handled in code too).
5. **LOW — Canvas Hygiene:**
   - **2 duplicates still live:** `893a627c...` (*Event Participants — Mobile*) and `bd08d17c...` (*Client Profile — Desktop*). Delete manually in Stitch UI (`⋮ → Delete`).
   - **Minor width quirk:** `fb0ea294...` (*Join Event with Code — Desktop*) is `2572x2058` instead of `2560x2048`.

## Audited Local Artifacts
- Previews saved in `.stitch/designs/`: `m2-events-home.png`, `d2-event-gallery.png`, `d6-photo-lightbox.png`, `d11-onboarding-join.png`, `d14-notifications-popover.png`
- HTML snapshots saved in `.stitch/designs/`: `m2-events-home.html`, `m4-photo-lightbox.html`, `d2-event-gallery.html`, `d6-photo-lightbox.html`, `d11-onboarding-join.html`, `d13-join-code-modal.html`
