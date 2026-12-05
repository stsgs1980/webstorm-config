/**
 * Pure extraction of advisory nodes from an npm audit v2 report. Keeping this
 * logic separate makes the CLI gate small and lets fixtures use the real report
 * shape without a network call.
 */

/** One advisory node with a stable identifier. */
export interface Advisory {
  /** GHSA id, numeric npm advisory id, or a package/title/range composite. */
  id: string;
  /** Severity attached to the advisory itself, not to the parent package. */
  severity: string;
  /** Package the advisory was reported against. */
  package: string;
}

/** Severity levels that block the build. */
export const BLOCKING_SEVERITIES = new Set(["high", "critical"]);

/**
 * Narrow an unknown JSON value to a plain object.
 * @param value - parsed value
 * @returns true for an object that is not an array
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Numeric order used to keep the strongest severity when ids collide.
 * @param severity - npm severity name
 * @returns rank from 0 (info) to 4 (critical)
 */
const severityRank = (severity: string): number => {
  const ranks: Record<string, number> = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };
  return ranks[severity] ?? 0;
};

/**
 * Derive a stable id; a bare package name is never used, because that would
 * suppress every advisory for the package.
 * @param entry - one object from the `via` array
 * @param name - parent package name
 * @returns stable advisory identifier
 */
const advisoryId = (entry: Record<string, unknown>, name: string): string => {
  const url = typeof entry.url === "string" ? entry.url : "";
  const ghsa = /GHSA-[a-z0-9-]+/i.exec(url)?.[0];
  if (ghsa !== undefined) {
    return ghsa;
  }
  if (typeof entry.source === "string" && entry.source.trim() !== "") {
    return entry.source.trim();
  }
  if (typeof entry.source === "number") {
    return `npm-${entry.source}`;
  }
  const title = typeof entry.title === "string" ? entry.title : "";
  const range = typeof entry.range === "string" ? entry.range : "";
  return [name, title, range].filter((part) => part !== "").join(":");
};

/**
 * Normalize an npm audit v2 report into unique advisory nodes keyed by id.
 * @param raw - parsed npm audit report
 * @returns advisory nodes keyed by stable id
 */
export function advisoryNodes(raw: unknown): Map<string, Advisory> {
  if (!isRecord(raw) || raw.auditReportVersion !== 2) {
    throw new Error("[FAIL] Invalid audit report: expected a version 2 report.");
  }
  if (!isRecord(raw.vulnerabilities) || !isRecord(raw.metadata)) {
    throw new Error("[FAIL] Invalid audit report: expected vulnerabilities and metadata objects.");
  }
  const nodes = new Map<string, Advisory>();
  for (const [name, value] of Object.entries(raw.vulnerabilities)) {
    if (!isRecord(value)) {
      throw new Error(`[FAIL] Invalid audit report entry for ${name}.`);
    }
    const via = Array.isArray(value.via) ? value.via : [];
    const parent = typeof value.severity === "string" ? value.severity : "info";
    for (const item of via) {
      // String entries are metavulnerability names: the referenced package
      // carries the real advisory object elsewhere in the same report.
      if (!isRecord(item)) {
        continue;
      }
      const severity = typeof item.severity === "string" ? item.severity : parent;
      const id = advisoryId(item, name);
      const current = nodes.get(id);
      if (current === undefined || severityRank(severity) > severityRank(current.severity)) {
        nodes.set(id, { id, severity, package: name });
      }
    }
  }
  return nodes;
}
