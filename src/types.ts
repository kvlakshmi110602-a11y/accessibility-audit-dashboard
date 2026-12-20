export type Severity = "Critical" | "Serious" | "Moderate" | "Minor";
export type Principle = "Perceivable" | "Operable" | "Understandable" | "Robust";
export type Level = "A" | "AA" | "AAA";
export type Status = "Open" | "In Progress" | "Fixed" | "Verified";

export interface AuditIssue {
  id: string;
  pageId: string;
  page: string;
  criterion: string; // e.g. "1.4.3 Contrast (Minimum)"
  principle: Principle;
  level: Level;
  severity: Severity;
  status: Status;
  element: string;
  title: string;
  recommendation: string;
  occurrences: number;
  firstFound: string;
  history: { status: Status; note: string; at: string }[];
}

export interface PageScore {
  id: string; name: string; path: string;
  score: number; passesAA: boolean; open: number;
}

export interface AuditSummary {
  total: number; open: number; inProgress: number; fixed: number; verified: number;
  bySeverity: Record<Severity, number>;
  byPrinciple: Record<Principle, number>;
  overallScore: number; pagesPassingAA: number; pages: PageScore[];
}

export interface ContrastResult {
  ratio: number; passesAA: boolean; passesAAA: boolean;
  requiredAA: number; requiredAAA: number; verdict: string;
}
