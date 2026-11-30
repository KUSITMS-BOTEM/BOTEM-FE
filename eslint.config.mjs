// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// app → widgets → hooks → apis 방향
const restrictImports = (files, patterns) => ({
  files,
  rules: { "no-restricted-imports": ["error", { patterns }] },
});
const noKy = { group: ["ky"], message: "HTTP 요청은 apis service → hooks를 거쳐서 부른다" };

const layerBoundaries = [
  restrictImports(
    ["src/apis/**"],
    [
      {
        group: ["**/widgets/**", "**/components/**", "**/hooks/**"],
        message: "apis는 UI·훅을 import하지 않는다 (app → widgets → hooks → apis)",
      },
    ],
  ),
  restrictImports(
    ["src/hooks/**"],
    [
      {
        group: ["**/widgets/**", "**/components/**"],
        message: "hooks는 widgets·components를 import하지 않는다 (DOM은 ref·인자로 받는다)",
      },
    ],
  ),
  restrictImports(
    ["src/components/**"],
    [{ group: ["**/apis/**"], message: "공통 UI는 apis와 독립적으로 유지한다" }, noKy],
  ),
  restrictImports(["src/widgets/**"], [noKy]),
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...layerBoundaries,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "public/mockServiceWorker.js",
  ]),
  ...storybook.configs["flat/recommended"],
]);

export default eslintConfig;
