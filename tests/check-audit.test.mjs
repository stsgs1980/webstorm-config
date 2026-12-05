// noinspection GrazieInspection,GrazieStyle
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
// noinspection NpmUsedModulesInstalled
import { afterEach, describe, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("../scripts/check-audit.ts", import.meta.url));
const REPO = fileURLToPath(new URL("..", import.meta.url));
const TODAY = "2026-12-05";

/** Temp directories created by the current test, removed in afterEach. */
const tempDirs = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

/**
 * New temp directory, auto-removed after the test.
 * @returns {string} directory path
 */
const newDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "check-audit-"));
  tempDirs.push(dir);
  return dir;
};

/**
 * npm audit v2 report with realistic top-level fields.
 * @param {Record<string, unknown>} vulnerabilities - vulnerability map
 * @param {number} [version] - report version
 * @returns {Record<string, unknown>} report object
 */
const report = (vulnerabilities, version = 2) => ({
  auditReportVersion: version,
  vulnerabilities,
  metadata: {
    vulnerabilities: { info: 0, low: 0, moderate: 0, high: 0, critical: 0, total: 0 },
    dependencies: { prod: 1, dev: 569, optional: 31, peer: 35, peerOptional: 0, total: 569 },
  },
});

/**
 * One advisory node in the shape npm audit actually writes it.
 * @param {string} id - GHSA identifier embedded in the advisory URL
 * @param {string} severity - per-advisory severity
 * @param {string|number} [source] - numeric npm advisory id
 * @returns {Record<string, unknown>} vulnerability entry
 */
const advisory = (id, severity, source = 1096485) => ({
  name: "tool-pkg",
  severity: "high",
  via: [
    {
      source,
      name: "tool-pkg",
      title: "test advisory",
      url: `https://github.com/advisories/${id}`,
      severity,
      range: "<1",
    },
  ],
  range: "<1",
  effects: [],
  fixAvailable: true,
});

/**
 * One exception entry with all required fields.
 * @param {string} id - GHSA identifier
 * @param {string} expires - last valid day
 * @returns {Record<string, unknown>} exception entry
 */
const exception = (id, expires) => ({
  id,
  expires,
  owner: "@maintainer",
  reason: "patched upstream in progress",
  impact: "dev-only tooling, not shipped",
});

/**
 * Run the gate against injected report and exceptions; no network involved.
 * @param {Record<string, unknown>|string} auditReport - report object or raw JSON
 * @param {Record<string, unknown>} exceptions - exceptions object
 * @param {string} [today] - override for the current date
 * @returns {{status: number, stdout: string, stderr: string}} run result
 */
const run = (auditReport, exceptions, today = TODAY) => {
  const dir = newDir();
  const reportPath = join(dir, "report.json");
  const exceptionsPath = join(dir, "exceptions.json");
  writeFileSync(reportPath, typeof auditReport === "string" ? auditReport : JSON.stringify(auditReport));
  writeFileSync(exceptionsPath, JSON.stringify(exceptions));
  try {
    const stdout = execFileSync(
      process.execPath,
      [SCRIPT, "--report", reportPath, "--exceptions", exceptionsPath, "--today", today],
      { encoding: "utf8", cwd: REPO },
    );
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    return { status: error.status ?? 1, stdout: error.stdout ?? "", stderr: error.stderr ?? "" };
  }
};

const GHSA = "GHSA-test-0001";

describe("check-audit", () => {
  it("clean report passes", () => {
    const result = run(report({}), { exceptions: [] });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[OK\]/);
  });

  it("high advisory with numeric source and GHSA url fails without exception", () => {
    const result = run(report({ "tool-pkg": advisory(GHSA, "high") }), { exceptions: [] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /GHSA-test-0001/);
    assert.equal(result.stderr.split(GHSA).length - 1, 1);
  });

  it("GHSA exception suppresses the matching advisory", () => {
    const result = run(report({ "tool-pkg": advisory(GHSA, "high") }), {
      exceptions: [exception(GHSA, "2026-12-31")],
    });
    assert.equal(result.status, 0, result.stderr);
  });

  it("package-name exception does not suppress a GHSA advisory", () => {
    const result = run(report({ "tool-pkg": advisory(GHSA, "high") }), {
      exceptions: [exception("tool-pkg", "2026-12-31")],
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /GHSA-test-0001/);
    assert.match(result.stderr, /stale/i);
  });

  it("expired exception fails", () => {
    const result = run(report({ "tool-pkg": advisory(GHSA, "high") }), {
      exceptions: [exception(GHSA, "2026-12-04")],
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /expired/);
  });

  it("malformed exception fails", () => {
    const broken = exception(GHSA, "2026-12-31");
    delete broken.owner;
    const result = run(report({ "tool-pkg": advisory(GHSA, "high") }), { exceptions: [broken] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /invalid exception/i);
  });

  it("stale exception fails", () => {
    const result = run(report({}), { exceptions: [exception("GHSA-gone-0009", "2026-12-31")] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /stale/i);
  });

  it("metavulnerability strings do not create advisory nodes", () => {
    const meta = { name: "meta-pkg", severity: "high", via: ["dep-pkg"], range: "<1", effects: [], fixAvailable: true };
    const result = run(report({ "meta-pkg": meta, "dep-pkg": advisory(GHSA, "high") }), {
      exceptions: [exception(GHSA, "2026-12-31")],
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /1 advisory node/);
  });

  it("moderate via under a high package does not block", () => {
    const result = run(report({ "tool-pkg": advisory(GHSA, "moderate") }), { exceptions: [] });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /moderate: 1/);
  });

  it("invalid report fails", () => {
    const result = run("not json", { exceptions: [] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /cannot read/i);
  });

  it("report without v2 marker fails", () => {
    const result = run(report({}, 1), { exceptions: [] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /invalid audit report/i);
  });

  it("impossible expiry date fails", () => {
    const result = run(report({}), { exceptions: [exception(GHSA, "2026-02-30")] });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /invalid exception: expires/i);
  });
});
