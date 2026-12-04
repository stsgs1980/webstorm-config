# WebStorm setup

Одноразовая настройка IDE после `npm install`. Файлы конфигурации уже в репозитории;
WebStorm часть из них **не подхватывает автоматически**. Политика уязвимостей — в
[SECURITY.md](../SECURITY.md).

## Чеклист

| Шаг | Обязательно   | Действие                                      |
| --- | ------------- | --------------------------------------------- |
| 1   | Нет           | Code Style — уже в проекте (см. §1)           |
| 2   | Нет           | Prettier on save — включён проектом (§2)      |
| 3   | Нет           | ESLint fix on save — включён проектом (§3)    |
| 4   | Если есть CSS | Включить Stylelint (§4)                       |
| 5   | Нет           | Vitest — подхватывается из `vitest.config.ts` |
| 6   | Нет           | EditorConfig — читается из `.editorconfig`    |
| 7   | Рекомендуется | Включить анализ кода при коммите (§8)         |

## Уровни настроек: проект, машина, личное

Уровни различаются областью действия: проектные настройки действуют только в
текущем проекте, глобальные — во всех проектах этой установки IDE.

| Уровень        | Где физически                           | Действует                       | Кто главнее        |
| -------------- | --------------------------------------- | ------------------------------- | ------------------ |
| IDE-глобальные | `%APPDATA%\JetBrains\WebStorm<версия>\` | Все проекты без своей настройки | Проект перекрывает |
| Проектные      | `.idea\` внутри репозитория             | Только этот проект              | Всегда выигрывают  |
| Личные         | `.idea\workspace.xml` (не коммитится)   | Этот проект и только у вас      | -                  |

`<версия>` - каталог установки, например `WebStorm2026.3`; при обновлении IDE
номер меняется, поэтому в путях он не зашит.

Два смысла слова «шаблонные»: файлы `.idea/` из клона - это и есть настройки
проекта, импортировать их не нужно; часть настроек IDE читает только из
`%APPDATA%` (живые шаблоны, глобальные схема и профиль) и развозит по машине
один раз по runbook [webstorm-settings.md](webstorm-settings.md).

### Почему новые проекты не получают правил

Settings for New Projects (`File | New Projects Setup | Settings for New
Projects | Editor | Code Style`) задаёт только указатели и галочки: WebStorm
не копирует `.idea/codeStyles/Project.xml` в новый проект.

`Tools | Save Project as Template` тоже не переносит правила на этой машине:
официальная документация обещает, что шаблон сохраняет все настройки из `.idea`:
«WebStorm сохраняет настройки из `.idea` папку в шаблоне» в русской справке.
В собранном здесь архиве WebStorm 2026.3 (сборка WS-263.7307.202) лежат только
`.idea/description.html`, `.idea/template-meta.xml` и `root0/` с файлами репозитория.
Каталогов `codeStyles`, `inspectionProfiles`, `fileTemplates`, `liveTemplates`,
`dictionaries` и `scopes` в нём нет. `[ENV-LOCKED]`: зависит от сборки IDE;
проверено трижды 30.11.2026.

Что работает без `.idea/`: `.editorconfig` и конфиги линтеров из корня
репозитория. ESLint и Prettier включаются автоматически, когда пакет есть
в `package.json`, а конфиг (`eslint.config.js`, `.prettierrc`) лежит в проекте.

Поэтому новый проект с полными правилами получают клоном или копированием
`.idea/` по списку в [getting-started.md](getting-started.md).

### Что из клона работает сразу

| Настройка               | Файл в репо                              | Из клона               | На машину              |
| ----------------------- | ---------------------------------------- | ---------------------- | ---------------------- |
| Code Style              | `.idea/codeStyles/`                      | `[OK]`                 | шаг 0 (ручной: шаг 1)  |
| Профиль инспекций       | `.idea/inspectionProfiles/`              | `[OK]`                 | шаг 0 (ручной: шаг 2)  |
| ESLint и Prettier       | `.idea/jsLinters/`, `.idea/prettier.xml` | `[OK]`                 | шаг 5: New Projects    |
| Шаблоны файлов          | `.idea/fileTemplates/`                   | `[OK]` Файл -> Создать | шаг 3: Copy to IDE     |
| Живые шаблоны           | `.idea/liveTemplates/`                   | `[FAIL]` IDE не читает | шаг 4: импорт XML, §12 |
| Словарь                 | `.idea/dictionaries/`                    | `[OK]`                 | шаг 7: Accepted Words  |
| File Watchers           | нет в репо                               | -                      | шаг 6: вручную, §11    |
| Analyze code на коммите | нет в репо                               | -                      | шаг 8: per-project, §8 |
| EditorConfig и линтеры  | корень репозитория                       | `[OK]`                 | не нужна               |

Скоуп `generated_changelog` работает только в этом репозитории: он привязан
к пути проекта. EditorConfig и конфиги линтеров - не настройки IDE: их читают
инструменты в любом клоне.

### Новый проект и проверка

- Клон webstorm-config: всё из строк `[OK]` таблицы уже на месте.
- Свежий проект: только `%APPDATA%` (живые шаблоны), остальное - дефолты IDE
  до шагов runbook.
- Проверка: `rafce` + Tab в `.tsx`, «Файл -> Создать -> React Component»,
  схема Code Style подписана «(Project)», Prettier и ESLint on save включены,
  Analyze code при коммите включён.

Направление правок: меняем в репозитории и реимпортируем в IDE, не наоборот;
`workspace.xml` - личное состояние и в git не попадает.

## 1. Code Style

Отдельных действий не требуется: схема проекта закоммичена в `.idea/codeStyles/`
(`USE_PER_PROJECT_SETTINGS`) и применяется автоматически при открытии проекта.

Схема согласована с `.prettierrc`: двойные кавычки, trailing comma, 2 пробела,
120 символов. Для TS/JS основной форматтер — **Prettier**; code style — запасная
согласованность и языки без Prettier.

Единые параметры заданы для всех языков (24 блока в `Project.xml`, включая Python
и PowerShell): `INDENT_SIZE=2`, `CONTINUATION_INDENT_SIZE=2`, `TAB_SIZE=2`,
`USE_TAB_CHARACTER=false`, `SOFT_MARGINS=120`; общий `RIGHT_MARGIN=120`.
`.editorconfig` дублирует это для инструментов вне IDE: `indent_style=space`,
`indent_size=2`, `tab_width=2`, `ij_continuation_indent_size=2`,
`ij_visual_guides=120`.

Глобальная схема `webstorm-config-ide` лежит в
`%APPDATA%\JetBrains\WebStorm<версия>\codestyles\` и генерируется из
`Project.xml` командой `npm run gen:ide-reference`. В проекты она не
подтягивается автоматически: указатель `PREFERRED_SCHEME` из
`options\project.default.xml` IDE переносит в `.idea` нового проекта, но
схему им не активирует - новые проекты стартуют на встроенной схеме Default
(«По умолчанию ИСР») с автодетектом отступов (проба создания проекта
14.11.2026). Стандарт доставляется в проект клоном `.idea` из шаблона или
его собственным `.idea/codeStyles` / `.editorconfig`.

> При необходимости схему можно перенести на другую машину или в глобальные
> настройки IDE штатным экспортом из диалога Code Style.

## 2. Prettier

Путь: `Settings -> Languages & Frameworks -> JavaScript -> Prettier`

- Prettier package: `{project}/node_modules/prettier`
- Run on save уже включён проектом (`.idea/prettier.xml`: `myRunOnSave=true`,
  `myRunOnSaveForFiles` с тем же списком расширений); проверьте после открытия
  проекта, что галочка активна, и не включайте второй механизм (Save Actions, §13).

Использует `.prettierrc` и плагины из `devDependencies`.

Список расширений задан дважды: `myRunOnSaveForFiles`/`myFilesPattern` в
`.idea/prettier.xml` (IDE) и Prettier-глоб в `package.json` (`lint-staged`).
Оперативный список - `package.json`: pre-commit форматирует по нему, а IDE-паттерн
должен оставаться его надмножеством. `docs/getting-started.md` расширяет базовый глоб
под добавляемый стек.

## 3. ESLint

Путь: `Settings -> Languages & Frameworks -> JavaScript -> Code Quality Tools -> ESLint`

- Mode: **Automatic**
- ESLint package: `{project}/node_modules/eslint`
- **Run eslint --fix on save**

Использует flat config `eslint.config.js`.

Настройка закоммичена в `.idea/jsLinters/eslint.xml` — после клона откройте проект,
галочки уже активны. Проверка — открытием проекта в IDE: при расхождении формата
WebStorm молча проигнорирует файл. Ручные шаги нужны, если файл удалён.

### Известная ложная подсветка: Unknown character category

WebStorm ложно подсвечивает `\p{Extended_Pictographic}` как «Unknown character category»
([IJPL-101766](https://youtrack.jetbrains.com/issue/IJPL-101766); на 06.11.2026 открыт).
Поэтому в `eslint-rules/unicode-policy.js` паттерн собирается в рантайме — не сворачивайте
его в литерал или шаблонную строку `new RegExp` (IDE найдёт там «дублирующую ветвь»).
`// noinspection Annotator` в редакторе не подавляет — действует только в batch-отчёте
инспекций.

Перепроверено 02.11.2026 на WebStorm 2026.2.4: литерал `/\p{Extended_Pictographic}/u`
по-прежнему даёт «Неизвестная категория символов», а `new RegExp(String.raw...)` -
чистый. На 06.11.2026 IJPL-101766 всё ещё открыт, поэтому обход обязателен и в 2026.3.

## 4. Stylelint

Путь: `Settings -> Languages & Frameworks -> Style Sheets -> Stylelint`

- Enable Stylelint
- Package: `{project}/node_modules/stylelint`
- При необходимости — fix on save

Использует `.stylelintrc.json` (в т.ч. Tailwind v4 at-правила).

## 5. Vitest

После создания `src/` и файлов `*.test.ts` WebStorm показывает Run/Debug в gutter.
Конфиг: `vitest.config.ts`. Подробнее — [testing.md](testing.md).

> В шаблоне есть `tests/` (проверки тулчейна, не удалять), но нет папки `src/` — это нормально.
> Пустой набор тестов считается ошибкой: `passWithNoTests` явно выключен (`false`).

## 6. Markdown и `.editorconfig`

`.editorconfig` задаёт `max_line_length = 120` для `[*]`, то есть для всех файлов,
а не только для `*.md` (то же правило в `AGENTS.md` §3, `.markdownlint.json` и
`.prettierrc`). Секция `[*.md]` переопределяет только `trim_trailing_whitespace`.

Отступы заданы там же: `indent_style = space`, `indent_size = 2`, `tab_width = 2`,
`ij_continuation_indent_size = 2`, `ij_visual_guides = 120`. Эти ключи действуют
поверх схемы code style, поэтому расхождение с `.prettierrc` видно сразу.
Жёсткий лимит для Markdown держит markdownlint (`MD013` с `line_length: 120`
в `.markdownlint.json`), направляющую рисует IDE по `ij_visual_guides`.

Инспекция IDE «Line is longer than allowed by code style» берёт лимит из code style
(«Hard wrap at»), а не из `.editorconfig`. Для генерируемого `CHANGELOG.md` (строки
с commit-ссылками длиннее 120 by design) подсказки IDE — LongLine, Grazie и
орфография — отключены скоупом `generated_changelog`: `.idea/scopes/generated_changelog.xml`
и профиль `Project Default` в `.idea/inspectionProfiles/Project_Default.xml`.

## 7. Конвенции стиля

- 2 пробела, точка с запятой, двойные кавычки (`USE_DOUBLE_QUOTES` + `FORCE_QUOTE_STYlE`
  в `.idea/codeStyles/Project.xml`; пара означает «Use double quotes always»).
- `const`/`let` по умолчанию; `var` запрещён.
- JSDoc для публичного API; `@param`/`@returns` — опциональны в TS-файлах, обязательны в JS-файлах.
- Trailing commas (`WhenMultiline`, подпись в IDE «Add when multiline») в объектах и массивах.
- Максимальная длина строки — 120 символов (`.prettierrc`, `.editorconfig`).

## 8. Анализ кода при коммите (рекомендуется)

Путь: `Commit tool window (Alt+0) -> Settings -> Commit Checks -> Analyze code`

Включите **Analyze code** и выберите профиль **Project Default**.

### Что делает

- Это Advanced Commit Checks: IDE анализирует изменённые файлы до коммита и
  показывает уведомление с найденными проблемами.
- Блокирует коммит не он, а Husky + lint-staged; анализ IDE - дополнительный
  слой, который видит инспекции, недоступные CLI.
- Настройка личная (`workspace.xml`, в git не попадает): включите её на каждой
  машине через UI. Фиксировать её в репозитории нельзя - `workspace.xml`
  в `.gitignore` по белому списку.

## 9. React Buddy (превью компонентов)

Установка: `Settings -> Plugins -> Marketplace`, найти «React Buddy», Install,
перезапустить IDE. Раздел доступен только после установки; на части машин
плагина нет — тогда шаг пропустите.

Настройка при первом использовании:

1. ПКМ на файле компонента -> **React Buddy** -> **Add to Palette**
2. При появлении диалога **Настройка React Buddy Toolbox**:
   - **Файл package.json** — оставьте по умолчанию
   - **Директория тулбокса** — `dev/` (создаётся автоматически)
   - **Корневой компонент** — укажите `src/App.tsx` или `src/main.tsx`
3. Нажмите **OK**

### Что создаётся

- Папка `dev/` — палитра компонентов (добавлена в `.gitignore`)
- Файлы конфигурации React Buddy

### Использование

- ПКМ на компоненте -> **React Buddy** -> **Preview Component**
- Палитра: `View -> Tool Windows -> React Buddy Palette`

## 10. Что коммитится в `.idea/`

В git лежат только переносимые настройки (белый список в `.gitignore`):

- `codeStyles/` — схема Project (`Project.xml`, включение в `codeStyleConfig.xml`);
- `inspectionProfiles/` — общие инспекции (профиль `Project Default`);
- `fileTemplates/`, `liveTemplates/` — шаблоны (склад для ручного импорта, см. §12);
- `jsLinters/` — ESLint Automatic + fix on save;
- `dictionaries/project.xml` — словарь проекта (термины и аббревиатуры);
- `scopes/` — скоуп `generated_changelog` (исключение `CHANGELOG.md` из подсказок IDE, см. §6);
- `jsonSchemas.xml`, `jsonCatalog.xml`, `prettier.xml`, `vcs.xml`, `modules.xml`, `webstorm-config.iml`.

При форке: переименуйте `.idea/webstorm-config.iml` в `.idea/<ваш-проект>.iml` и
замените имя файла в `.idea/modules.xml` (строка `<module fileurl=...>`), иначе
старая ссылка останется мёртвой, а WebStorm создаст второй `.iml`.

### Профили инспекций: проект vs IDE

WebStorm хранит профили инспекций на двух уровнях:

- **Уровень проекта** — `.idea/inspectionProfiles/`, делятся через git.
  В репозитории закоммичен `Project Default` (24 инспекции, `FileLength` = 250,
  `CyclomaticComplexityJS` = 15). При клоне форка он применяется автоматически.
- **Уровень IDE** — `%APPDATA%\JetBrains\WebStorm<версия>\inspection\`,
  доступен во всех проектах, не делится через VCS.

Если хотите, чтобы правила этого репозитория действовали во всех проектах
в вашей WebStorm, скопируйте проектный профиль в IDE:

`Settings -> Editor -> Inspections -> Project Default -> Show Scheme Actions -> Copy to IDE`

Это настройка вашей локальной IDE, она не попадёт в git и не перенесётся на
другую машину. Для командной разработки правила живут в git через
`.idea/inspectionProfiles/`.

Личное (`workspace.xml`, локальные вотчеры, IDE-профили) в git не попадает.

Словарь в git - сознательное отклонение от рекомендации JetBrains: он держит
термины проекта и переносим, но в форке его можно удалить без последствий для
гейтов.

Белый список осознанный: новый файл настроек `.idea/` не попадёт в git без `!`-строки
в `.gitignore`. Это отличается от рекомендации JetBrains (коммитить все XML, кроме
`workspace.xml`) — так надёжнее для форков.

Библиотека `Node.js Core` — сознательно локальная настройка: `.idea/jsLibraryMappings.xml`
не входит в белый список, поэтому в git не попадает. Включите её на машине в
`Settings -> Languages & Frameworks -> JavaScript Runtime` галочкой **Помощь при кодировании
для Node.js** при выбранном интерпретаторе Node.js; WebStorm создаст библиотеку с записью
`<includedPredefinedLibrary name="Node.js Core" />`. При этом IDE исключает предопределённую
библиотеку `HTML` (`<excludedPredefinedLibrary name="HTML" />`), поэтому универсальному
шаблону не нужно выключать DOM-подсказки во всех форках: включайте галочку только в проектах
с Node.js-скриптами. Проверка: в `Settings -> Languages & Frameworks -> JavaScript ->
Libraries` появляется `Node.js Core` с галочкой **Enabled**. Библиотека привязана к версии
Node.js — после смены интерпретатора поставьте галочку заново.

## 11. File Watchers (ручная настройка, 5 минут)

Определения вотчеров хранятся в `.idea/watcherTasks.xml` (проектная настройка; файл
не входит в белый список `.gitignore`, поэтому в git не попадает). На новой машине
`Settings -> Tools -> File Watchers` пуст. Создайте вручную:

1. **Stylelint**: Program — `stylelint`, Arguments — `$FilePath$`, File type — CSS/SCSS.
   Если включена штатная интеграция Stylelint (§4), вотчер не нужен: он дублирует
   ту же подсветку.
2. **Markdownlint**: Program — `markdownlint`, Arguments — `$FilePath$`, File type — Markdown.
3. Вотчер длины файла **не создавайте**: скрипт `check-file-length.ts` проверяет
   staged-файлы, при сейве ему нечего проверять, а в pre-commit хуке он уже работает.

## 12. Live Templates (импорт)

Каталог `.idea/liveTemplates/` IDE не читает (известное ограничение,
[IJPL-37162](https://youtrack.jetbrains.com/issue/IJPL-37162), бывший IDEABKL-5033) —
XML-файлы там это склад. Способ импорта один и описан в
[docs/live-templates/README.md](live-templates/README.md).

Источники истины — репозиторий, а не IDE-настройки: правки шаблона вносятся в XML
`.idea/liveTemplates/`, затем в IDE реимпортируются; сделанное только в IDE и не
закоммиченное считается потерянным. Чистота склада машинно проверяется:
`npm run check:templates` рендерит каждый live-шаблон со значениями переменных и
прогоняет через ESLint и tsc (CI и локально), а в file templates запрещает
live-синтаксис `$NAME$` (Velocity-переменная - `${NAME}`, маркер курсора - `$END$`).

Состав групп (React 8 шаблонов, Testing 4, TypeScript 3, Utilities 3), требования
к контексту и частые проблемы — в [docs/live-templates/README.md](live-templates/README.md).
Отдельно смотрите [шаблон компонента](live-templates/README.md): `rafce` больше не
генерирует `React.FC` и пустые Props.

## 13. Сторонний плагин Save Actions (конфликт с Actions on Save)

Плагин `software.xdev.saveactions` дублирует нативный механизм IDE
«Actions on Save» (`Settings -> Tools -> Actions on Save`). Если включены оба,
форматирование применяется дважды (плагин + Prettier run on save), что при
расхождении схем даёт «прыгающие» правки до pre-commit.

Чеклист этого документа (шаги 2–3) рассчитан на нативный механизм. Если плагин
установлен — выберите одно: либо отключите его (`Settings -> Tools -> Save Actions`,
или удалите в `Settings -> Plugins`), либо отключите его действия форматирования,
оставив только нативные галочки из шагов 2–4.

## 14. Версии IDE

- Vitest 5: WEB-79586 исправлен в 2026.2.4 и 2026.3; на более ранних 2026.2.x
  Run/Debug из gutter мог вести себя нестабильно, а CLI-прогон остаётся источником истины.
- TypeScript 7: проект держит TS 5.9. IDE 2026.2+ открывает TS 7-проекты через
  LSP без миграции, но peer-диапазон typescript-eslint - `<6.1.0`; dependabot
  блокирует мажоры TypeScript консервативно, пока диапазон не расширят.
- ESLint 10: `eslint-plugin-react` и `eslint-plugin-jsx-a11y` ещё не выпустили
  версий с ESLint 10 в peer-диапазоне, поэтому peer переопределён через
  `overrides` в `package.json`. Из-за этого версия React в `eslint.config.js`
  задана явно (`settings.react.version`), а не `detect`: путь определения
  версии зовёт `context.getFilename()`, который ESLint 10 удалил, и правило
  падает с `TypeError` при загрузке. Синхронно с версией React нужно править
  и эту настройку.
- Stylelint 18: `stylelint-config-standard-scss` ещё не выпустил версии с
  `stylelint@^18` в peer-диапазоне, поэтому оба peer-диапазона
  переопределены через `overrides`. Вложенный `stylelint-config-standard`
  приведён к `$stylelint-config-standard`, иначе scss-конфиг тянет свою
  копию `stylelint-config-standard@40` с правилом
  `declaration-block-single-line-max-declarations`, удалённым в Stylelint 18.
- Chrome Connect и скилл `@Chrome` (2026.3): агент может открыть браузер и
  проверить UI; шаблону без приложения шаг не нужен.
- Git Worktree UX (IJPL-258594): хуки экспортируют `GIT_DIR`, поэтому тесты
  фикстур запускают git через `tests/lib/git-env.mjs` - при работе в worktree
  это обязательно.
- 2026.3 (`WS-263.7307.202`): живые шаблоны и Prettier/ESLint on save перенесены;
  project-level live templates по-прежнему не читаются (IJPL-37162). При первом
  открытии после обновления трекаемые `.idea/` меняются: схема code style
  дополняется языками, поэтому проверяйте `git diff` перед коммитом.

### Два уровня настроек: проектный и глобальный

Уровни различаются и по имени, и по месту: проектный уровень называется
`Project` (или `Project Default`), глобальный - `webstorm-config-ide`.
Различайте их по тому, где лежит файл:

| Что                       | Где лежит                                          | Кто применяет      | В git |
| ------------------------- | -------------------------------------------------- | ------------------ | ----- |
| Схема стиля проекта       | `.idea/codeStyles/Project.xml`                     | этот репозиторий   | да    |
| Профиль инспекций проекта | `.idea/inspectionProfiles/Project_Default.xml`     | этот репозиторий   | да    |
| Копия схемы               | `%APPDATA%\...\codestyles\webstorm-config-ide.xml` | вручную            | нет   |
| Копия профиля             | `%APPDATA%\...\inspection\webstorm-config-ide.xml` | все проекты машины | нет   |

В выпадающих списках IDE уровни различимы по имени: проектный виден как
`Project` (или `Project Default`), а глобальные копии - как
`webstorm-config-ide`. Переключать проект на `webstorm-config-ide` не нужно: в
этом репозитории правильно оставить проектный уровень, иначе вы потеряете
настройки, привязанные только к нему. В профиль инспекций проекта входит
scope `generated_changelog`, который глушит проверки в сгенерированном
`CHANGELOG.md`; в глобальной копии его нет.

Глобальные копии - производные репозитория: другие проекты этой машины
наследуют через них тот же стиль, сами схему из репозитория не подтягивают
(проба 14.11.2026). `.idea/` - единственное место ручного редактирования:
`npm run gen:ide-reference` собирает из него `generated/ide-reference/`,
а `npm run sync:ide` разворачивает его на машину вместе с указателями.

Перед `npm run sync:ide` закройте WebStorm: при работающей IDE она записывает
глобальные копии на диск при сохранении настроек или выходе, поэтому
восстановленный файл может быть сразу перезаписан. То же условие относится
к ручным действиям `Copy to IDE` и `Copy to Project`.

### Указатели на глобальные копии

Имя выбранной схемы IDE хранит не в файле схемы, а в указателях:

```text
%APPDATA%\JetBrains\WebStorm<версия>\options\project.default.xml
  PREFERRED_SCHEME = webstorm-config-ide
  PROJECT_PROFILE = webstorm-config-ide
%APPDATA%\JetBrains\WebStorm<версия>\options\code.style.schemes
  PREFERRED_PROJECT_CODE_STYLE = webstorm-config-ide
%APPDATA%\JetBrains\WebStorm<версия>\options\editor.xml
  DaemonCodeAnalyzerSettings profile = webstorm-config-ide
```

Роли указателей различаются (проба создания проекта 14.11.2026):

- `code.style.schemes` (`PREFERRED_PROJECT_CODE_STYLE`) - машинная схема стиля
  для новых проектов. Документация JetBrains явно называет только
  `Settings for New Projects` и каталог `codestyles/`; имя опции найдено в
  классах установленной IDE (`CodeStyleSettingsManager`). Оставление `Default`
  здесь отключает `PREFERRED_SCHEME` из `project.default.xml`, поэтому гейт
  проверяет оба указателя.
- `editor.xml` - машинный профиль инспекций по умолчанию; действует на все
  проекты без собственного профиля, включая новые.
- `project.default.xml` - шаблон настроек для новых проектов; ESLint- и
  Prettier-компоненты и указатель инспекций материализуются в `.idea`
  нового проекта; `PREFERRED_SCHEME` тоже переносится, но схему стиля не
  активирует.
- Фантомный указатель `codestyles/codeStyleConfig.xml`
  (`PREFERRED_PROJECT_CODE_STYLE`) удалён: с ним аудит (A17) связывал затирание
  `.idea/codeStyles/Project.xml` глобальной копией при сохранении проекта.
  Гейт проверяет отсутствие фантома; с 13.11.2026 затираний не зафиксировано.

Гейт `npm run check:ide-state` проверяет всё это разом и падает с точной
причиной:

- `generated/ide-reference/` свеж относительно `.idea/` (иначе
  `npm run gen:ide-reference`);
- глобальные копии содержат все опции из `generated/ide-reference/` с теми же
  значениями (иначе `npm run sync:ide`). Дополнительные опции, которые IDE
  записывает сама, например дефолты для новых языков, не считаются дрейфом:
  побайтовое сравнение ломалось при каждом создании проекта;
- каждый указатель по значению равен `webstorm-config-ide`: два в
  `project.default.xml`, `PREFERRED_PROJECT_CODE_STYLE` в `code.style.schemes`
  и профиль в `editor.xml`; фантомный `codestyles/codeStyleConfig.xml`
  отсутствует;
- каждый трекаемый файл `.idea/` не изменён против HEAD: список берётся из
  `git ls-files`, а не из ручного перечня. Каталог без `.git` даёт явный
  `[SKIP]`, а нечитаемый `.git` - `[FAIL]`.

Машинные проверки IDE выполняются локально (pre-push); CI проверяет только
репозиторную часть. На машине без WebStorm IDE-проверки пропускаются.

Проверка перед коммитом:

```bash
npm run check:style-consistency
git diff .idea/codeStyles/Project.xml
```

`check:style-consistency` сравнивает `.editorconfig`, `.prettierrc` и
`Project.xml` на формат (включая `semi`, `bracketSpacing` и EOL), а
`Project_Default.xml` - с порогами из `scripts/lib/thresholds.ts`; любое
расхождение валит гейт. После обновления IDE или смены схемы
запустите `npm run gen:ide-reference` и закоммитьте обновлённый
`generated/ide-reference/` вместе с `.idea/`, затем `npm run sync:ide` -
глобальная копия останется производной от проектного `Project.xml`.

### Рабочие зоны: почему `tsconfig` не использует `**/*.ts`

Репозиторий содержит служебные каталоги - `drafts/`, `coverage/`, `dev/`,
`.superpowers/`, `.opencode/`, `.agents/`, `.awb/`. В них попадают отчёты,
покрытие и состояние IDE-агента. Ни один из них не является частью проекта,
поэтому все инструменты их игнорируют.

Раньше `tsconfig.json` включал `**/*.ts`, и компилятор подхватывал любой
временный файл из этих каталогов. Тогда `npm run typecheck` и pre-push хук
падали с ошибкой в чужом файле. Сейчас `include` перечисляет корни явно:

```json
"include": ["src", "server", "scripts", "tests", "vitest.config.ts"]
```

Форк получает те же правила: его исходники лежат в `src/` или `server/`, оба
каталога в списке.

Гейт `npm run check:workspace-zones` сверяет списки игнорируемых зон в двух
направлениях. Прямое: зона из `scripts/lib/workspace-zones.ts` должна быть у
каждого инструмента - `.gitignore`, `.prettierignore`, `.stylelintignore`,
`.markdownlintignore`, `eslint.config.js`, `eslint.metrics.config.js` и
`exclude` в `tsconfig.base.json`. Обратное: каталог, который список объявил,
должен быть в списке владельца; иначе гейт падает с именем записи и
инструментом. Дополнительно гейт требует, чтобы globs в `include` у
`vitest.config.ts` были привязаны к каталогу (`src/**`, а не `**`), а паттерны
`lint-staged` в `package.json` не накрывали рабочую зону. Обратная сверка
разбирает только простые записи-каталоги (`dir/` и `dir/**`): исключения по
файлам, вложенные пути и правила со `*` внутри имени она не читает.

## Согласованность IDE и CI

```text
Save в WebStorm  ->  Prettier + ESLint (Stylelint — подсветка)
git commit       ->  Husky + lint-staged (те же инструменты из CLI)
git push         ->  typecheck + тесты + check:ide-state (pre-push)
```

Если при коммите много неожиданных правок — проверьте шаги 2–4.

### Где проверяется каждое правило

Обязательность не угадывается: у каждого правила назван канал проверки.
Канал «commit» — husky pre-commit, «CI» — `.github/workflows/ci.yml`, «IDE» —
инспекции WebStorm, «advisory» — `npm run lint:metrics` (CI-шаг не блокирует).

| Правило                                            | Закреплено                              | Проверяется       |
| -------------------------------------------------- | --------------------------------------- | ----------------- |
| TS/JS-файл до 250 строк; исключения — с причиной   | `scripts/check-file-length.ts`          | commit + CI       |
| Шаблоны рендерятся чисто: render -> eslint -> tsc  | `scripts/check-templates.ts`            | CI                |
| docs согласованы с конфигами                       | `scripts/check-docs.ts`                 | CI                |
| ESLint-правила кода (в т.ч. без `warn`)            | `eslint.config.js`                      | IDE + commit + CI |
| Промисы: no-floating/misused-promises              | `eslint.config.js` (type-aware)         | IDE + CI          |
| Юникод в коде и сниппетах (проза - вручную)        | `eslint-rules`                          | IDE + commit + CI |
| Markdown не длиннее 120                            | markdownlint MD013, `.editorconfig`     | IDE + commit + CI |
| Метрики: 60/15/4/4, IDE-only 25/30                 | `eslint.metrics.config.js`, профиль IDE | IDE + advisory    |
| TS-типы (tsc), тесты                               | `tsconfig.json`, `vitest.config.ts`     | push + CI         |
| Prod-аудит зависимостей (high+)                    | `.github/workflows/ci.yml`              | CI                |
| Ревью-сигналы (размер, состав, `useState`)         | `AGENTS.md` §4.2                        | ревью             |
| Согласованность формата и порогов профиля IDE      | `scripts/check-style-consistency.ts`    | CI                |
| Рабочие зоны игнорируются всеми инструментами      | `scripts/check-workspace-zones.ts`      | CI                |
| Схемы и указатели IDE совпадают с репозиторием     | `scripts/check-ide-state.ts`            | pre-push + CI     |
| `no-console`: приложение error, скрипты/сервер off | `eslint.config.js`                      | IDE + commit + CI |
| Вложенность функций (порог 4)                      | `eslint.metrics.config.js`, профиль IDE | IDE + advisory    |

## Windows

Husky pre-commit проверяет staged-файлы через `node scripts/check-file-length.ts`
(кроссплатформенно); `npm run check:file-length` — тот же скрипт с `--all` по всему
дереву (запускается в CI). Нужны: Node.js >= 22.22.2, Git. Pre-commit останавливается
на первой ошибке.
