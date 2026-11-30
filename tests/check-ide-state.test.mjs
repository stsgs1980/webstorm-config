// noinspection SpellCheckingInspection,GrazieInspection,GrazieStyle
// noinspection ES6UnusedImports,JSUnresolvedVariable,JSUnresolvedFunction,NpmUsedModulesInstalled
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { platform, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { fileURLToPath, URL } from "node:url";
// noinspection NpmUsedModulesInstalled
import { afterEach, describe, it } from "vitest";
import { BUILDERS, IDEA_SOURCES } from "../scripts/lib/ide-reference.ts";
import {
  CODE_STYLE_SCHEMES_POINTER,
  EDITOR_POINTER,
  findNewestWebStormDir,
  isNewer,
  readComponentAttribute,
  readOptionValue,
  resolveJetbrainsRoot,
  SCHEME_FILE,
  SCHEME_NAME,
} from "../scripts/lib/ide-state.ts";
import { jetbrainsEnv, jetbrainsRoot } from "./lib/ide-env.mjs";

const SCRIPT = fileURLToPath(new URL("../scripts/check-ide-state.ts", import.meta.url));
const REPO = fileURLToPath(new URL("..", import.meta.url));

/** Temp directories created by the current test, removed in afterEach. */
const tempDirs = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    rmSync(tempDirs.pop(), { recursive: true, force: true });
  }
});

/**
 * New temp JetBrains base directory, auto-removed after the test.
 * @returns {string} base directory path
 */
const newBase = () => {
  const base = mkdtempSync(join(tmpdir(), "check-ide-"));
  tempDirs.push(base);
  return base;
};

/**
 * Run the gate against a fixture JetBrains base directory.
 * @param {string} base - fixture JetBrains base directory
 * @param {string} [root] - repository root override, defaults to this repo
 * @returns {{status: number, stdout: string, stderr: string}} run result
 */
const run = (base, root) => {
  try {
    const args = root === undefined ? [SCRIPT] : [SCRIPT, root];
    const stdout = execFileSync(process.execPath, args, {
      encoding: "utf8",
      env: { ...process.env, ...jetbrainsEnv(base) },
      cwd: REPO,
    });
    return { status: 0, stdout, stderr: "" };
  } catch (error) {
    return { status: error.status ?? 1, stdout: error.stdout ?? "", stderr: error.stderr ?? "" };
  }
};

/**
 * Canonical reference bytes for a group, from the generated repository reference.
 * @param {string} group - generated/ide-reference sub-directory
 * @returns {string} file content
 */
const reference = (group) => readFileSync(join(REPO, "generated", "ide-reference", group, SCHEME_FILE), "utf8");

/**
 * Create a fixture WebStorm directory with schemes and correct pointers.
 * The real layout is `<platform base>/JetBrains/WebStorm<version>`; the
 * fixture base is what `jetbrainsEnv(base)` resolves it from.
 * @param {string} base - fixture base directory hosting the JetBrains config
 * @param {string} version - version suffix, e.g. "2026.3"
 * @returns {string} path to the created WebStorm directory
 */
const makeIdeDir = (base, version) => {
  const dir = join(jetbrainsRoot(base), `WebStorm${version}`);
  for (const group of ["codestyles", "inspection"]) {
    mkdirSync(join(dir, group), { recursive: true });
    writeFileSync(join(dir, group, SCHEME_FILE), reference(group));
  }
  mkdirSync(join(dir, "options"), { recursive: true });
  writeFileSync(
    join(dir, "options", "project.default.xml"),
    `<application>\n  <component name="ProjectManager">\n    <defaultProject>\n` +
      `      <component name="InspectionProjectProfileManager">\n` +
      `        <option name="PROJECT_PROFILE" value="${SCHEME_NAME}" />\n` +
      `        <option name="USE_PROJECT_PROFILE" value="false" />\n` +
      `      </component>\n` +
      `      <component name="ProjectCodeStyleConfiguration">\n` +
      `        <option name="PREFERRED_SCHEME" value="${SCHEME_NAME}" />\n` +
      `      </component>\n    </defaultProject>\n  </component>\n</application>\n`,
  );
  writeFileSync(
    join(dir, "options", "code.style.schemes"),
    `<application>\n  <component name="${CODE_STYLE_SCHEMES_POINTER.owner}">\n` +
      `    <option name="${CODE_STYLE_SCHEMES_POINTER.option}" value="${SCHEME_NAME}" />\n` +
      `  </component>\n</application>\n`,
  );
  writeFileSync(
    join(dir, "options", "editor.xml"),
    `<application>\n  <component name="${EDITOR_POINTER.component}" ` +
      `${EDITOR_POINTER.attribute}="${SCHEME_NAME}" />\n</application>\n`,
  );
  return dir;
};

/**
 * Turn a fixture directory into a git repository with one commit.
 * @param {string} repo - fixture repository root
 */
const initGit = (repo) => {
  const git = (args) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  git(["init", "--quiet"]);
  git(["add", "-A"]);
  git(["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "commit", "--quiet", "-m", "fixture"]);
};

/**
 * New fixture repository with `.idea/` sources copied from this repo and a
 * generated reference built by the real builder, optionally stale.
 * @param {boolean} stale - write a stale generated reference
 * @returns {string} fixture repository root
 */
const newFixtureRepo = (stale) => {
  const repo = mkdtempSync(join(tmpdir(), "check-ide-repo-"));
  tempDirs.push(repo);
  for (const group of Object.keys(IDEA_SOURCES)) {
    const sourcePath = join(repo, IDEA_SOURCES[group]);
    mkdirSync(dirname(sourcePath), { recursive: true });
    const source = readFileSync(join(REPO, IDEA_SOURCES[group]), "utf8");
    writeFileSync(sourcePath, source);
    mkdirSync(join(repo, "generated", "ide-reference", group), { recursive: true });
    const built = BUILDERS[group](source);
    writeFileSync(
      join(repo, "generated", "ide-reference", group, SCHEME_FILE),
      stale ? `${built}<!-- stale -->\n` : built,
    );
  }
  return repo;
};

describe("ide-state helpers", () => {
  it("version comparison is numeric, so 2026.10 beats 2026.3", () => {
    assert.ok(isNewer("WebStorm2026.10", "WebStorm2026.3"));
    assert.ok(!isNewer("WebStorm2026.3", "WebStorm2026.10"));
    assert.ok(!isNewer("WebStorm2026.3", "WebStorm2026.3"));
  });

  it("findNewestWebStormDir ignores unrelated directories", () => {
    const base = newBase();
    mkdirSync(join(base, "WebStorm2025.1"), { recursive: true });
    mkdirSync(join(base, "WebStorm2026.3"), { recursive: true });
    mkdirSync(join(base, "IntelliJIdea"), { recursive: true });
    const found = findNewestWebStormDir(base, ["WebStorm2025.1", "WebStorm2026.3", "IntelliJIdea"]);
    assert.ok(found?.endsWith("WebStorm2026.3"), `expected the newest WebStorm directory, got ${found}`);
  });

  it("readOptionValue reads options, readComponentAttribute reads component attributes", () => {
    assert.equal(readOptionValue('<option name="X" value="v" />', "X"), "v");
    assert.equal(readOptionValue('<option name="X" value="v" />', "Y"), null);
    assert.equal(readComponentAttribute('<component name="Daemon" profile="p" />', "Daemon", "profile"), "p");
    assert.equal(readComponentAttribute('<component name="Daemon" />', "Daemon", "profile"), null);
  });

  it("jetbrainsEnv and jetbrainsRoot agree with resolveJetbrainsRoot", () => {
    const env = jetbrainsEnv("/fixture");
    assert.equal(resolveJetbrainsRoot(env, platform()), jetbrainsRoot("/fixture"));
  });
});

describe("check-ide-state", () => {
  it("passes when the machine matches the repository", () => {
    const base = newBase();
    makeIdeDir(base, "2026.3");
    const result = run(base);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[OK] IDE state matches/);
  });

  it("covers every tracked .idea file, not a hand-kept shortlist", () => {
    const base = newBase();
    const result = run(base);
    const match = /(\d+) tracked \.idea files/.exec(result.stdout);
    assert.ok(match !== null, result.stdout);
    assert.ok(Number(match[1]) >= 20, `expected the whole tracked set, got ${match[1]}`);
  });

  it("fails when any tracked .idea file is changed, not only the two scheme sources", () => {
    const base = newBase();
    const repo = newFixtureRepo(false);
    const extra = join(repo, ".idea", "liveTemplates");
    mkdirSync(extra, { recursive: true });
    writeFileSync(join(extra, "testing.xml"), "<templateSet />\n");
    initGit(repo);
    writeFileSync(join(extra, "testing.xml"), '<templateSet group="Testing" />\n');
    const result = run(base, repo);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /liveTemplates[/\\]testing\.xml/);
  });

  it("fails when .git exists but git cannot read the repository", () => {
    const base = newBase();
    const repo = newFixtureRepo(false);
    writeFileSync(join(repo, ".git"), "gitdir: /nonexistent/gitdir\n");
    const result = run(base, repo);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /git cannot read the repository/);
  });

  it("skips the project-file check out loud outside a git worktree", () => {
    const base = newBase();
    const repo = newFixtureRepo(false);
    const result = run(base, repo);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[SKIP] project files/);
  });

  it("fails when a repository option is missing from the global scheme", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    writeFileSync(join(dir, "codestyles", SCHEME_FILE), "<code_scheme />");
    const result = run(base);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\[FAIL].*repository options missing or changed.*sync:ide/);
  });

  it("passes when the IDE adds its own default options to the global scheme", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    const machine = readFileSync(join(dir, "codestyles", SCHEME_FILE), "utf8");
    writeFileSync(join(dir, "codestyles", SCHEME_FILE), `${machine}\n<option name="IDE_DEFAULT" value="true" />`);
    const result = run(base);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /\[OK] IDE state matches/);
  });

  it("fails when a pointer selects another existing scheme by name", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    writeFileSync(join(dir, "codestyles", "Default.xml"), '<code_scheme name="Default" version="173" />');
    const drifted = readFileSync(join(dir, "options", "project.default.xml"), "utf8").replaceAll(
      `value="${SCHEME_NAME}"`,
      'value="Default"',
    );
    writeFileSync(join(dir, "options", "project.default.xml"), drifted);
    const result = run(base);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /is "Default", expected/);
  });

  it("fails when code.style.schemes selects another code style for new projects", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    writeFileSync(
      join(dir, "options", "code.style.schemes"),
      `<application>\n  <component name="${CODE_STYLE_SCHEMES_POINTER.owner}">\n` +
        `    <option name="${CODE_STYLE_SCHEMES_POINTER.option}" value="Default" />\n` +
        `  </component>\n</application>\n`,
    );
    const result = run(base);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\[FAIL].*code\.style\.schemes/);
    assert.match(result.stderr, /is "Default", expected/);
  });

  it("fails when editor.xml selects another inspection profile", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    writeFileSync(
      join(dir, "options", "editor.xml"),
      `<application>\n  <component name="${EDITOR_POINTER.component}" ` +
        `${EDITOR_POINTER.attribute}="Default" />\n</application>\n`,
    );
    const result = run(base);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\[FAIL].*editor\.xml/);
  });

  it("fails when the phantom pointer file is present", () => {
    const base = newBase();
    const dir = makeIdeDir(base, "2026.3");
    writeFileSync(join(dir, "codestyles", "codeStyleConfig.xml"), "<state />");
    const result = run(base);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /\[FAIL].*phantom/);
  });

  it("fails when the generated reference is stale against .idea", () => {
    const base = newBase();
    const repo = newFixtureRepo(true);
    const result = run(base, repo);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /stale against \.idea\//);
  });

  it("passes with a fresh fixture repository and no machine state", () => {
    const base = newBase();
    const repo = newFixtureRepo(false);
    const result = run(base, repo);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /No JetBrains directory found/);
  });

  it("passes on a machine without the IDE and says so", () => {
    const base = newBase();
    const result = run(base);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /No JetBrains directory found/);
  });
});
