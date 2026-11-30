import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CODE_STYLE_SCHEMES_POINTER, EDITOR_POINTER, SCHEME_NAME } from "../../scripts/lib/ide-state.ts";

/**
 * Canonical content of `options/project.default.xml`.
 * @returns {string} file content
 */
export const correctProjectOptions = () =>
  `<application>\n  <component name="ProjectManager">\n    <defaultProject>\n` +
  `      <component name="InspectionProjectProfileManager">\n` +
  `        <option name="PROJECT_PROFILE" value="${SCHEME_NAME}" />\n` +
  `        <option name="USE_PROJECT_PROFILE" value="false" />\n` +
  `        <version value="1.0" />\n` +
  `      </component>\n` +
  `      <component name="ProjectCodeStyleConfiguration">\n` +
  `        <option name="PREFERRED_SCHEME" value="${SCHEME_NAME}" />\n` +
  `      </component>\n    </defaultProject>\n  </component>\n</application>\n`;

/**
 * Canonical content of `options/code.style.schemes`.
 * @returns {string} file content
 */
export const correctCodeStyleSchemes = () =>
  `<application>\n  <component name="${CODE_STYLE_SCHEMES_POINTER.owner}">\n` +
  `    <option name="${CODE_STYLE_SCHEMES_POINTER.option}" value="${SCHEME_NAME}" />\n` +
  `  </component>\n</application>\n`;

/**
 * Canonical content of `options/editor.xml`.
 * @returns {string} file content
 */
export const correctEditor = () =>
  `<application>\n  <component name="${EDITOR_POINTER.component}" ` +
  `${EDITOR_POINTER.attribute}="${SCHEME_NAME}" />\n</application>\n`;

/**
 * Write the three pointer files with canonical values into a WebStorm directory.
 * @param {string} dir - path to the WebStorm directory
 * @returns {void}
 */
export const writeCorrectPointers = (dir) => {
  writeFileSync(join(dir, "options", "project.default.xml"), correctProjectOptions());
  writeFileSync(join(dir, "options", "code.style.schemes"), correctCodeStyleSchemes());
  writeFileSync(join(dir, "options", "editor.xml"), correctEditor());
};

/**
 * Write the three pointer files with drifted values into a WebStorm directory.
 * @param {string} dir - path to the WebStorm directory
 * @returns {void}
 */
export const writeDriftedPointers = (dir) => {
  writeFileSync(
    join(dir, "options", "project.default.xml"),
    correctProjectOptions().replaceAll(`value="${SCHEME_NAME}"`, 'value="Default"'),
  );
  writeFileSync(
    join(dir, "options", "code.style.schemes"),
    correctCodeStyleSchemes().replaceAll(`value="${SCHEME_NAME}"`, 'value="Default"'),
  );
  writeFileSync(join(dir, "options", "editor.xml"), correctEditor().replaceAll(`="${SCHEME_NAME}"`, '="Default"'));
};

/**
 * Assert that all three pointer files hold their canonical values.
 * @param {string} dir - path to the WebStorm directory
 * @returns {void}
 */
export const assertCorrectPointers = (dir) => {
  assert.equal(readFileSync(join(dir, "options", "project.default.xml"), "utf8"), correctProjectOptions());
  assert.equal(readFileSync(join(dir, "options", "code.style.schemes"), "utf8"), correctCodeStyleSchemes());
  assert.equal(readFileSync(join(dir, "options", "editor.xml"), "utf8"), correctEditor());
};
