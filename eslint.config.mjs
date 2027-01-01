// For more info, see https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import storybook from "eslint-plugin-storybook";

import tsParser from "@typescript-eslint/parser";
import { defineConfig, globalIgnores } from "eslint/config";

// 코드 전체는 oxlint(.oxlintrc.json)가 검사한다. 여기서는 oxlint가 지원하지 않는 Storybook 규칙만 검사한다
const eslintConfig = defineConfig([
  globalIgnores([".next/**", "out/**", "build/**", "public/mockServiceWorker.js"]),
  {
    files: ["**/*.stories.{ts,tsx}", ".storybook/main.ts"],
    languageOptions: { parser: tsParser },
  },
  ...storybook.configs["flat/recommended"],
  // oxlint가 쓰는 eslint-disable 주석을 ESLint가 미사용으로 보고 --fix로 지우지 않게 한다
  { linterOptions: { reportUnusedDisableDirectives: "off" } },
]);

export default eslintConfig;
