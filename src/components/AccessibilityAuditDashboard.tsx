import { useEffect, useState } from "react";
import type { AuditIssue, AuditSummary, ContrastResult, Severity, Status } from "../types";

const SEVERITIES: Severity[] = ["Critical", "Serious", "Moderate", "Minor"];
const STATUSES: Status[] = ["Open", "In Progress", "Fixed", "Verified"];

// Accessible audit dashboard: severity/status are always text tags (never
// color-only), filters are labelled, and the summary is a live region.
export default function AccessibilityAuditDashboard() {
  const [issues, setIssues] = useState<AuditIssue[]>([]);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [severity, setSeverity] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [contrast, setContrast] = useState<ContrastResult | null>(null);

  async function load() {
    const params = new URLSearchParams();
    if (severity) params.set("severity", severity);
    if (status) params.set("status", status);
    if (query) params.set("q", query);
    const data = await (await fetch(`/api/issues?${params}`)).json();
    if (data.ok) { setIssues(data.results); setSummary(data.summary); setError(""); }
    else setError(Object.values(data.errors).join(" "));
  }
  useEffect(() => { load(); }, [severity, status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function move(issue: AuditIssue, next: Status) {
    const note = next === "Verified" ? window.prompt("How was the fix verified?") ?? "" : "";
    const res = await fetch(`/api/issues/${issue.id}/status`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next, note }),
    });
    const out = await res.json();
    if (out.ok) load(); else setError(Object.values(out.errors).join(" "));
  }

  async function checkContrast(foreground: string, background: string, largeText: boolean) {
    const out = await (await fetch("/api/contrast", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ foreground, background, largeText }),
    })).json();
    if (out.ok) setContrast(out); else setError(Object.values(out.errors).join(" "));
  }

  return (
    <main>
      <h1>Accessibility Audit Dashboard</h1>
      <p aria-live="polite">
        {summary
          ? `Overall score ${summary.overallScore}/100. ${summary.pagesPassingAA} of ${summary.pages.length} pages pass WCAG AA. ` +
            `${summary.open} open, ${summary.inProgress} in progress, ${summary.fixed} fixed, ${summary.verified} verified.`
          : "Loading audit…"}
      </p>
      {error && <p role="alert">{error}</p>}

      <form onSubmit={(e) => { e.preventDefault(); load(); }} aria-label="Filter issues">
        <label>Severity{" "}
          <select value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="">All severities</option>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select></label>
        <label>Status{" "}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select></label>
        <label>Search{" "}
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="contrast, keyboard…" /></label>
        <button type="submit">Apply filters</button>
      </form>

      <ul>
        {issues.map((i) => (
          <li key={i.id}>
            <strong>{i.severity}</strong> · {i.status} · WCAG {i.criterion} (Level {i.level}, {i.principle})
            <h2>{i.id}: {i.title}</h2>
            <p>{i.page} — {i.element} — {i.occurrences} occurrence{i.occurrences === 1 ? "" : "s"}</p>
            <p>Recommendation: {i.recommendation}</p>
            <label>Move {i.id} to{" "}
              <select defaultValue="" onChange={(e) => e.target.value && move(i, e.target.value as Status)}>
                <option value="">Choose status…</option>
                {STATUSES.filter((s) => s !== i.status).map((s) => <option key={s}>{s}</option>)}
              </select></label>
          </li>
        ))}
      </ul>

      <section aria-labelledby="contrast-heading">
        <h2 id="contrast-heading">Contrast checker</h2>
        <button type="button" onClick={() => checkContrast("#8a8a8a", "#ffffff", false)}>
          Check #8a8a8a on white
        </button>
        <p aria-live="polite">{contrast ? `${contrast.ratio}:1 — ${contrast.verdict}` : ""}</p>
      </section>
    </main>
  );
}
