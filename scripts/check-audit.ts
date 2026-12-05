#!/usr/bin/env node

/**
 * Full-tree npm audit gate with a checked exception list. High and critical
 * advisories fail CI unless `audit-exceptions.json` has a valid, unexpired
 * entry. `--report` and `--today` keep the gate testable without a network call.
 */

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";
import type { Advisory } from "./lib/audit-report.ts";
import { advisoryNodes, BLOCKING_SEVERITIES, isRecord } from "./lib/audit-report.ts";

/** Shape of the ISO calendar day used by `expires` and `--today`. */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** One validated exception from the tracked JSON file. */
interface AuditException {
  id: string;
  expires: string;
  owner: string;
  reason: string;
  impact: string;
}

/**
 * Print a failure and stop the process.
 * @param message - line to print
 * @returns never
 */
function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

/**
 * Read a `--name value` or `--name=value` option.
 * @param args - command-line arguments
 * @param name - option name including dashes
 * @returns option value, or undefined when absent
 */
const option = (args: string[], name: string): string | undefined => {
  const inline = args.find((arg) => arg.startsWith(`${name}=`));
  if (inline !== undefined) {
    return inline.slice(name.length + 1);
  }
  const index = args.indexOf(name);
  const value = index === -1 ? undefined : args[index + 1];
  return value === undefined || value.startsWith("--") ? undefined : value;
};

/**
 * Read and parse a JSON file, or stop with an actionable message.
 * @param path - repository-relative or absolute file path
 * @param label - name used in the failure message
 * @returns parsed value
 */
const readJson = (path: string, label: string): unknown => {
  if (!existsSync(path)) {
    fail(`[FAIL] Cannot read ${label} '${path}': file not found.`);
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`[FAIL] Cannot read ${label} '${path}': ${error instanceof Error ? error.message : String(error)}`);
  }
};

/**
 * Load the audit report from an injected file or from a forced full-tree audit.
 * @param reportPath - injected report path, or undefined for a live audit
 * @returns parsed audit report
 */
const readReport = (reportPath: string | undefined): unknown => {
  if (reportPath !== undefined) {
    return readJson(reportPath, "audit report");
  }
  const result = spawnSync("npm audit --json --include=prod --include=dev", {
    encoding: "utf8",
    shell: true,
    // Ignore local env that would disable or narrow the audit.
    env: { ...process.env, NODE_ENV: "development", npm_config_audit: "true", npm_config_omit: "" },
  });
  const text = (result.stdout ?? "").trim();
  if (result.error !== undefined || text === "") {
    fail(`[FAIL] Cannot read npm audit report: ${result.error?.message ?? "no JSON output"}.`);
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    fail(`[FAIL] Cannot read npm audit report: ${error instanceof Error ? error.message : String(error)}`);
  }
};

/**
 * Check that a calendar day exists, not just that it matches the pattern.
 * @param value - ISO date string
 * @returns true for a real date that round-trips unchanged
 */
const isRealDate = (value: string): boolean => {
  if (!DATE_PATTERN.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

/**
 * Validate the exception file against the current date.
 * @param raw - parsed exception file
 * @param today - current calendar day
 * @returns exceptions keyed by advisory id
 */
const parseExceptions = (raw: unknown, today: string): Map<string, AuditException> => {
  if (!isRecord(raw)) {
    fail("[FAIL] Invalid exceptions file: expected an object.");
  }
  const entries = raw.exceptions;
  if (!Array.isArray(entries)) {
    fail("[FAIL] Invalid exceptions file: expected an exceptions array.");
  }
  const exceptions = new Map<string, AuditException>();
  for (const value of entries) {
    if (!isRecord(value)) {
      fail("[FAIL] Invalid exception: expected an object.");
    }
    const text = (field: unknown): string => (typeof field === "string" ? field : "");
    const entry: AuditException = {
      id: text(value.id),
      expires: text(value.expires),
      owner: text(value.owner),
      reason: text(value.reason),
      impact: text(value.impact),
    };
    if (Object.values(entry).some((field) => field.trim() === "")) {
      fail("[FAIL] Invalid exception: id, expires, owner, reason and impact are required.");
    }
    if (!isRealDate(entry.expires)) {
      fail("[FAIL] Invalid exception: expires must be a real YYYY-MM-DD date.");
    }
    if (entry.expires < today) {
      fail(`[FAIL] Exception ${entry.id} expired on ${entry.expires}; remove or renew it.`);
    }
    if (exceptions.has(entry.id)) {
      fail(`[FAIL] Duplicate exception for ${entry.id}.`);
    }
    exceptions.set(entry.id, entry);
  }
  return exceptions;
};

/**
 * Find blocking advisories without a valid exception and stale exceptions.
 * @param advisories - unique advisory nodes keyed by id
 * @param exceptions - validated exceptions
 * @returns failure lines, empty when the gate passes
 */
const evaluate = (advisories: Map<string, Advisory>, exceptions: Map<string, AuditException>): string[] => {
  const failures: string[] = [];
  for (const [id, advisory] of advisories) {
    if (BLOCKING_SEVERITIES.has(advisory.severity) && !exceptions.has(id)) {
      failures.push(`[FAIL] ${id} (${advisory.severity}, ${advisory.package}) has no valid exception.`);
    }
  }
  for (const id of exceptions.keys()) {
    if (!advisories.has(id)) {
      failures.push(`[FAIL] Exception ${id} is stale: no such advisory in the report; remove it.`);
    }
  }
  return failures;
};

/**
 * Print the lower-severity advisories that do not block CI.
 * @param advisories - unique advisory nodes keyed by id
 * @returns void
 */
const reportNonBlocking = (advisories: Map<string, Advisory>): void => {
  const counts = new Map<string, number>();
  for (const advisory of advisories.values()) {
    if (!BLOCKING_SEVERITIES.has(advisory.severity)) {
      counts.set(advisory.severity, (counts.get(advisory.severity) ?? 0) + 1);
    }
  }
  if (counts.size === 0) {
    return;
  }
  const parts = [...counts].map(([severity, count]) => `${severity}: ${count}`).join(", ");
  console.log(`[INFO] non-blocking advisories: ${parts}`);
};

const args = process.argv.slice(2);
const reportPath = option(args, "--report");
const exceptionsPath = option(args, "--exceptions") ?? "audit-exceptions.json";
const today = option(args, "--today") ?? new Date().toISOString().slice(0, 10);
if (!isRealDate(today)) {
  fail(`[FAIL] Invalid --today '${today}'; expected YYYY-MM-DD.`);
}

let advisories: Map<string, Advisory>;
try {
  advisories = advisoryNodes(readReport(reportPath));
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
const exceptions = parseExceptions(readJson(exceptionsPath, "exceptions file"), today);
const failures = evaluate(advisories, exceptions);
if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure);
  }
  process.exit(1);
}

reportNonBlocking(advisories);
console.log(
  `[OK] check-audit: ${advisories.size} advisory node(s), ${exceptions.size} valid exception(s), no blocking gaps.`,
);
