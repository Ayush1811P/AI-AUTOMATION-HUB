# AUTOMATION HB — Frontend

A premium, fully responsive frontend for **AUTOMATION HB**, a simple automation
platform for customer communication.

> **Design goal:** a normal user should be able to create and start an
> automation with almost no learning curve. This UI is intentionally *not* an
> admin panel — it is an app-like, calm, modern product that works from a
> 320px phone up to a 2560px ultra-wide monitor, and is built as the UI/UX
> foundation for a future **Android app** (same screens, adaptive navigation).

---

## Pages

| Page | File | Purpose |
|---|---|---|
| Home | `index.html` | Choose a channel: WhatsApp (active) or Email (coming soon) |
| WhatsApp workspace | `whatsapp.html` | Connection status, New Automation, Recent Automations |
| Create Automation | `create.html` | 2-step wizard: **1. Contacts** → **2. Message & Start** |
| Running automation | `running.html?id=…` | Live progress — running / paused / stopped / completed |
| Previous automations | `history.html` | List + detail view (responsive table ↔ stacked cards) |
| Email | `email.html` | Polished Coming Soon |
| Settings | `settings.html` | Minimal: theme, WhatsApp connection, demo reset |

**Flow:** Home → WhatsApp → New Automation → upload contacts (CSV/XLS/XLSX)
→ validate → write/select message with live preview → summary → confirm →
running (pause / resume / stop) → completed → view details.

There is **no auth, billing, pricing, teams or analytics** — by design.

---

## Run it

```bash
cd frontend
python3 -m http.server 8080
# open http://localhost:8080
```

No build step, no frameworks — plain HTML/CSS/JS.

---

## Structure

```
frontend/
├── index.html  whatsapp.html  create.html  running.html
├── history.html  email.html  settings.html
├── css/
│   ├── variables.css    design tokens (colors, type, space, radius, shadow, layout)
│   ├── global.css       base + utilities
│   ├── layout.css       app shell: sidebar / top bar / bottom nav / page head
│   ├── components.css   buttons, badges, cards, upload, stepper, preview,
│   │                    summary, dialogs, toasts, skeletons, tables, toggles…
│   └── responsive.css   intentional tuning per device category
└── js/
    ├── store.js         state + API facade (localStorage-backed demo)
    ├── icons.js         shared inline SVG sprite (consistent stroke set)
    ├── ui.js            toast + dialog (modal ↔ bottom sheet) + helpers
    ├── navigation.js    active nav state, theme, sidebar collapse
    ├── templates.js     template chips
    ├── whatsapp.js      workspace page (connection banner, recent list)
    ├── automation.js    create wizard (both steps)
    ├── running.js       live progress + simulator
    ├── history.js       list + detail (responsive log)
    └── settings.js      theme / connection / reset
```

---

## Responsive system (how it adapts)

- **Fluid-first:** `clamp()` typography/spacing/padding, `minmax(0,1fr)` grids,
  `min()`-guarded `auto-fit` grids, container-driven home cards.
- **Shell:** compact sidebar ≥ 1024px (collapsible); top bar + bottom
  navigation < 1024px. Bottom nav is the same 3 destinations as the sidebar —
  one product, adapted presentation (Android-app friendly).
- **Breakpoints tuned for:** 320 / 360–480 / 481–767 / 768–1023 / 1024–1439 /
  1440–1919 / 1920+ (controlled max-width expansion, never a floating column).
- **Workflow pages** (create, running) use a centered `container--workflow`
  (860px) with a sticky bottom action bar on mobile (safe-area aware).
- **Step 2 split:** editor | preview go two-column only at ≥ 900px so both
  stay comfortable; stacked with sticky Start below on smaller screens.
- **Dialogs:** centered modal on desktop → bottom sheet < 640px → top-anchored
  scrollable sheet in landscape/short heights.
- **Detail logs:** table on desktop, stacked cards < 640px — no horizontal
  table scrolling on phones.
- Landscape + short viewport heights handled explicitly; `min-height` (not
  `100vh`); `safe-area-inset` on top bar, bottom nav, sticky bars and sheets.
- `prefers-reduced-motion` respected; focus-visible rings; ≥ 44px touch
  targets (48px on coarse pointers); nothing depends on hover.

---

## Backend integration points

Everything data-related flows through one facade in `js/store.js`:
`window.Store.api.*`. Today it is backed by in-memory/localStorage demo data so
the whole product is usable offline. To connect a real backend, replace the
**bodies** of these methods with `fetch()` calls — the UI never talks to the
network directly:

| UI need | API method |
|---|---|
| WhatsApp connection state | `getWhatsAppStatus` |
| Connect / reconnect | `connectWhatsApp` |
| Contact validation (rows → ready/problems) | `validateContacts` |
| CSV parsing (client-side instant feedback) | `Store.csvToRows` |
| Templates | `listTemplates`, `saveTemplate` |
| Automations | `listAutomations`, `getAutomation`, `createAutomation` |
| Live progress (poll agent status) | `tickAutomation` |
| Pause / resume / stop | `pauseAutomation`, `resumeAutomation`, `stopAutomation` |
| Contact log (paginated detail) | `getContactLog` |
| Theme / sidebar state | `setTheme`, `setSidebarCollapsed` |

Notes:

- `tickAutomation` is a **client-side simulator** (in `running.js` a `setInterval`
  polls it) — replace with a real poll of the agent's status endpoint. The
  screen already renders any `status` the backend reports
  (`running|paused|stopped|completed`).
- XLS/XLSX **parsing happens on the backend**; the UI accepts the files and the
  demo generates sample rows so the validation flow is fully visible. CSV is
  parsed client-side for instant feedback.
- Mock/seed data lives in one place (`defaults()` / `sampleAutomations()` in
  `store.js`) so it is trivial to swap out.
- `history.js` renders a 50-row slice of the log as a stand-in for server-side
  pagination.

---

## Accessibility

- Semantic landmarks (`aside`, `header`, `main`, `nav`, `section` with labels),
  `aria-current` on active nav, labelled form controls, `aria-live` regions for
  dynamic lists, `role="dialog"` + focus trap + Escape, `aria-busy` on upload.
- Visible `:focus-visible` rings; keyboard-reachable upload (real `<label for>`
  + file input, drag & drop as enhancement only).
- WCAG AA contrast verified programmatically for the full palette (light + dark),
  including the white-on-green primary button in both themes.
- Status is never color-only: badges carry text and icons (e.g. `● Running`,
  `⏸ Paused`, `✓ Sent`).

---

## Verification

The repo includes an automated QA harness (Playwright) used during development:

```bash
pip install playwright && python -m playwright install chromium --with-deps
cd tools
python resp_check.py widths     # 15 widths × 9 pages: overflow / clipping / touch-size
python resp_check.py portrait   # mobile/tablet/desktop/ultrawide portrait
python resp_check.py landscape  # mobile+tablet landscape, short laptops
python flow_test.py             # full end-to-end flows (upload→start→pause→stop→complete)
python a11y_test.py             # keyboard, ESC, reduced motion, empty states, responsive logs
```

Screenshots land in `shots/`. All suites currently pass with zero failures.
