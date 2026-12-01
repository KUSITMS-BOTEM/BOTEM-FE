// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsxA11y from "eslint-plugin-jsx-a11y";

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
  // eslint-config-next는 jsx-a11y 규칙 몇 개만 켠다. 플러그인은 이미 등록돼 있어 다시 등록하지 않고 recommended 규칙만 켠다
  {
    files: ["src/**/*.tsx"],
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      // 컴포넌트에 넘기는 autoFocus는 시트·팝오버가 열릴 때 포커스를 안으로 옮기는 의도된 API다
      "jsx-a11y/no-autofocus": ["error", { ignoreNonDOM: true }],
    },
  },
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
