# 05 — Testing, Quality Bar & "No Dead Buttons" Rule

Because you won't be hand-editing code after base setup, **automated tests are the safety net**. No slice is marked done until every check below passes.

## 1. Zero-Dead-Button Rule (Mandatory)
Every clickable button, toggle, tab, form, and row action in a shipped slice **must**:
1. Mutate real state (`MockRepository` in Phase 1, `SupabaseRepository` in Phase 2) **and** persist across page/app refresh.
2. Show clear **loading**, **success toast/confirmation**, **empty**, and **inline error** states.
3. Respect role guards (hide or lock actions the active role cannot perform — never let a button silently do nothing).
4. Log sensitive mutations (`approve`, `reject`, `role_change`, `quota_change`, `delete`) to `audit_logs`.

## 2. Automated Test Pyramid (Set Up in Slice 1)
| Repo | Tool | What Must Be Tested |
| :--- | :--- | :--- |
| **Both (`src/lib/`)** | `Vitest` (Web) / `Jest` (Mobile) | Permissions (`canShareFullAccess`, `canDeletePhoto`, `canApproveUploads`), Zod schemas (`+91` phone, 6-char `OXSUB0` code, distinct family face), quota math (`counts_toward_user_quota`), approval state machine (`pending → approved / rejected`) |
| **`purusharth-web`** | `Playwright` | Real clicks: Login/OTP → Join with Code → Gallery filter & Favourite → Lightbox download → Invite/QR lock → Guest upload lands in `pending` (invisible to gallery!) → Admin approves → Appears in gallery → Quota edit persists after reload |
| **`purusharth-mobile`** | `Jest` + `React Native Testing Library` *(optional `Maestro` YAML later)* | Key screen renders, bottom sheets, role-locked tabs, upload queue pause/resume |
| **Static Gate** | `tsc --noEmit` + `lint` | Zero TypeScript or ESLint errors in each repo |

## 3. Standalone `package.json` Scripts
### `purusharth-web/package.json`
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "typecheck": "tsc --noEmit",
    "lint": "eslint",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "verify": "npm run typecheck && npm run lint && npm run test && npm run test:e2e"
  }
}
```
### `purusharth-mobile/package.json`
```json
{
  "scripts": {
    "start": "expo start",
    "typecheck": "tsc --noEmit",
    "lint": "expo lint",
    "test": "jest --watchAll=false",
    "verify": "npm run typecheck && npm run lint && npm run test"
  }
}
```

## 4. Per-Slice Definition of Done
1. Zero `onClick={() => {}}` / `console.log("TODO")`.
2. Uses `src/lib/tokens.ts` (`#8C5851`, `#F8F6F1`, `#1A1615`, `Bodoni Moda`, `Plus Jakarta Sans`).
3. `npm run verify` passes completely.
4. Includes a <2-minute manual smoke checklist (exact buttons to click to confirm it works).
