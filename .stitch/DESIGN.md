# Design System: Purusharth Studio

> **Brand source:** Live scrape of verified Instagram [`@purusharth_studio_`](https://www.instagram.com/purusharth_studio_/?hl=en) (**DHAVAL KAKADIYA**, 16.8K followers, **Since 1995**, Rajkot). Hex values sampled directly from the official logo and highlight covers.

## 1. Visual Theme & Atmosphere
An editorial luxury wedding & event gallery app for **Purusharth Studio**. Inspired by their iconic **Rosewood Terracotta (`#8C5851`)** circular arch monogram (`PS · Since 1995`) and warm beige/champagne Indian wedding photography. Calm, refined archival ivory surfaces keep photos center stage.

- **Light Mode (default):** Events dashboard, galleries, invites, settings, and profile.
- **Immersive Dark Mode (optional toggle & photo lightbox):** Warm espresso charcoal (`#1A1615`), never pure `#000000`.
- **Density:** Gallery-airy (`4/10`) with generous breathing room around cards and tight `2px–4px` photo grids.
- **Motion:** Tactile spring button feedback and skeleton shimmer loaders (including AI selfie face matching).

## 2. Color Palette & Roles
| Role | Name | Hex | Source / Usage |
| :--- | :--- | :--- | :--- |
| Primary Brand | Rosewood Terracotta | `#8C5851` | Sampled from official IG logo & highlight covers — CTAs, active tabs, monogram badge, focus rings |
| Primary Hover | Deep Rosewood | `#73453E` | Pressed/hover state for primary buttons |
| Secondary Accent | Dusty Clay | `#B6988F` | Sampled from logo mid-tone — soft dividers, subtle icon fills, secondary pills |
| Heritage Accent | Deep Oxblood | `#500103` | Sampled from IG editorial carousel — rare heritage/editorial callout headers |
| Canvas | Warm Ivory | `#F8F6F1` | Primary light background (matches bridal feed warmth) |
| Surface | Pure White | `#FFFFFF` | Cards, modals, inputs, sticky bars |
| Surface Low | Archival Cream | `#F2EEE8` | Sidebars, muted chip backgrounds, table headers |
| Ink / Dark Surface | Espresso Charcoal | `#1A1615` | Headings, body ink, dark-mode/lightbox background |
| Text Secondary | Warm Taupe Gray | `#6E6561` | Dates, photo counts, metadata, helper text |
| Border | Linen Hairline | `#E5DFD8` | 1px card, input, and divider borders |
| Success | Sage Leaf | `#2E5240` (bg `#EDF3F0`) | Indexed / Delivered / Full Access |
| Warning | Warm Ochre | `#8C621C` (bg `#FAF3E6`) | AI matching in progress / Pending |
| Danger | Crimson Wine | `#7A1F28` (bg `#FBECEE`) | Delete account / destructive confirmations |

## 3. Typography Rules
- **Headlines / Event Titles:** `Bodoni Moda` — high-contrast editorial serif echoing the `PS · Since 1995` monogram and Instagram wedding carousels (`PARTH & PRASHANSHA`). Weight `400–500`, tight tracking (`-0.01em` to `-0.02em`).
- **UI / Body / Labels:** `Plus Jakarta Sans` — clean geometric sans for tabs, navigation, tables, metadata, buttons, and uppercase wide-tracked captions (`0.12em` tracking).
- **Scale:**
  - Display (Desktop / Mobile): `52px` / `36px` (`Bodoni Moda`)
  - Headline LG: `34px` / `26px` (`Bodoni Moda`)
  - Headline SM: `20px` (`Bodoni Moda`)
  - Body MD / SM: `15px` / `13px` (`Plus Jakarta Sans`)
  - Label Caps: `11px` uppercase, `0.12em` tracking (`Plus Jakarta Sans`)

## 4. Component Stylings
- **Primary Button:** `#8C5851` fill, `#FFFFFF` text, `12px` radius, `min-height: 44px`, hover `#73453E`.
- **Dark / Contrast Button:** `#1A1615` fill, `#F8F6F1` text (for secondary emphasis like `Download All` on light headers).
- **Secondary / Outline Button:** Transparent, `1px solid #E5DFD8`, `#1A1615` text.
- **Cards:** `#FFFFFF` surface, `16px` radius (`ROUND_EIGHT` base in Stitch), `1px solid #E5DFD8` border, whisper shadow (`0 1px 3px rgba(26,22,21,0.04)`).
- **Event Highlight Categories (from IG):** Circular terracotta monogram covers or clean pill tabs matching Purusharth Studio's actual event buckets: `Wedding`, `Engagement`, `Brides`, `Baby Shower`, `Kanku Pagla`, `Stories`, `BTS`, `Panchmasi`.
- **Inputs:** `#FFFFFF` bg, label stacked above, `1px solid #E5DFD8`, shifting to `#8C5851` on focus.
- **Status Chips:** Pill (`9999px`), `11px` uppercase label with 6px dot indicator.
- **Photo Lightbox (Dark):** `#1A1615` backdrop with floating bottom bar (`Share`, `Favourite`, `Download`, `More` — destructive Delete gated to admins).

## 5. Layout Principles
- **Desktop:** 12-column fluid grid (`max-width: 1440px`), `24px` gutters; clean `64px` top bar or `240px` left settings sidebar.
- **Mobile:** 4-column fluid grid, `20px` outer margins, minimum `44px` tap targets, floating bottom glass nav bar (`Events`, `Favourites`, `Profile`).
- **Media Ratios:** `4:5` portrait, `1:1` tight date-grouped grid thumbnails, `16:9` event covers.

## 6. Anti-Patterns (Banned)
- No Kwikpic cyan/bright blue (`#007BFF` / `#005A9C`) SaaS buttons or wave blobs.
- No pure `#000000` backgrounds (use `#1A1615` espresso charcoal).
- No generic `Inter` font, neon glows, or emoji clutter.
- No SaaS storage quotas, wallet, transactions, upgrade banners, or cache paths in guest views.
- No unguarded delete buttons for viewers or cryptic labels (`U-Code`, `Viewer - Partial`).
