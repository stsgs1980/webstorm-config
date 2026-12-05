# AGENTS.md - Workflow Rules (WebStorm + OpenCode.ai)

Canonical source of truth for agent and developer workflow rules. Agent engines read
this file as-is; other rule locations (`.aiassistant/rules/`, per-IDE configs)
point here instead of duplicating it.

Related docs: `docs/markdown.md` (Markdown style), `docs/webstorm.md` (IDE setup),
`docs/testing.md` (test conventions).

## 0. Invariants

These apply to every section below. A rule that cannot satisfy them is a defect
of the rule, not of the reader.

- I1 Single source of truth: a list, threshold, order, or inventory lives in
  one place; every other mention is verified against it, never copied.
- I2 A gate must be able to fail on its defect class. A check that cannot
  fail is a report, not a gate, and must not be called one.
- I3 A word in a doc equals the tool's behavior: "blocks" blocks, "advisory"
  advises. If text and tool disagree, one of them is wrong.
- I4 An instruction is verified by execution. Steps that break gates are a
  defect of the instruction, not of the user.
- I5 A known blind spot of a check is documented next to the check, not left
  silent.
- I6 What cannot be verified in this environment is marked `[ENV-LOCKED]` and
  treated as a hypothesis, never stated as fact.

## 1. Language & Communication

- Always respond in Russian.
- Code, commands, file names, commit messages, and JSDoc stay in English.
- UI copy and user-facing error messages are English unless the feature spec says otherwise.
- Never use emoji or Unicode box/line drawing characters in responses or code.
  Use text tags like `[OK]`, `[FAIL]`, `[TODO]`, `[WARNING]`, `[INFO]` instead.

## 2. Rule Zero: Answer Before Act

Before any action, classify the user's request:

- Question: answer in text, do NOT create or modify files.
- Task: execute it.
- Unclear: ask for clarification.
- Confirmation ("yes", "go ahead", "continue"): execute the agreed plan. If no plan was
  stated in this conversation, ask what exactly is confirmed before touching files.

## 3. Code Style & Formatting

Automation first: if a style rule is not enforced by Prettier or ESLint, it is a
convention, not a requirement. The tsconfig flags in `tsconfig.base.json` are the
source of truth for strictness; do not restate them here.

- TypeScript strict mode. ESLint enforces return types via
  `@typescript-eslint/explicit-function-return-type`; its options live in
  `eslint.config.js`. Parameter annotations are a convention; `strict` rejects
  implicit `any`.
- No `any`: prefer `unknown` and narrow. Avoid `as` casts and non-null assertions
  (`!`) without a comment explaining why the value cannot be absent. This is a
  review signal: no automated gate checks the comment.
- Semicolons required, strings use double quotes, trailing commas required,
  indentation is 2 spaces, `printWidth` 120 (soft for code). The hard 120 limit
  applies to Markdown only (`docs/markdown.md`, MD013).
- Max file length: hard-gated; the limit lives in `scripts/lib/thresholds.ts`. See Section 4.
- JSDoc required for public API (exported functions, methods, React components).
  In TS, `@param`/`@returns` are optional (explicit types are the source of truth);
  in plain JS files, a JSDoc block must include them.
- Markdown: follow `docs/markdown.md`: 120 chars per line, aligned tables,
  `npm run lint:md`. Fenced blocks must declare a language; JSX in fenced blocks
  uses `tsx`, not `typescript` (WebStorm injection).
- WebStorm IDE setup: `docs/webstorm.md` (what ships in `.idea/` vs which steps are manual).

## 4. Anti-Monolith

Two different things, do not mix them up.

### 4.1 Hard gate (blocks the commit and CI)

A TS/JS file over the file-length limit (`scripts/lib/thresholds.ts`) blocks the commit: pre-commit
checks staged files via `scripts/check-file-length.ts`; CI runs `npm run check:file-length` (`--all`).
Exempt, each printed with its reason:

- tests (`*.test.*`, `*.spec.*`, `tests/`, `__tests__/`);
- type declarations (`*.d.ts`, `*.d.mts`, `*.d.cts`);
- barrel files named `index.*` that contain only `export` statements;
- tool configs (`*.config.*` - wired into their tool, not application logic);
- `vendor/` (when present) - vendored third-party code, copied whole;
- `generated/`, `__generated__/`, `codegen/` - generated code kept in git;
- `*.gen.*`, `*.generated.*` - codegen output;
- `dist/`, `build/`, `third_party/` - build output or vendored tree, not edited by hand;
- `components/ui/` (when present) - shadcn/ui components copied from the registry.

Escape hatch for a legitimately cohesive file: `// file-length-exempt: <reason>` as the
first line. The reason must also be justified in the commit body or PR description.
Do not use it to avoid splitting.

### 4.2 Advisory signals, two kinds

Machine-checked by `npm run lint:metrics` (a warning there never fails a run); the limits are
owned by `scripts/lib/thresholds.ts`:

- a function or hook over the function-length limit (comments and blank lines excluded);
- cyclomatic complexity over the limit;
- more function parameters than the limit;
- nesting depth over the limit.

Reviewer judgment only (not machine-checked; name them in the commit body or PR description):

- a small UI component (button, card) over 200 lines: almost always mixing jobs;
- a behavior component (form, widget) approaching the limit (200-250 lines);
- page-level composition over 300 lines: check it does not own data or logic;
- a hook that bundles three or more unrelated jobs.

When a signal fires:

1. State the file's purpose in one sentence without "and". If the file is within
   the limit, leave it as is.
2. If it does not fit, split by responsibility: UI separate from data fetching, state
   owned by the nearest parent. Do not create wrappers, hooks, or subcomponents to
   lower a line count.
3. If you deliberately keep the file, write one line naming the signal and why it
   is fine.

The number of `useState` calls is not evidence by itself: a page with six `useState`
calls can be healthy. Extract a hook for one coherent behavior with a clear contract;
prefer `useReducer` for complex transitions. A hook that mixes unrelated concerns is
the signal.

## 5. Clean Code & Architecture

- Never hardcode absolute paths, URLs, ports, tokens, or credentials. Use env vars;
  secrets live in `.env` (git-ignored) with `.env.example` committed and documented.
- Always read a file before editing it, and quote the relevant fragment in the
  response so the user sees what was read.
- Errors are handled, not swallowed: no empty `catch`, no silent `Promise` rejections.
  Rethrow or log with `console.error` (allowed by `no-console`) or the application
  logger once one exists.
- One module, one reason to change. Dependencies point inward: UI does not import
  data-layer internals; the data layer does not import UI components. This is a
  review-only rule (`docs/architecture.md`); no automated boundary check exists.

## 6. Git & Commits

- All commits MUST follow Conventional Commits: `type(scope): short description`.
- Allowed types: feat, fix, docs, style, refactor, test, chore, perf, ci, build, revert.
- Breaking changes use `type(scope)!: description` plus a `BREAKING CHANGE:` footer.
  They bump the major version and land under "Breaking Changes" in the changelog.
- Branch policy: direct commits to `main` are allowed while the repository has one
  contributor. `main` is append-only: force-push, history rewrites and branch deletion
  are blocked. Run the full local gates (`npm run lint`, `npm run format:check`,
  `npm run check:docs`) before pushing; pre-push already runs `typecheck`, `test` and
  `check:ide-state`. Pull requests are optional; when used, they follow Section 10.
  When a second contributor joins, switch to PR-only with one approval.
- "Verified" means: local hooks and the full local gates passed, and CI is green.

- Pre-commit hooks (Husky + lint-staged) must pass. `--no-verify` is allowed only when
  a hook fails for reasons unrelated to the change; state the reason in the commit
  body. CI re-runs every repository check that can run in CI, so skipping
  locally never bypasses a gate; machine-level IDE checks stay local.
- Local hooks cover part of the gate set: pre-commit runs lint-staged (Prettier
  on staged files, ESLint on staged code, Stylelint on staged CSS, markdownlint
  on staged Markdown) plus `check:file-length`; commit-msg runs commitlint;
  pre-push runs `typecheck`, `test` and `check:ide-state`. The rest are CI-only:
  whole-tree `lint`, `lint:css`, `lint:md` and `format:check`,
  `lint:prettier-conflicts`, `lint:metrics` (advisory), `check:docs`,
  `check:templates`, `check:style-consistency`, `check:workspace-zones`,
  `check:coverage`, `check:audit`, the CHANGELOG freshness gate and
  commitlint on pushed commits. Per-rule channels: `docs/webstorm.md`
  section "Согласованность IDE и CI".
- Commit messages are linted locally (`commit-msg`) and in CI on branch pushes and
  pull requests; merge commits are exempt.
- Git environment check: `git rev-parse --show-toplevel` must return this project's
  root. Git walks up the directory tree and takes the first valid `.git`, so a
  project placed inside another repository silently commits to that repository.
  A `.git` copied without `config` and `refs/` is rejected by git and the search
  continues upward. Run the check right after `git init` in a new folder, and
  never move a repository by copying the folder: use `git init` at the target.
- CHANGELOG.md is generated by `npm run changelog` from conventional commits. Never
  edit it by hand, except the release heading rename (step 2 of the release flow);
  commit changes as `docs(changelog): update changelog`.
- Changelog freshness: CI on main fails if unreleased `fix` / `feat` / `perf` /
  `revert` / breaking commits are missing from the changelog; `chore` / `docs` /
  `ci` merges do not require an entry.
- Release flow (single order; the tag names the version):
  1. `git tag -a vX.Y.Z -m "..."` on the current HEAD;
  2. rename the `# Unreleased` heading to `# X.Y.Z (YYYY-MM-DD)` by hand - the only
     manual edit of the file: the generator maintains only the unreleased chunk
     and never writes release blocks. The date is the release day chosen here;
  3. `npm run changelog` - with the tag on HEAD the run is a no-op sanity check;
     commit the renamed file as `docs(changelog): update changelog`;
  4. `git push origin vX.Y.Z` - the tag first;
  5. `git push origin main` - then main.
     The CI `changelog` job checks out with `fetch-tags: true`; with the tag
     on HEAD the regeneration exits early and keeps the file byte-for-byte.
     Do not rename the heading before the tag exists: a pre-tag regeneration
     would duplicate the release entries.
- Version practice: the generator reads the release version from the newest
  semver tag (`vX.Y.Z`), so `package.json` stays at 1.0.0 while this repo is a
  settings template; bump it only when the repo becomes a consumable package,
  together with a release. Both `# X.Y.Z` and `# vX.Y.Z` headings are accepted;
  the repository style is `# X.Y.Z`.
- Milestone tags (non-semver, e.g. `post-ide-rename`) are informational; the
  generator ignores them; never use them for releases.

## 7. Systematic Debugging & Work Cycle

- Work Cycle: Read, Plan, Execute, Record, Commit.
- When debugging: reproduce locally, identify root cause (do not patch symptoms),
  write a test that fails before the fix and passes after.
- Never delete or weaken an existing test to make it pass.
- Do not bypass pre-commit checks; the only exception is documented in Section 6
  (`--no-verify` for a failure unrelated to the change, recorded in the commit body).
- Record the outcome: root cause, fix, and the test that guards it, in the commit
  body or the PR description.

## 8. Testing

- Framework: Vitest for unit and integration tests. E2E for browser-based projects
  uses Playwright under `tests/e2e/` (commit reminder in docs; only where a UI exists).
- Every bug fix ships with a regression test. Every exported function with branching
  logic gets a unit test. Do not add tests without assertions.
- No network in unit tests: mock at the module boundary, not by patching globals.
- Coverage gate: 80% lines per changed file, wired into CI as the `coverage` job
  (`npm run check:coverage`, `vitest related --coverage`). Scope and threshold
  live in `scripts/lib/coverage-scope.ts`; a changed file with no related test
  fails. Paths outside that scope (docs, `scripts/`, configs, tests except
  `tests/lib/**`) are `[INFO]` and not measured. Do not chase global coverage.

## 9. Security & Dependencies

- Secrets never enter the repository, logs, error messages, or tests. `.env.example`
  lists keys with placeholder values only.
- `npm run check:audit` audits the full dependency tree in CI, including dev
  dependencies. High and critical advisories fail the build. A temporary exception
  must live in `audit-exceptions.json` with `id`, `expires`, `owner`, `reason` and
  `impact`; a prose entry in `SECURITY.md` alone never suppresses an advisory.
  Expired and stale exceptions fail the gate.
- New dependencies require a reason in the commit body or the PR description: what
  it replaces, bundle cost, maintenance status. Prefer the platform and existing
  dependencies.
- Lockfile is committed and updated only by `npm install` / `npm update`, never
  hand-edited.

## 10. Pull Requests

- One logical change per commit or PR. Target under 400 changed lines; larger
  changes need a reason in the description.
- PR description (or commit body for direct commits): what changed, why, how it
  was verified, and any fired advisory signal from Section 4.
- Draft PRs are fine for early feedback. Merging requires green CI; with one
  contributor the author self-merges (0 approvals, Section 6).

## 11. Project-specific entries

Fork note: when this template lands in a new project, keep only the entries that
actually exist there.

- `npm run check:file-length` - file-length hard gate (`scripts/check-file-length.ts`).
- `npm run check:style-consistency` - согласованность .editorconfig, .prettierrc,
  Project.xml и порогов профиля инспекций (`scripts/check-style-consistency.ts`).
- `npm run check:templates` - live templates renderer and file-template
  syntax check (`scripts/check-templates.ts`).
- `npm run check:docs` - docs/config cross-check (`scripts/check-docs.ts`).
- `npm run lint:prettier-conflicts` - conflict gate over one representative
  path per `eslint.config.js` zone; a representative that resolves to no
  enabled rules fails before the detector runs
  (`scripts/check-prettier-conflicts.ts`).
- `npm run gen:ide-reference` - build `generated/ide-reference/` from `.idea/`
  (the single hand-edit source) after every `.idea/` change; commit both.
- `npm run sync:ide` - deploy `generated/ide-reference/` to the machine and
  write the scheme pointers when WebStorm (or Settings Sync) overwrites them.
  Close WebStorm before you run it: a running IDE rewrites the machine copies
  on save or exit and can replace the restored files immediately.
- `npm run check:ide-state` - verify reference freshness against `.idea/`,
  machine bytes against the reference, pointer values, the absent phantom
  file, and every tracked `.idea` file unchanged against HEAD (`git ls-files`
  supplies the set). Machine scheme names carry the `*-ide` suffix
  (`webstorm-config-ide`).
- `npm run check:audit` - full-tree npm audit gate (`scripts/check-audit.ts`) with
  a tracked exception list (`audit-exceptions.json`) whose entries carry an
  advisory id, owner, reason, impact and expiry date. Tests inject a report via
  `--report` instead of calling the registry; expired or stale entries fail.
- `npm run check:coverage` - 80% lines on changed files in the `coverage` CI
  job; the measured scope and threshold live in `scripts/lib/coverage-scope.ts`.
- Live templates live in `.idea/liveTemplates/`.
- Docs that travel with the fork: `docs/webstorm.md` (IDE), `docs/testing.md` (tests),
  `docs/markdown.md` (Markdown style), `docs/architecture.md` (module boundaries),
  `docs/security.md` (secrets, auth), `docs/api.md` (HTTP conventions), `SECURITY.md`
  (vulnerability policy).
- `docs/kickoff.md` is template-only: the starter prompt runs once, before the
  project exists. In a fork, delete it at Step 1 (getting-started.md).

## 12. Known limits (not automated)

Claims marked `[ENV-LOCKED]` are not verified by repo/CI gates in this
environment, per invariant I6. The maintainer owns them: a green CI does not
prove them. Items below record what was verified locally (Windows, WebStorm
2026.3, 2026-12-01) and what remains a hypothesis.

- WebStorm behavior on a real machine. **Verified locally:** Prettier on-save
  after fix (`myRunOnSaveForFiles`, GUI `Ctrl+S` `[OK]`), ESLint/inspections and
  `optimize_imports`/`reformat_file` via IDE MCP `[OK]`, live template `rafce`+Tab
  in GUI `[OK]`, file templates `React Component`/`Vitest Test.test`/`Astro Page`
  expand in Project scheme `[OK]`, `generated_changelog` scope present in IDE with
  `file:CHANGELOG.md` `[OK]`, no `.idea`/pointer drift after opening another
  project and returning (`check:ide-state` no new drift) `[OK]`. **Still
  `[ENV-LOCKED]`:** import paths in IDE, pointer roles during real project-overwrite
  cases, and cross-machine/other-IDE-version behavior.
- Priority of `.editorconfig` over the IDE code style scheme
  (`docs/webstorm.md` section 6): nested `.editorconfig` with `indent_style=tab`
  produced tab indentation on IDE reformat `[OK]` on this machine. **Still
  `[ENV-LOCKED]`:** cross-machine confirmation.
- Machine paths and files under `%APPDATA%\JetBrains\WebStorm<version>\`
  (scheme copies, pointers, phantom `codestyles/codeStyleConfig.xml`): covered by
  `check:ide-state` and fixture tests; machine state verified `[OK]` on this
  machine. **Still `[ENV-LOCKED]`:** not observed on a second machine.
- `check:ide-state` machine part: repository part gated in CI; machine part runs
  locally only (pre-push) and was green on this machine `[OK]`. **Still
  `[ENV-LOCKED]`:** machine part not run in CI by design.
- JetBrains tickets (IJPL-101766, IJPL-37162, WEB-79586, IJPL-258594): statuses
  checked via YouTrack API on 2026-12-01 (Open, Shelved, Fixed, Fixed). **Still
  `[ENV-LOCKED]`:** statuses may change upstream.
- GitHub settings outside the clone. **Verified:** secret scanning and push
  protection enabled (API) `[OK]`; PVR Enabled in Security overview UI `[OK]`;
  branch protection observed via API (`allow_force_pushes=false`,
  `allow_deletions=false`, `enforce_admins=true`) `[OK]`. **Still `[ENV-LOCKED]`:**
  7-day response clock is a policy statement in `SECURITY.md`, not an observable
  guarantee.
- Hooks and scripts under Windows: reproduced locally on 2026-12-01 (full local
  gates, 29 files / 298 tests) `[OK]`; `windows` CI job green `[OK]`. **Still
  `[ENV-LOCKED]`:** other Windows environments/profiles not verified.

## 13. Shell (Windows / PowerShell)

Commands run in `pwsh` on Windows. Write commands accordingly:

- **URL query params:** encode values with `[uri]::EscapeDataString(...)`. Do not
  interpolate raw `() , : / ? & =` into query strings; PowerShell quoting and
  URL parsing will mangle them.
- **Here-strings / commit messages:** use PowerShell here-strings `@'...'@` or a
  temp file + `git commit -F`. Do not use bash heredoc syntax (`$(cat <<'EOF')`).
- **Complex HTTP requests:** prefer `curl.exe` with explicit quoting, or
  `Invoke-RestMethod` with properly encoded URLs/params.
- **Quoting:** prefer single quotes for literal strings; use double quotes only
  when interpolation is intended. Check `$variable` expansion inside double quotes.
