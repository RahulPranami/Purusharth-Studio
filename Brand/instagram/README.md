# Purusharth Studio — Instagram Brand & Media Export

Exported from authenticated Instagram session for [`@purusharth_studio_`](https://www.instagram.com/purusharth_studio_/) (Owner: **Dhaval Kakadiya**, Rajkot, Gujarat).

## Contents
- `export.json` — Complete structured export:
  - Studio profile, bio, address (`Cross Pedak Road, Opp. Masum School, Purusharth Complex, Rajkot`), email (`Purusarthstudio@gmail.com`), phone numbers, services list, and official links (Instagram, YouTube, Facebook Page, Threads).
  - `highlights` — All 8 story highlight covers (`wedding`, `engagement`, `brides`, `baby_shower`, `kanku_pagla`, `stories`, `bts`, `panchmasi`).
  - `featuredAlbum` — 14 carousel slides from `Dgsd6wNESME`.
  - `posts` — 108 recent feed posts & reels with `shortcode`, `kind`, auto-classified `category`, `caption`, `hashtags`, `likes`, `comments`, `dateText`, `localPath`, and `r2Key`.
- `r2-manifest.json` — Flat 131-item upload manifest mapping `localPath` → `r2Key` (`instagram/...`) for Cloudflare R2.
- `media/logo_profile_pic.jpg` — Official studio monogram logo.
- `media/highlights/` — 8 highlight cover images.
- `media/posts/` — 108 downloaded post/reel images (`001_...` to `108_...`, with high-res `og:image` for the top 35 posts).
- `media/albums/Dgsd6wNESME/` — 14 carousel album slides.

## Raw Capture Files
- `raw_feed_index.json` — Raw 108-post DOM index + highlights.
- `enriched_top35.json` — High-res `og:image` + `og:description` metadata for the top 35 posts.
- `carousel_Dgsd6wNESME.json` — Raw slide URLs for the featured carousel album.

## Uploading to Cloudflare R2
All 131 assets in `media/` map cleanly to `r2Key` values in `r2-manifest.json` (prefix `instagram/`). You can bulk-upload `Brand/instagram/media/` to your R2 bucket under `instagram/` using `rclone` or a small Wrangler/S3 script reading `r2-manifest.json`.
