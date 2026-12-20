"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const a = require("../lib/audit");
beforeEach(() => a.reset());

test("seed audit has 18 issues across 6 pages with a summary", () => {
  const s = a.summarize();
  assert.equal(s.total, 18);
  assert.equal(s.pages.length, 6);
  assert.equal(s.bySeverity.Critical + s.bySeverity.Serious + s.bySeverity.Moderate + s.bySeverity.Minor, 18);
  assert.ok(s.overallScore > 0 && s.overallScore < 100);
});

test("severity filter and default severity sort (Critical first)", () => {
  const out = a.listIssues({});
  assert.equal(out.results[0].severity, "Critical");
  const crit = a.listIssues({ severity: "Critical" });
  assert.ok(crit.results.every((i) => i.severity === "Critical"));
  assert.equal(crit.total, a.summarize().bySeverity.Critical);
});

test("combined filters: page + status, principle, level, keyword search", () => {
  assert.ok(a.listIssues({ page: "claims", status: "Open" }).results.every((i) => i.pageId === "claims" && i.status === "Open"));
  assert.ok(a.listIssues({ principle: "Operable" }).results.every((i) => i.principle === "Operable"));
  assert.ok(a.listIssues({ q: "contrast" }).results.every((i) => /contrast/i.test(i.criterion + i.title)));
});

test("invalid filter values return per-field errors", () => {
  const out = a.listIssues({ severity: "Blocker", page: "nope", sort: "random" });
  assert.equal(out.ok, false);
  assert.ok(out.errors.severity && out.errors.page && out.errors.sort);
});

test("page score deducts by severity, half when In Progress, zero when Fixed", () => {
  // Claims: Serious Open (7) + Critical Open (12) + Critical In Progress (6) = 25 → 75
  assert.equal(a.pageScore("claims"), 75);
  // Documents: Moderate Open (3) + Minor Verified (0) → 97
  assert.equal(a.pageScore("documents"), 97);
});

test("passesAA requires no open Critical/Serious A or AA issue", () => {
  assert.equal(a.passesAA("documents"), true); // only a Moderate open
  assert.equal(a.passesAA("claims"), false);
  const s = a.summarize();
  assert.equal(s.pagesPassingAA, s.pages.filter((p) => p.passesAA).length);
});

test("valid transition Open → In Progress → Fixed → Verified with history", () => {
  const id = a.listIssues({ status: "Open" }).results[0].id;
  assert.equal(a.updateStatus(id, "In Progress", "Started").ok, true);
  assert.equal(a.updateStatus(id, "Fixed", "Patched").ok, true);
  const done = a.updateStatus(id, "Verified", "Checked with keyboard + screen reader");
  assert.equal(done.ok, true);
  assert.equal(done.issue.history.length, 4);
});

test("illegal transitions are rejected with the allowed moves named", () => {
  const open = a.listIssues({ status: "Open" }).results[0];
  const out = a.updateStatus(open.id, "Verified", "skip ahead");
  assert.equal(out.ok, false); assert.equal(out.status, 422);
  assert.match(out.errors.status, /allowed: In Progress, Fixed/);
  const verified = a.listIssues({ status: "Verified" }).results[0];
  assert.equal(a.updateStatus(verified.id, "Fixed", "x").ok, false);
  assert.equal(a.updateStatus(verified.id, "Open", "Regression found").ok, true); // reopen
});

test("Verified requires a verification note; same-status is an error", () => {
  const fixed = a.listIssues({ status: "Fixed" }).results[0];
  assert.ok(a.updateStatus(fixed.id, "Verified", "").errors.note);
  assert.ok(a.updateStatus(fixed.id, "Fixed", "again").errors.status);
});

test("unknown issue id returns 404", () => {
  const out = a.updateStatus("A11Y-999", "Fixed", "x");
  assert.equal(out.ok, false); assert.equal(out.status, 404);
});

test("fixing issues raises the page score and can flip AA pass", () => {
  const before = a.pageScore("payment");
  for (const i of a.listIssues({ page: "payment" }).results) {
    if (i.status === "Open" || i.status === "In Progress") a.updateStatus(i.id, "Fixed", "fixed");
  }
  assert.ok(a.pageScore("payment") > before);
  assert.equal(a.passesAA("payment"), true);
});

test("contrast ratio: black on white is 21:1, same color is 1:1", () => {
  assert.ok(Math.abs(a.contrastRatio("#000000", "#ffffff") - 21) < 0.01);
  assert.ok(Math.abs(a.contrastRatio("#c8102e", "#c8102e") - 1) < 0.001);
  assert.equal(a.contrastRatio("red", "#fff"), null);
});

test("contrast checker applies AA/AAA thresholds, relaxed for large text", () => {
  const dark = a.checkContrast({ foreground: "#16130e", background: "#ffffff" });
  assert.equal(dark.passesAA, true); assert.equal(dark.passesAAA, true);
  const grey = a.checkContrast({ foreground: "#8a8a8a", background: "#ffffff" });
  assert.equal(grey.passesAA, false); // ~3.45:1, fails normal text
  const greyLarge = a.checkContrast({ foreground: "#8a8a8a", background: "#ffffff", largeText: true });
  assert.equal(greyLarge.passesAA, true); // large text needs only 3:1
  assert.equal(greyLarge.passesAAA, false);
});

test("contrast checker validates hex input per field", () => {
  const out = a.checkContrast({ foreground: "blue", background: "#12" });
  assert.equal(out.ok, false);
  assert.ok(out.errors.foreground && out.errors.background);
});

test("occurrences sort puts the most widespread issue first", () => {
  const out = a.listIssues({ sort: "occurrences" });
  assert.equal(out.results[0].occurrences, 30); // calendar date grid
});
