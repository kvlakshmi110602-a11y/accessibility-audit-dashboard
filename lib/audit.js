// Accessibility Audit Dashboard — shared core.
// Fictional sample audit of an insurance portal. No real pages, customers or data.
"use strict";

const SEVERITIES = ["Critical", "Serious", "Moderate", "Minor"];
const PRINCIPLES = ["Perceivable", "Operable", "Understandable", "Robust"];
const LEVELS = ["A", "AA", "AAA"];
const STATUSES = ["Open", "In Progress", "Fixed", "Verified"];
const SORTS = ["severity", "page", "newest", "occurrences"];
// Score deductions for an Open issue; In Progress counts half, Fixed/Verified zero.
const DEDUCTIONS = { Critical: 12, Serious: 7, Moderate: 3, Minor: 1 };
// Allowed status transitions. Verified can only reopen (a regression).
const TRANSITIONS = {
  "Open": ["In Progress", "Fixed"],
  "In Progress": ["Open", "Fixed"],
  "Fixed": ["Verified", "In Progress"],
  "Verified": ["Open"],
};

const PAGES = [
  { id: "home", name: "Portal Home", path: "/home" },
  { id: "claims", name: "Claims Dashboard", path: "/claims" },
  { id: "benefits", name: "Benefits Enrollment", path: "/benefits/enroll" },
  { id: "payment", name: "Premium Payment", path: "/billing/pay" },
  { id: "documents", name: "Policy Documents", path: "/documents" },
  { id: "advisor", name: "Advisor Scheduler", path: "/advisor/schedule" },
];

let seq = 0;
function issue(pageId, criterion, principle, level, severity, status, element, title, recommendation, occurrences, found) {
  seq += 1;
  return {
    id: "A11Y-" + String(seq).padStart(3, "0"), pageId, criterion, principle, level,
    severity, status, element, title, recommendation, occurrences,
    firstFound: found, history: [{ status, note: "Found in sample audit", at: found }],
  };
}

function seedIssues() {
  seq = 0;
  return [
    issue("home", "1.4.3 Contrast (Minimum)", "Perceivable", "AA", "Serious", "Open", "Hero subheading", "Hero text contrast is 3.1:1, below the 4.5:1 AA minimum", "Darken the hero text or add a solid overlay so contrast reaches at least 4.5:1", 1, "2026-12-12"),
    issue("home", "1.1.1 Non-text Content", "Perceivable", "A", "Critical", "In Progress", "Promo banner image", "Informative banner image has empty alt text", "Give the image alt text that conveys the offer, or mark it decorative if the text beside it says the same thing", 3, "2026-12-12"),
    issue("home", "2.4.6 Headings and Labels", "Operable", "AA", "Moderate", "Fixed", "Section headings", "Two sections skip from h2 to h4", "Use heading levels in order so screen-reader navigation matches the visual outline", 2, "2026-12-12"),
    issue("claims", "1.4.1 Use of Color", "Perceivable", "A", "Serious", "Open", "Claim status pills", "Claim status is shown by color alone (green/amber/red)", "Add the status as text inside each pill, never color-only", 14, "2026-12-13"),
    issue("claims", "4.1.2 Name, Role, Value", "Robust", "A", "Critical", "Open", "Filter toggle buttons", "Toggle buttons do not expose aria-pressed state", "Use a real button with aria-pressed so assistive tech announces the on/off state", 6, "2026-12-13"),
    issue("claims", "2.1.1 Keyboard", "Operable", "A", "Critical", "In Progress", "Claim row actions menu", "Row actions menu cannot be opened with the keyboard", "Make the menu a button, support Enter/Space/Escape and arrow keys, and return focus on close", 9, "2026-12-13"),
    issue("benefits", "3.3.1 Error Identification", "Understandable", "A", "Serious", "Open", "Enrollment form errors", "Form errors are listed at the top but not linked to their fields", "Associate each error with its field using aria-describedby and move focus to the error summary", 5, "2026-12-14"),
    issue("benefits", "1.3.1 Info and Relationships", "Perceivable", "A", "Serious", "Fixed", "Plan comparison table", "Comparison table has no header cells", "Use th with scope=\"col\"/\"row\" so screen readers announce plan and feature for each cell", 1, "2026-12-14"),
    issue("benefits", "3.3.2 Labels or Instructions", "Understandable", "A", "Moderate", "Open", "Dependent date-of-birth fields", "Date fields do not state the expected format", "Add visible format instructions (MM/DD/YYYY) and link them with aria-describedby", 4, "2026-12-14"),
    issue("payment", "1.4.3 Contrast (Minimum)", "Perceivable", "AA", "Moderate", "Open", "Disabled-looking helper text", "Helper text contrast is 2.8:1", "Raise helper text to at least 4.5:1; only truly disabled controls are exempt", 7, "2026-12-15"),
    issue("payment", "2.4.7 Focus Visible", "Operable", "AA", "Serious", "In Progress", "Card number inputs", "Focus outline was removed on payment inputs", "Restore a visible focus indicator with at least 3:1 contrast against the background", 3, "2026-12-15"),
    issue("payment", "3.3.1 Error Identification", "Understandable", "A", "Critical", "Open", "Card validation message", "Invalid card is announced only by a red border", "Add a text error message, aria-invalid, and a live-region announcement", 1, "2026-12-15"),
    issue("documents", "2.4.4 Link Purpose (In Context)", "Operable", "A", "Moderate", "Open", "Document download links", "Twelve links all read “Download” with no document name", "Name each link with its document, e.g. “Download Policy Summary (PDF)”", 12, "2026-12-16"),
    issue("documents", "1.4.10 Reflow", "Perceivable", "AA", "Minor", "Verified", "Document table at 320px", "Table required horizontal scrolling at 320px width", "Stack rows into cards below 480px so content reflows without two-dimensional scrolling", 1, "2026-12-16"),
    issue("advisor", "2.1.1 Keyboard", "Operable", "A", "Serious", "Open", "Calendar date grid", "Date grid is mouse-only; days are clickable divs", "Use buttons in a grid with roving tabindex and arrow-key navigation", 30, "2026-12-17"),
    issue("advisor", "4.1.3 Status Messages", "Robust", "AA", "Moderate", "Fixed", "Booking confirmation", "Confirmation toast is not announced to screen readers", "Put the confirmation in an aria-live=\"polite\" region", 1, "2026-12-17"),
    issue("advisor", "1.4.11 Non-text Contrast", "Perceivable", "AA", "Minor", "Open", "Available-slot borders", "Slot borders are 1.6:1 against the background", "Darken interactive borders to at least 3:1", 18, "2026-12-17"),
    issue("home", "2.4.1 Bypass Blocks", "Operable", "A", "Minor", "Verified", "Skip link", "No skip-to-content link on the home page", "Add a skip link as the first focusable element", 1, "2026-12-12"),
  ];
}

let issues = seedIssues();
function reset() { issues = seedIssues(); return issues; }
function pageName(id) { const p = PAGES.find((x) => x.id === id); return p ? p.name : id; }

// Page score: 100 minus weighted deductions (In Progress = half), floored at 0.
function pageScore(pageId, list = issues) {
  let deduction = 0;
  for (const i of list) {
    if (i.pageId !== pageId || i.status === "Fixed" || i.status === "Verified") continue;
    deduction += DEDUCTIONS[i.severity] * (i.status === "In Progress" ? 0.5 : 1);
  }
  return Math.max(0, Math.round(100 - deduction));
}

// A page "passes AA" when no Open/In Progress Critical or Serious A/AA issue remains.
function passesAA(pageId, list = issues) {
  return !list.some((i) => i.pageId === pageId && i.level !== "AAA" &&
    (i.severity === "Critical" || i.severity === "Serious") &&
    (i.status === "Open" || i.status === "In Progress"));
}

function summarize(list = issues) {
  const count = (fn) => list.filter(fn).length;
  const by = (key, values) => Object.fromEntries(values.map((v) => [v, count((i) => i[key] === v)]));
  const pages = PAGES.map((p) => ({
    ...p, score: pageScore(p.id, list), passesAA: passesAA(p.id, list),
    open: count((i) => i.pageId === p.id && (i.status === "Open" || i.status === "In Progress")),
  }));
  return {
    total: list.length,
    open: count((i) => i.status === "Open"),
    inProgress: count((i) => i.status === "In Progress"),
    fixed: count((i) => i.status === "Fixed"),
    verified: count((i) => i.status === "Verified"),
    bySeverity: by("severity", SEVERITIES),
    byPrinciple: by("principle", PRINCIPLES),
    byLevel: by("level", LEVELS),
    byStatus: by("status", STATUSES),
    overallScore: Math.round(pages.reduce((s, p) => s + p.score, 0) / pages.length),
    pagesPassingAA: pages.filter((p) => p.passesAA).length,
    pages,
  };
}

function validateQuery(q = {}) {
  const errors = {};
  const check = (field, values) => { if (q[field] && !values.includes(q[field])) errors[field] = `must be one of: ${values.join(", ")}`; };
  check("severity", SEVERITIES); check("principle", PRINCIPLES);
  check("level", LEVELS); check("status", STATUSES); check("sort", SORTS);
  if (q.page && !PAGES.some((p) => p.id === q.page)) errors.page = "unknown page id";
  return errors;
}

function listIssues(q = {}) {
  const errors = validateQuery(q);
  if (Object.keys(errors).length) return { ok: false, errors };
  let out = issues.slice();
  if (q.severity) out = out.filter((i) => i.severity === q.severity);
  if (q.principle) out = out.filter((i) => i.principle === q.principle);
  if (q.level) out = out.filter((i) => i.level === q.level);
  if (q.status) out = out.filter((i) => i.status === q.status);
  if (q.page) out = out.filter((i) => i.pageId === q.page);
  if (q.q) {
    const needle = String(q.q).toLowerCase();
    out = out.filter((i) => [i.id, i.criterion, i.element, i.title, pageName(i.pageId)]
      .join(" ").toLowerCase().includes(needle));
  }
  const sevRank = (i) => SEVERITIES.indexOf(i.severity);
  const sort = q.sort || "severity";
  if (sort === "severity") out.sort((a, b) => sevRank(a) - sevRank(b) || b.occurrences - a.occurrences);
  if (sort === "page") out.sort((a, b) => pageName(a.pageId).localeCompare(pageName(b.pageId)) || sevRank(a) - sevRank(b));
  if (sort === "newest") out.sort((a, b) => b.firstFound.localeCompare(a.firstFound) || sevRank(a) - sevRank(b));
  if (sort === "occurrences") out.sort((a, b) => b.occurrences - a.occurrences);
  return { ok: true, total: out.length, summary: summarize(), results: out.map((i) => ({ ...i, page: pageName(i.pageId) })) };
}

function updateStatus(id, status, note) {
  const item = issues.find((i) => i.id === id);
  if (!item) return { ok: false, status: 404, errors: { id: "issue not found" } };
  const errors = {};
  if (!STATUSES.includes(status)) errors.status = `must be one of: ${STATUSES.join(", ")}`;
  else if (status === item.status) errors.status = `issue is already ${status}`;
  else if (!TRANSITIONS[item.status].includes(status)) {
    errors.status = `cannot move ${item.status} → ${status}; allowed: ${TRANSITIONS[item.status].join(", ")}`;
  }
  if (status === "Verified" && !(note && String(note).trim())) errors.note = "a verification note is required (how was the fix checked?)";
  if (Object.keys(errors).length) return { ok: false, status: 422, errors };
  item.status = status;
  item.history.push({ status, note: String(note || "").trim() || `Moved to ${status}`, at: new Date().toISOString().slice(0, 10) });
  return { ok: true, issue: { ...item, page: pageName(item.pageId) }, summary: summarize() };
}

// --- WCAG contrast checker (real computation, WCAG 2.x relative luminance) ---
function parseHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function luminance([r, g, b]) {
  const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
function contrastRatio(fg, bg) {
  const a = parseHex(fg), b = parseHex(bg);
  if (!a || !b) return null;
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
function checkContrast({ foreground, background, largeText = false } = {}) {
  const errors = {};
  if (!parseHex(foreground)) errors.foreground = "must be a 6-digit hex color, e.g. #16130e";
  if (!parseHex(background)) errors.background = "must be a 6-digit hex color, e.g. #ffffff";
  if (Object.keys(errors).length) return { ok: false, errors };
  const ratio = contrastRatio(foreground, background);
  const aaNeed = largeText ? 3 : 4.5, aaaNeed = largeText ? 4.5 : 7;
  return {
    ok: true, foreground, background, largeText: Boolean(largeText),
    ratio: Math.round(ratio * 100) / 100,
    passesAA: ratio >= aaNeed, passesAAA: ratio >= aaaNeed,
    requiredAA: aaNeed, requiredAAA: aaaNeed,
    verdict: ratio >= aaaNeed ? "Passes AAA" : ratio >= aaNeed ? "Passes AA" : "Fails AA — darken the text or lighten the background",
  };
}

module.exports = {
  SEVERITIES, PRINCIPLES, LEVELS, STATUSES, SORTS, DEDUCTIONS, TRANSITIONS, PAGES,
  reset, summarize, listIssues, updateStatus, pageScore, passesAA,
  contrastRatio, checkContrast, pageName,
};
