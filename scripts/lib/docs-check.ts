/**
 * Scanning logic for the docs gate: every `npm run <name>` in a doc file
 * must be a real script, inline-code paths must exist, Node.js version
 * markers must match `engines.node`. Pure logic; the CLI script owns output.
 */

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { checkLinks } from "./docs-links.ts";
import { MAX_FILE_LINES } from "./thresholds.ts";

/**
 * Per-file opt-in for scripts that are documented as future work. Without the
 * marker a missing script is an error, so a typo cannot hide behind the list.
 * Format: <!-- check-docs:allow-missing-scripts dev test:e2e -->
 */
const FUTURE_SCRIPTS_MARKER = /<!--\s*check-docs:allow-missing-scripts\s+([^>]+?)\s*-->/;

/** Inline-code path prefixes that must exist in the repository. */
const PATH_PREFIXES = [
  "docs/",
  ".idea/",
  "scripts/",
  ".husky/",
  ".github/",
  ".aiassistant/",
  "eslint-rules/",
  "eslint-processors/",
  "eslint-parsers/",
];

/**
 * Paths that exist only in the template and are removed or renamed by Step 1
 * of the fork checklist. Historical references stay in AGENTS.md and
 * docs/webstorm.md, but a fork must not fail the docs gate because the paths
 * are gone: the removal is the instruction, not a broken link.
 */
const TEMPLATE_ONLY_PATHS = new Set([
  ".idea/webstorm-config.iml",
  "docs/audit-recommendations.md",
  "docs/kickoff.md",
  "docs/sources.md",
]);

/** `npm run <name>` references inside docs; digits occur in names like test:e2e. */
const SCRIPT_PATTERN = /npm run ([a-z0-9:.-]+)/g;

/** Inline-code values shaped like repository paths. */
const PATH_PATTERN = /`([^`]+\/[^`]*)`/g;

/** "Node.js >= x.y.z" markers, including the percent-encoded badge form. */
const NODE_VERSION_PATTERN = /Node\.js-?\s*(?:%3E%3D|>=)\s*(\d+\.\d+\.\d+)/g;

/** Fenced code block: its examples are illustrative, not contract paths. */
const FENCE_PATTERN = /```[\s\S]*?```/g;

/**
 * Prose forms that name the file-length limit. Reviewer-signal phrases such
 * as "over 200 lines" describe a different rule and must not match, so each
 * form keeps its marker: "лимит"/"предел"/"до", a parenthesized count, or
 * the IDE inspection name. `DEFAULT_MAX_LINES = N` is a code reference to
 * the owner, not prose, and is not matched.
 */
const FILE_LENGTH_MENTION =
  /(?:лимит|предел|до)\D{0,10}(\d+)\s*(?:строк|lines)|\((\d+)\s*(?:строк|lines)(?=[;)])|FileLength\D{0,10}(\d+)/gi;

/**
 * The audit journal pins thresholds at the audit date and Step 1 deletes it;
 * a later threshold change must not force rewriting history. Known blind
 * spot, stated next to the check (AGENTS.md I5).
 */
const HISTORICAL_DOCS = new Set(["docs/audit-recommendations.md"]);

/**
 * Convert a character offset to a 1-based line number.
 * @param text - full file content
 * @param index - character offset
 * @returns line number
 */
function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

/**
 * Check that every `npm run <name>` in a doc file is a real script.
 * @param file - doc file being checked
 * @param text - file content
 * @param scripts - package.json scripts
 * @param failures - collector for error lines
 */
function checkScriptNames(file: string, text: string, scripts: Record<string, string>, failures: string[]): void {
  const allowed = new Set((FUTURE_SCRIPTS_MARKER.exec(text)?.[1] ?? "").split(/\s+/).filter(Boolean));

  for (const match of text.matchAll(SCRIPT_PATTERN)) {
    // Strip trailing sentence punctuation: "…run `npm run lint.`".
    const name = match[1].replace(/[.-]+$/, "");
    const at = match.index ?? 0;

    if (allowed.has(name)) {
      continue;
    }
    if (!(name in scripts)) {
      failures.push(`[FAIL] ${file}:${lineOf(text, at)} npm run ${name} is not in package.json scripts.`);
    }
  }
}

/**
 * Check that prose names the file-length limit with the owned value.
 * @param file - doc file being checked
 * @param text - file content
 * @param failures - collector for error lines
 */
function checkFileLengthMentions(file: string, text: string, failures: string[]): void {
  if (HISTORICAL_DOCS.has(file)) {
    return;
  }
  for (const match of text.matchAll(FILE_LENGTH_MENTION)) {
    const value = match[1] ?? match[2] ?? match[3];
    if (Number(value) !== MAX_FILE_LINES) {
      const line = lineOf(text, match.index ?? 0);
      failures.push(`[FAIL] ${file}:${line} file-length mention ${value} != thresholds.ts ${MAX_FILE_LINES}.`);
    }
  }
}

/**
 * Whether git ignores the path. Ignored paths are personal files by the
 * `.idea` whitelist policy: documentation may and must name them even
 * though a CI checkout holds none of them. Outside a git repository the
 * path simply does not exist, and the ordinary existence check applies.
 * @param path - repo-relative path
 * @returns true when `git check-ignore` reports the path ignored
 */
function isGitIgnored(path: string): boolean {
  try {
    execFileSync("git", ["check-ignore", "-q", "--", path], { stdio: "ignore" });
    return true;
  } catch (error) {
    // git exit codes: 0 = ignored (throws never), 1 = not ignored,
    // 128 = not a repository or broken git: the path is not ignored.
    return (error as { status?: number }).status === 0;
  }
}

/**
 * Replace fenced blocks with spaces while preserving offsets and newlines.
 * Scripts are checked in fences (they are real commands); paths are not.
 * @param text - Markdown content
 * @returns content with fenced blocks masked
 */
function maskFences(text: string): string {
  return text.replace(FENCE_PATTERN, (block) => block.replace(/[^\n]/g, " "));
}

/**
 * Check that file paths in a doc file's inline code exist.
 * @param file - doc file being checked
 * @param text - file content with fenced blocks masked
 * @param failures - collector for error lines
 */
function checkPaths(file: string, text: string, failures: string[]): void {
  for (const match of text.matchAll(PATH_PATTERN)) {
    let path = match[1];
    const at = match.index ?? 0;

    if (path.includes("$") || path.includes("*") || path.includes("<") || path.includes(">")) {
      // Template variables, globs, and angle-bracket placeholders are not
      // concrete paths; Windows cannot even name a file with < or >.
      continue;
    }
    const anchor = path.indexOf("#");
    if (anchor !== -1) {
      path = path.slice(0, anchor);
    }
    if (!PATH_PREFIXES.some((prefix) => path.startsWith(prefix))) {
      continue;
    }
    if (TEMPLATE_ONLY_PATHS.has(path)) {
      continue;
    }
    if (!existsSync(path) && !isGitIgnored(path)) {
      failures.push(`[FAIL] ${file}:${lineOf(text, at)} path ${path} does not exist.`);
    }
  }
}

/**
 * Count Node.js version markers in a doc file and flag version mismatches.
 * @param file - doc file being checked
 * @param text - file content
 * @param engineMin - min version from the engines field, when parseable
 * @param failures - collector for error lines
 * @returns marker count for README.md, otherwise 0
 */
function checkNodeVersionMarkers(
  file: string,
  text: string,
  engineMin: string | undefined,
  failures: string[],
): number {
  let markers = 0;

  for (const match of text.matchAll(NODE_VERSION_PATTERN)) {
    markers += 1;

    if (engineMin !== undefined && match[1] !== engineMin) {
      const at = match.index ?? 0;
      failures.push(`[FAIL] ${file}:${lineOf(text, at)} Node.js version ${match[1]} != engines.node min ${engineMin}.`);
    }
  }

  return file === "README.md" ? markers : 0;
}

/**
 * Run all per-file doc checks over a doc file list.
 * @param files - doc files to scan
 * @param scripts - package.json scripts
 * @param engineMin - min version from the engines field, when parseable
 * @param failures - collector for error lines
 * @returns README.md marker count, used by the caller for the badge check
 */
export function checkDocFiles(
  files: string[],
  scripts: Record<string, string>,
  engineMin: string | undefined,
  failures: string[],
): number {
  let readmeMarkers = 0;

  for (const file of files) {
    const text = readFileSync(file, "utf8");

    checkScriptNames(file, text, scripts, failures);
    checkFileLengthMentions(file, text, failures);
    checkPaths(file, maskFences(text), failures);
    checkLinks(file, text, failures);
    readmeMarkers += checkNodeVersionMarkers(file, text, engineMin, failures);
  }

  return readmeMarkers;
}
