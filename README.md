# Accessibility Audit Dashboard

An accessible, full-stack sample project by **Venkata Lakshmi Kothapalli** (Full Stack Developer) — a WCAG audit dashboard for a fictional insurance portal, with severity-ranked issues, per-page scores, AA pass checks, a fix-verification workflow, and a real contrast-ratio checker. **Fictional sample data only**: no real pages, customers, or proprietary data.

![Architecture diagram](docs/architecture.svg)

## Features
- 18 fictional WCAG issues across 6 portal pages (Portal Home, Claims Dashboard, Benefits Enrollment, Premium Payment, Policy Documents, Advisor Scheduler), each mapped to a real WCAG criterion (e.g. 1.4.3 Contrast (Minimum), 2.1.1 Keyboard, 4.1.2 Name, Role, Value), a POUR principle (Perceivable / Operable / Understandable / Robust), a conformance level (A/AA), a severity (Critical / Serious / Moderate / Minor), the affected element, occurrence count, and a concrete recommendation
- **Page scoring engine**: each page starts at 100 and loses weighted points per unresolved issue (Critical −12, Serious −7, Moderate −3, Minor −1; In Progress counts half, Fixed/Verified zero). Seed scores: Policy Documents 97, Advisor Scheduler 92, Benefits Enrollment 90, Portal Home 87, Premium Payment 82, Claims Dashboard 75 — overall 87/100
- **WCAG AA pass check**: a page passes AA only when no Open/In Progress Critical or Serious A/AA issue remains (only Policy Documents passes in the seed data — 1 of 6)
- Filters for severity, principle, level, status, and page, plus keyword search; sorting by severity (default), occurrences, page, or newest — all validated, with per-field errors
- **Status workflow** with a server-enforced state machine: Open → In Progress → Fixed → Verified (Fixed can bounce back to In Progress; Verified can only reopen as a regression). Verifying requires a note saying how the fix was checked, and every move is kept in the issue history
- **Contrast checker**: enter any two hex colors and get the exact WCAG contrast ratio (relative-luminance formula) with AA/AAA verdicts, including the relaxed large-text thresholds (e.g. `#8a8a8a` on white = 3.45:1, fails AA for normal text, passes AA for large text)
- Accessible UI (the dashboard practices what it audits): labelled filters, severity/status as text tags (never color-only), live-region summary and contrast verdict, visible focus, descriptive controls

## Tech stack
React.js, TypeScript, JavaScript (ES6+), HTML5, CSS3, Node.js (built-in `http` REST API), REST APIs, WCAG accessibility. Tests use Node's built-in test runner; the same logic is structured for Jest / React Testing Library in a larger app.

## Architecture / flowchart
```mermaid
flowchart LR
  A[Audit UI<br/>React + TypeScript] -->|GET /api/issues| B[REST API<br/>Node.js, validated]
  B --> C{Scoring engine}
  C -->|severity weights| D[Page scores<br/>overall + per page]
  C -->|no open Critical/Serious A/AA| E[Passes WCAG AA]
  B --> F[Status workflow<br/>Open to Verified]
  B --> G[Contrast checker<br/>luminance, AA/AAA]
  F -->|score recomputed| D
```

## Run it (zero install)
```bash
node server/server.js
# open http://localhost:3011
```
The Node server serves a demo page (`public/index.html`) plus the API, so it runs with no dependencies. The React/TypeScript source for the same dashboard lives in `src/` (`App.tsx`, `components/AccessibilityAuditDashboard.tsx`, `types.ts`).

Try it: filter to Critical and read the four blockers; move a Claims issue to Fixed and watch the Claims score rise from 75; try to jump an Open issue straight to Verified (the API rejects it and names the allowed moves); check `#8a8a8a` on white in the contrast checker, then tick Large text.

## API
- `GET /api/meta` — severities, principles, levels, statuses, sorts, pages, transitions, summary
- `GET /api/summary` — counts by severity/principle/level/status, overall score, pages passing AA, per-page scores
- `GET /api/issues?severity=Critical&principle=Operable&status=Open&page=claims&q=keyboard&sort=occurrences` — filtered issues → `200 { total, summary, results }` or `422 { ok: false, errors }`
- `POST /api/issues/:id/status` `{ "status": "Fixed", "note": "…" }` — workflow transition (`422` for illegal moves or a missing verification note, `404` for unknown ids)
- `POST /api/contrast` `{ "foreground": "#8a8a8a", "background": "#ffffff", "largeText": false }` — WCAG ratio + AA/AAA verdict
- `GET /api/health` — `{ status: "ok", sampleDataOnly: true }`

## Tests
```bash
npm test   # node --test tests/audit.test.js
```
15 tests cover the seed audit and summary counts, combined filters and keyword search, per-field validation, exact page scores (Claims 75, Documents 97), the AA pass rule, legal/illegal status transitions, the verification-note requirement, score/AA changes after fixes, and the contrast math (black on white = 21:1, identical colors = 1:1, large-text thresholds, hex validation).

## What this demonstrates
One shared core (`lib/audit.js`) used by the API and tests, so scores, AA pass checks and the issue list can never disagree; an explainable scoring model (named severity weights, half credit while a fix is in progress); a status state machine that prevents "verified" without evidence; real WCAG contrast computation instead of a lookup table; and an audit UI that is itself accessible — the core patterns behind accessibility programs in insurance and finance portals.
