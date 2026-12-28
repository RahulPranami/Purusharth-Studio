# 01 — Product Rules, Brand & Permissions

## 1. Brand Identity (Verified from Live Instagram)
- **App & Brand Name:** `Purusharth Studio` *(never "Client App", never "Kwikpic")*
- **Instagram:** [`@purusharth_studio_`](https://www.instagram.com/purusharth_studio_/?hl=en) (Verified · 16.8K followers · 1,394 posts)
- **Owner / Director:** **Dhaval Kakadiya**
- **Location / Tagline:** `Rajkot` *(do not mention any founding/brand year in UI or copy)*
- **Core Event Categories:** `Wedding`, `Engagement`, `Brides`, `Baby Shower`, `Kanku Pagla`, `Stories`, `BTS`, `Panchmasi`
- **Copy Standard:** Use British spelling (**`Favourite`** / **`Favourites`**) and human-friendly labels:
  - `Event Code` *(never `U-Code`)*
  - `Guest Access` *(never `Viewer - Partial`)*
  - `Full Access` *(never `Viewer - Full`)*
  - `Studio Console` *(for Admin & Staff area)*

## 2. Roles & Permissions
### Event-Level Roles (Client Side)
| Role | Can View | Can Upload | Can Share Full Access Invite | Can Delete / Moderate |
| :--- | :--- | :--- | :--- | :--- |
| **Event Admin** *(couple/host)* | All folders | Yes *(needs studio approval unless also Staff)* | Yes | Approve/remove participants; cannot delete studio originals |
| **Full Access** | All folders | Yes *(queued as `pending`)* | No *(locked UI)* | No |
| **Guest Access** | `Photos of You` (AI match) + `Highlights` | Optional *(if toggle ON; queued as `pending`)* | No *(locked UI)* | No |

### Studio-Level Roles (Studio Console)
| Role | Scope | Upload Rule | Quotas / Staff / Delete |
| :--- | :--- | :--- | :--- |
| **Owner Admin** *(Dhaval)* | All events & users | Direct publish (`approved`) | Full control |
| **Studio Staff** *(Photographer / Editor)* | Assigned events only | Configurable (`Auto-approved` default; `Needs Approval` for freelancers) | Cannot change quotas, staff roles, or delete events |

## 3. Non-Negotiable Product Rules
1. **Guest Clutter Ban:** Never show SaaS billing, Wallet, Transactions, Refer-a-Friend, Upgrade prompts, or Android cache paths inside **Client** views.
2. **Upload Moderation Quarantine:** Nothing uploaded by a Guest or Full Access user enters the public event gallery OR triggers AI face indexing until a Studio Admin/Staff marks it **`approved`**.
3. **Storage Quota Separation (Future-Ready):**
   - Quotas (`default 2 GB Guest / 5 GB Full Access`) count **personal user uploads only**.
   - **Studio-delivered event photos** count toward studio capacity, **never** against a wedding guest's quota.
   - Ship with a global **`enforce_upload_limits = false`** policy toggle so quotas can be tracked visibly and enabled later without schema changes.
4. **Audit Trail Required:** Every `approve`, `reject`, `delete`, `role_change`, `quota_change`, and `archive` action writes an immutable row to `audit_logs` (`actor_id`, `action`, `target_type`, `target_id`, `metadata`, `created_at`).
5. **Dual Upload Destination:** Every event supports **`Cloud R2`** (fast guest delivery) and/or **`Studio NAS Sync`** (Synology/QNAP local watch-folder mirrored via a lightweight studio daemon — never direct browser writes to SMB paths).
6. **AI Face Privacy:** Family member faces must be validated as distinct from the primary user's selfie with friendly guidance (good light, no sunglasses, one face). Use skeleton-shimmer progress states — never bare dot spinners.
7. **Original vs Preview Media:** Galleries serve compressed WebP thumbnails (~1200px wide). Original HD / RAW files are served strictly on explicit Download action.
8. **Destructive Guardrails:** Hide Delete buttons from non-admins. Lock the `Full Access` invite tab with a visible lock icon instead of letting guests hit dead-end error toasts.
