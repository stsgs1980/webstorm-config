# Источники проверки документации

Это справочник для аудитора: официальные страницы, по которым 30.11.2026 сверены
утверждения в `docs/`. Утверждения, которых официальная документация не
подтверждает (поведение конкретной сборки IDE, имена внутренних XML-опций,
пороги репозитория, статусы YouTrack), помечены в документах `[ENV-LOCKED]`.

Страницы WebStorm соответствуют версии 2026.3. При обновлении IDE формулировки
могут измениться — перепроверяйте цитаты, а не только ссылки.

## Локальный перевод справки

Русская офлайн-копия справки WebStorm 2026.3, 800 тем:
`C:\Users\stsgr\Desktop\Webstorm Config local or Global\webstorm-docs-ru`.
Оригиналы — в `source/`, перевод — в `ru/`; перевод сделан с этих же страниц.

Эти страницы закрыли спорные вопросы:

- `configure-project-settings.html` — настройки по умолчанию для новых проектов;
- `creating-projects-in-product.html` — шаблон обещает сохранить настройки `.idea`;
- `running-inspections.html` — анализ изменённых файлов перед коммитом;
- `copying-code-style-settings.html` — `.idea/codeStyles/codeStyleConfig.xml`;
- `settings-code-style-javascript.html` — подписи «Используйте двойной кавычки
  всегда» и «Добавлять при многострочном вводе»;
- `using-file-watchers.html` — «Сохраняется в проекте/IDE»;
- `chrome-connect-plugin.html` — плагин и скилл `@Chrome`;
- `directories-used-by-the-ide-to-store-settings-caches-plugins-and-logs.html` —
  подпапки `codestyles`, `inspection`, `fileTemplates`, `options`.

Ищите по фактическому тексту страницы: поиск моих гипотетических русских
эквивалентов («Использовать двойные кавычки всегда», «Добавлять при переносе»)
дал ложные пропуски. Формулировки выше взяты из `ru/` дословно.

## WebStorm: проекты и уровни настроек

- [Configuring IDE and project settings][s1]
- [Configure project settings](https://www.jetbrains.com/help/webstorm/configure-project-settings.html)
- [Project](https://www.jetbrains.com/help/webstorm/project.html)
- [Creating projects](https://www.jetbrains.com/help/webstorm/creating-projects-in-product.html)
- [Directories used by the IDE][s2]
- [Sharing IDE settings](https://www.jetbrains.com/help/webstorm/sharing-your-ide-settings.html)

## WebStorm: стиль кода и EditorConfig

- [Code style](https://www.jetbrains.com/help/webstorm/code-style.html)
- [Configuring code style](https://www.jetbrains.com/help/webstorm/configuring-code-style.html)
- [JavaScript code style settings](https://www.jetbrains.com/help/webstorm/settings-code-style-javascript.html)
- [EditorConfig](https://www.jetbrains.com/help/webstorm/editorconfig.html)
- [Reformat and rearrange code](https://www.jetbrains.com/help/webstorm/reformat-and-rearrange-code.html)

## WebStorm: инспекции и профили

- [Code inspection](https://www.jetbrains.com/help/webstorm/code-inspection.html)
- [Customizing inspection profiles](https://www.jetbrains.com/help/webstorm/customizing-profiles.html)
- [Running inspections](https://www.jetbrains.com/help/webstorm/running-inspections.html)
- [Scopes and file colors](https://www.jetbrains.com/help/webstorm/configuring-scopes-and-file-colors.html)
- [Spelling](https://www.jetbrains.com/help/webstorm/spelling.html)

## WebStorm: шаблоны и линтеры

- [File and code templates](https://www.jetbrains.com/help/webstorm/using-file-and-code-templates.html)
- [File templates](https://www.jetbrains.com/help/webstorm/file-templates.html)
- [Template settings](https://www.jetbrains.com/help/webstorm/settings-file-and-code-templates.html)
- [Live templates](https://www.jetbrains.com/help/webstorm/using-live-templates.html)
- [Sharing live templates](https://www.jetbrains.com/help/webstorm/sharing-live-templates.html)
- [Creating live templates](https://www.jetbrains.com/help/webstorm/creating-and-editing-live-templates.html)
- [Template variables](https://www.jetbrains.com/help/webstorm/template-variables.html)
- [ESLint](https://www.jetbrains.com/help/webstorm/eslint.html)
- [Prettier](https://www.jetbrains.com/help/webstorm/prettier.html)
- [Stylelint](https://www.jetbrains.com/help/webstorm/stylelint.html)
- [Vitest](https://www.jetbrains.com/help/webstorm/vitest.html)
- [File watchers](https://www.jetbrains.com/help/webstorm/using-file-watchers.html)
- [Actions on save](https://www.jetbrains.com/help/webstorm/saving-and-reverting-changes.html)
- [TypeScript support](https://www.jetbrains.com/help/webstorm/typescript-support.html)

## Vitest, Testing Library, Playwright

- [Vitest configuration](https://vitest.dev/config/)
- [Test environment](https://vitest.dev/config/environment)
- [Environments guide](https://vitest.dev/guide/environment)
- [passWithNoTests](https://vitest.dev/config/passwithnotests)
- [setupFiles](https://vitest.dev/config/setupfiles)
- [globals](https://vitest.dev/config/globals)
- [Coverage configuration](https://vitest.dev/config/coverage)
- [Coverage guide](https://vitest.dev/guide/coverage)
- [CLI](https://vitest.dev/guide/cli.html)
- [Expect API](https://vitest.dev/api/expect)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [user-event](https://testing-library.com/docs/user-event/intro/)
- [jest-dom](https://github.com/testing-library/jest-dom)
- [Playwright browsers](https://playwright.dev/docs/browsers)
- [Playwright configuration](https://playwright.dev/docs/test-configuration)
- [Istanbul reporters](https://istanbul.js.org/docs/advanced/alternative-reporters/)

## Markdown, ESLint, Prettier, GitHub

- [MD013](https://raw.githubusercontent.com/DavidAnson/markdownlint/main/doc/md013.md)
- [MD040](https://raw.githubusercontent.com/DavidAnson/markdownlint/main/doc/md040.md)
- [markdownlint README](https://raw.githubusercontent.com/DavidAnson/markdownlint/main/README.md)
- [ESLint markdown processor](https://github.com/eslint/markdown)
- [Prettier options](https://prettier.io/docs/options)
- [GitHub basic writing syntax][s3]
- [Push protection][s4]
- [Conventional Commits](https://conventionalcommits.org/en/v1.0.0/)
- [commitlint getting started](https://commitlint.js.org/guides/getting-started.html)
- [commitlint local setup](https://commitlint.js.org/guides/local-setup.html)
- [Husky](https://typicode.github.io/husky/)
- [Husky get started](https://typicode.github.io/husky/get-started.html)
- [lint-staged](https://github.com/lint-staged/lint-staged)
- [npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit)

## Стеки и языки

- [Vite](https://vite.dev/guide/)
- [Vue](https://vuejs.org/guide/quick-start.html)
- [SvelteKit](https://svelte.dev/docs/kit/introduction)
- [Astro](https://docs.astro.build/en/install-and-setup/)
- [Astro React integration](https://docs.astro.build/en/guides/integrations-guide/react/)
- [eslint-plugin-astro](https://raw.githubusercontent.com/ota-meshi/eslint-plugin-astro/main/README.md)
- [eslint-plugin-vue](https://eslint.vuejs.org/user-guide/)
- [Next.js](https://nextjs.org/docs/app/getting-started/installation)
- [TypeScript tsconfig](https://www.typescriptlang.org/tsconfig/)
- [TypeScript compiler options](https://www.typescriptlang.org/docs/handbook/compiler-options.html)
- [Basic types](https://www.typescriptlang.org/docs/handbook/2/basic-types.html)
- [typescript-eslint: explicit return type](https://typescript-eslint.io/rules/explicit-function-return-type/)
- [typescript-eslint: empty object type](https://typescript-eslint.io/rules/no-empty-object-type/)

## HTTP и безопасность

- [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.txt)
- [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585.txt)
- [RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.txt)
- [IETF draft: Idempotency-Key][s5] — черновик, не RFC
- [OWASP Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
- [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
- [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [OWASP Error Handling](https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html)
- [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- [OWASP CORS](https://cheatsheetseries.owasp.org/cheatsheets/CORS_Security_Cheat_Sheet.html)
- [OWASP XSS Prevention][s6]
- [OWASP Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html)

## Что осталось без подтверждения

Поиск по всем 800 темам `ru/` и 800 темам `source/` дал 0 совпадений для
`PREFERRED_SCHEME`, `PREFERRED_PROJECT_CODE_STYLE`, `myRunOnSave`,
`watcherTasks`, `USE_PER_PROJECT_SETTINGS`, `IJPL-101766`, `IJPL-37162`,
`WEB-79586`, `TS 7` и `WS-263.7307.202`.

Значит, официальные страницы молчат о внутренних именах XML-опций, числах в
`scripts/lib/thresholds.ts`, статусах JetBrains-тикетов и номере сборки.
Пути machine-копий на второй машине и поведение конкретной сборки тоже не
описываются. Эти утверждения помечены `[ENV-LOCKED]` в документах и остаются
гипотезами до проверки в целевом окружении — не подтверждёнными фактами.

Правило «проект перекрывает глобальные» в справке прямо не сформулировано:
сказано только, что проектные настройки действуют в текущем проекте, а
глобальные — во всех проектах установки. Поэтому `docs/webstorm.md` использует
именно эту формулировку вместо слова «перекрывает», которого в справке нет.

## Определения ссылок

[s1]: https://www.jetbrains.com/help/webstorm/configuring-project-and-ide-settings.html
[s2]: https://www.jetbrains.com/help/webstorm/directories-used-by-the-ide-to-store-settings-caches-plugins-and-logs.html
[s3]: https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github
[s4]: https://docs.github.com/en/code-security/secret-scanning/push-protection-for-repositories-and-organizations
[s5]: https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header-07
[s6]: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
