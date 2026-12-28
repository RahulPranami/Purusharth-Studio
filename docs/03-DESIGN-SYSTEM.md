# 03 — Design System & 48-Screen Map

> Source: Sampled directly from `@purusharth_studio_` official Instagram logo/highlights + Stitch Design System `assets/17781440894283178873` (`Purusharth Studio`).

## 1. Tokens (`packages/tokens/src/index.ts`)
| Token | Hex | Role |
| :--- | :--- | :--- |
| `primary` | `#8C5851` | Rosewood Terracotta (official IG logo) — CTAs, active tabs, monogram |
| `primaryHover` | `#73453E` | Deep Rosewood — button hover/press |
| `secondary` | `#B6988F` | Dusty Clay — soft dividers, muted icons |
| `heritage` | `#500103` | Deep Oxblood — rare editorial callouts |
| `canvas` | `#F8F6F1` | Warm Ivory — default light background |
| `surface` | `#FFFFFF` | Pure White — cards, modals, inputs |
| `surfaceLow` | `#F2EEE8` | Archival Cream — sidebars, chip fills, table headers |
| `ink` | `#1A1615` | Espresso Charcoal — text ink & dark lightbox backdrop *(never `#000000`)* |
| `muted` | `#6E6561` | Warm Taupe Gray — dates, counts, metadata |
| `border` | `#E5DFD8` | Linen Hairline — 1px card/input/table borders |
| `success` / `successBg` | `#2E5240` / `#EDF3F0` | Approved / Indexed / NAS Online / Full Access |
| `warning` / `warningBg` | `#8C621C` / `#FAF3E6` | Pending / Blurry / Near Quota (≥80%) |
| `danger` / `dangerBg` | `#7A1F28` / `#FBECEE` | Reject / Delete / Failed sync |

## 2. Typography Themes (User-Selectable in Profile → Appearance)
Default is **Quiet Luxury** (`Instrument Serif` + `DM Sans`). All 4 themes include **`Noto Sans Gujarati`** as an explicit fallback so Gujarati names/rituals render crisply on Web and Mobile.

| Theme ID | Label in Profile | Headline Font | Body / UI Font | Vibe |
| :--- | :--- | :--- | :--- | :--- |
| `quiet-luxury` *(default)* | Quiet Luxury | `Instrument Serif` | `DM Sans` | Contemporary editorial luxury |
| `romantic-warm` | Romantic Warm | `Fraunces` | `Manrope` | Soft, warm, couple-focused |
| `modern-studio` | Modern Studio | `Bricolage Grotesque` | `DM Sans` | Fresh modern consumer app |
| `classic-heritage` | Classic Heritage | `Playfair Display` | `Lato` | Timeless traditional elegance |

- **Loading:** Web uses `next/font/google` (CSS variables on `<html>`); Mobile uses `@expo-google-fonts/*`.
- **Persistence:** Saved in user preferences (`localStorage` / `AsyncStorage` in Phase 1; `profiles.font_theme` in Phase 2).
- **Shape & Targets:** `8px` inputs/sm · `12px` buttons · `16px` cards/modals · `9999px` pill chips · `44px` min tap target on mobile.
- **Client Density:** `4/10` (gallery-airy) · **Studio Console Density:** `6/10` (crisp scannable tables).

## 3. Complete 48-Screen Map (Reference: `.stitch/mockup/screens/`)
### Client Experience (18 Mobile + 18 Desktop = 36)
| Flow | Mobile Screen(s) | Desktop Screen(s) | Target Routes (Web / Mobile) |
| :--- | :--- | :--- | :--- |
| Auth & Join | `m1`, `m13`, `m14` | `d11`, `d12`, `d13` | `/join`, `/otp` · `(auth)/onboarding`, `otp` |
| Home & Alerts | `m2`, `m15` | `d1`, `d14` | `/events` · `(tabs)/events`, `notifications` |
| Gallery & AI | `m3`, `m11`, `m17`, `m16`, `m4` | `d2`, `d15`, `d17`, `d18`, `d6` | `/e/[slug]`, `/my-photos`, `/photo/[id]` · `event/[slug]`, `lightbox` |
| Share & QR | `m5` | `d4` | Modal on `/e/[slug]` · `event/[slug]/invite` |
| Settings & Guests | `m7`, `m8`, `m9`, `m10` | `d3`, `d5`, `d19`, `d16` | `/e/[slug]/settings`, `/participants` · `event/[slug]/settings` |
| Profile & Family | `m6`, `m18`, `m12` | `d7`, `d8`, `d10` | `/profile`, `/profile/family-faces` · `(tabs)/profile`, `family-faces` |

### Studio Console — Admin & Staff (6 Mobile + 6 Desktop = 12)
| Module | Mobile Screen | Desktop Screen | Target Routes (Web / Mobile) |
| :--- | :--- | :--- | :--- |
| Overview | `am1-admin-overview` | `a1-admin-overview` | `/admin` · `(admin)/overview` |
| Upload Approvals | `am2-upload-approvals` | `a5-upload-approvals` | `/admin/approvals` · `(admin)/approvals` |
| Events Mgmt | `am3-events-management` | `a2-events-management` | `/admin/events` · `(admin)/events` |
| Live Upload & NAS | `am4-live-upload` | `a4-uploads-nas-ai` | `/admin/uploads` · `(admin)/live-upload` |
| Users & Quotas | `am5-users-quotas` | `a3-users-quotas` | `/admin/users` · `(admin)/users` |
| Staff & Policies | `am6-nas-staff-settings` | `a6-staff-storage-settings` | `/admin/settings` · `(admin)/more` |

## 4. Known Stitch Quirks to Fix in Code (Not Blockers)
1. `m2-events-home`: Replace generic camera icon with real `PS` monogram (`logo.jpg`).
2. `d2-event-gallery`: Pin `Upload Photos` button `fixed bottom-6 right-6` and replace thumbnail #2 mockup image with clean photo.
3. `d6-photo-lightbox`: Render raw full-bleed photo (not nested macOS window) + `whitespace-nowrap` on toolbar buttons.
4. `d14-notifications-popover`: Hide dot indicator on read items; deepen shadow over underlying card text.
5. `am4-live-upload`: Stack `"Auto-approve (Staff)"` and `"Wi-Fi Only"` toggles vertically so labels never truncate.
6. Ignore 2 Stitch duplicate IDs (`893a627c...`, `bd08d17c...`) — delete manually in Stitch UI anytime.
