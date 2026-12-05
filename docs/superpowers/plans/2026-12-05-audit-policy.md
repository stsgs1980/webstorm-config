# Audit Policy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to
> implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Заменить фиктивный production-only аудит на проверяемый полный аудит с
исключениями, обновить доказательства и устранить один style-сигнал.

**Architecture:** Новый CLI-гейт `scripts/check-audit.ts` вызывает `npm audit --json`,
читает `audit-exceptions.json` и пропускает только high/critical advisory, покрытые
действующим исключением. Тесты инъецируют JSON через `--report`, не обращаясь к сети.

**Tech Stack:** Node.js >=22.22.2, TypeScript strict, Vitest, npm audit v2,
ESLint/Prettier/markdownlint.

**Spec:** Запрос пользователя и оценка рекомендаций в этом диалоге; отдельного
spec-файла нет (пользователь просил план и реализацию без лишних вопросов).

## Global Constraints

- Пороги из `scripts/lib/thresholds.ts`: `MAX_FILE_LINES=250`,
  `MAX_FUNCTION_LINES=60`, `MAX_COMPLEXITY=15`, `MAX_PARAMS=4`,
  `MAX_NESTING_DEPTH=4`.
- TypeScript strict; явные return types; JSDoc на публичных функциях; без `as`.
- Markdown: не более 120 символов в строке, язык у fenced-блоков, без emoji.
- Каждый `npm run <name>` в доках должен быть в `package.json`; таблица wiring в
  `docs/getting-started.md` должна совпадать с CI и хуками.
- Unit-тесты без сети: подмена отчёта через `--report`.
- `docs/superpowers/` пропускается `check:docs`, но проверяется линтерами.

## Review Focus

- Просроченное исключение обязано падать: тест `expired exception fails`.
- Неполное исключение обязано падать: тест `malformed exception fails`.
- Исключение на исчезнувший advisory обязано падать: тест `stale exception fails`.
- Moderate advisory не должен блокировать: тест `moderate advisory does not block`.
- Невозможность прочитать отчёт обязана падать: тест `invalid report fails`.

---

### Task 1: Audit gate с исключениями

**Files:**

- Create: `scripts/check-audit.ts`
- Create: `audit-exceptions.json`
- Create: `tests/check-audit.test.mjs`
- Modify: `package.json` (scripts)

**Interfaces:**

- Consumes: формат `npm audit --json` v2 (`vulnerabilities`, `via[].source`).
- Produces: `npm run check:audit`, флаги `--report`, `--exceptions`, `--today`, exit 0/1.

- [x] **Step 1: Написать падающие тесты** для случаев из Review Focus плюс
      `clean report passes` и `high advisory without exception fails`.
- [x] **Step 2: Прогнать тесты и увидеть FAIL** из-за отсутствия скрипта.
- [x] **Step 3: Реализовать `scripts/check-audit.ts`** с функциями `readReport`,
      `viaIds`, `parseAdvisories`, `parseExceptions`, `evaluate`. Блокирующие уровни
      `high`/`critical`; `expires` - последний валидный день.
- [x] **Step 4: Создать `audit-exceptions.json`** с пустым списком и добавить
      `"check:audit": "node scripts/check-audit.ts"` в `package.json`.
- [x] **Step 5: Прогнать тесты, typecheck, lint, check:file-length** - зелёные.

### Task 2: CI, wiring и документы

**Files:**

- Modify: `.github/workflows/ci.yml`, `docs/getting-started.md`, `AGENTS.md`,
  `docs/security.md`, `SECURITY.md`.

**Interfaces:**

- Consumes: `npm run check:audit` из Task 1.
- Produces: две заменённые команды в `lint` и `windows`, строка wiring, снимок аудита.

- [x] **Step 1: Заменить обе команды** на `npm run check:audit` в `ci.yml`.
- [x] **Step 2: Обновить wiring-таблицу** и текст под ней в `getting-started.md`.
- [x] **Step 3: Переписать описания аудита** в AGENTS.md, docs/security.md, SECURITY.md:
      полное дерево, высокие уровни блокируют, запись в документе не отменяет advisory,
      исключения через `audit-exceptions.json`.
- [x] **Step 4: Обновить evidence**: 2026-12-05, 0 уязвимостей, `minimatch 11.0.10`.
- [x] **Step 5: Проверить** `check:docs`, `lint:md`, `format:check`,
      `check:workspace-zones`.

### Task 3: Сузить тип ошибки

**Files:**

- Modify: `scripts/check-ide-state.ts:183-185`.

- [x] **Step 1: Заменить cast** на проверку формы ошибки и `Buffer.isBuffer`.
- [x] **Step 2: Прогнать** тест ветки, typecheck и lint.

### Task 4: Верификация

- [x] **Step 1: Локальные гейты**: lint, lint:css, lint:md, format:check,
      lint:prettier-conflicts, typecheck, check:file-length, check:docs, check:templates,
      check:style-consistency, check:workspace-zones, test, check:coverage, check:ide-state.
- [x] **Step 2: Аудит после смены политики**: `npm audit --audit-level=high` и
      `npm run check:audit` - зелёные.
- [x] **Step 3: Ограничения зафиксированы**: coverage не измеряет docs/CI/scripts;
      машина IDE проверена локально; GitHub-настройки остаются `[ENV-LOCKED]`; CI ещё
      не подтверждён.
