<!-- noinspection GrazieInspection,GrazieStyle -->

# WebStorm: синхронизация машинных настроек

Runbook: как перенести настройки из репозитория на машину за 15-20 минут.
Исторические статусы и аудит велись здесь до 02.11.2026; открытые задачи
переехали в GitHub issues. Проектные настройки, которые работают из клона,
описаны в [webstorm.md](webstorm.md).

## Что где живёт

| Настройка         | Файл в репозитории                       | Из клона | Действие на машине              |
| ----------------- | ---------------------------------------- | -------- | ------------------------------- |
| Code Style        | `.idea/codeStyles/`                      | `[OK]`   | шаг 0: sync:ide (ручной: шаг 1) |
| Профиль инспекций | `.idea/inspectionProfiles/`              | `[OK]`   | шаг 0: sync:ide (ручной: шаг 2) |
| ESLint и Prettier | `.idea/jsLinters/`, `.idea/prettier.xml` | `[OK]`   | шаг 5: для новых                |
| File templates    | `.idea/fileTemplates/`                   | `[OK]`   | шаг 3: Copy to IDE              |
| Live templates    | `.idea/liveTemplates/`                   | `[FAIL]` | шаг 4: импорт XML               |
| Словарь           | `.idea/dictionaries/`                    | `[OK]`   | шаг 7: Accepted Words           |
| File Watchers     | нет                                      | -        | шаг 6: вручную                  |

`%APPDATA%\JetBrains\WebStorm<версия>` - каталог конкретной установки; номер
версии меняется при обновлении IDE, поэтому в путях он не зашит.

## Проектный уровень и глобальный

Настройки живут на двух уровнях, и это главный источник путаницы. В выпадающих
списках IDE проектный уровень виден как `Project` / `Project Default`, а
глобальный - как `webstorm-config-ide`:

| Уровень    | Файл                                               | Кто применяет      |
| ---------- | -------------------------------------------------- | ------------------ |
| Проектный  | `.idea/codeStyles/Project.xml`                     | этот репозиторий   |
| Проектный  | `.idea/inspectionProfiles/Project_Default.xml`     | этот репозиторий   |
| Глобальный | `%APPDATA%\...\codestyles\webstorm-config-ide.xml` | все проекты машины |
| Глобальный | `%APPDATA%\...\inspection\webstorm-config-ide.xml` | все проекты машины |

В самом репозитории правильно оставить проектный уровень: переключение на
глобальную копию убирает из проверок scope `generated_changelog`, который
привязан к этому репозиторию.

Глобальные копии - производные репозитория: другие проекты этой машины
наследуют через них тот же стиль, сами схему из репозитория не подтягивают
(проба 14.11.2026). Они не хранилище: `.idea/` - единственное место ручного
редактирования, `npm run gen:ide-reference` собирает из него
`generated/ide-reference/`, `npm run sync:ide` разворачивает его на машину
вместе с указателями: `PREFERRED_SCHEME` и `PROJECT_PROFILE` в
`options/project.default.xml`, `PREFERRED_PROJECT_CODE_STYLE` в
`options/code.style.schemes` и профиль в `options/editor.xml`. Гейт
`npm run check:ide-state` проверяет свежесть эталона, наличие всех опций эталона
в машинной копии, значения всех четырёх указателей и неизменность проектных
файлов в `.idea/` против HEAD. IDE может дописывать свои дефолтные опции —
это не дрейф; дрейфом считается изменение или потеря наших опций.
Машинные проверки IDE выполняются локально (pre-push); CI проверяет только
репозиторную часть. На машине без WebStorm IDE-проверки пропускаются.

## Порядок синхронизации

Перед `npm run sync:ide` закройте WebStorm: при работающей IDE она записывает
глобальные копии на диск при сохранении настроек и выходе, поэтому
восстановленный файл может быть сразу перезаписан. То же условие относится
к ручным шагам 1-8.

**Шаг 0 (канон): `npm run sync:ide`.** Разворачивает на машину копии схем из
`generated/ide-reference/` и указатели, которые их выбирают, — за один прогон.
Машинным профилем инспекций по умолчанию становится `webstorm-config-ide`
(копия с FileLength 250; скоупов в ней нет - генератор их вырезает), а не
стоковый IDE Default. Каталог установки скрипт находит сам
(`resolveJetbrainsRoot`); путь перекрывается опцией `--jetbrains-root`.
Перед запуском эталон должен быть свежим: `npm run gen:ide-reference`.

Шаги 1-8 - ручной fallback на случай, когда `sync:ide` недоступен. Они дают
то же состояние, но выполняются руками и по одному пункту.

1. **`Code Style -> Global`.** В `Settings -> Editor -> Code Style` выберите схему
   проекта и нажмите Save as Global.
2. **Профиль инспекций.** Ручной шаг оставляет машинным профилем стоковый
   IDE Default - без FileLength 250 и без скоупа generated_changelog; шаг 0
   вместо него ставит копию `webstorm-config-ide`.
3. **`File templates -> IDE`.** `File and Code Templates -> Copy to IDE`; шаблоны
   станут доступны во всех проектах машины.
4. **Live templates.** Скопировать XML из `.idea/liveTemplates/` и вставить в
   `Settings -> Editor -> Live Templates`; включить контексты TypeScript/TSX.
   Каталог проекта IDE не читает (IDEABKL-5033).
5. **Settings for New Projects.** Prettier и ESLint - Automatic + on save;
   Stylelint - on save, если проект с CSS.
6. **File Watchers.** Stylelint и markdownlint; вотчер длины файла не нужен -
   его проверяет pre-commit.
7. **Словарь.** `Spelling -> Accepted Words`: перенести слова проекта.
8. **Analyze code.** Включить в `Commit tool window -> Settings -> Commit Checks`.

## Проверка

- `rafce` + Tab в `.tsx`: компонент разворачивается, имя вычислено.
- Settings -> Editor -> Code Style: схема подписана "(Project)".
- Сохранение файла не даёт двойных правок (см. задачу про Save Actions).
- `npm run check:ide-state` зелёный: копии и указатели совпали с эталоном.
- `npm run check:templates`, `npm run lint`, `npm run format:check` зелёные.

## Задачи

Задачи ведутся в GitHub issues репозитория. Заводить новые - в issues, а не
в этом файле: журнал статусов больше не ведётся.
