import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// 색 대비는 브랜드·시맨틱 토큰을 바꿔야 해서 디자인 결정으로 넘겼다 (docs/decisions/a11y_color_contrast_excluded.md)
const DISABLED_RULES = ["color-contrast"];

// soft 단언이라 위반이 있어도 흐름은 끝까지 진행되고, 화면별 위반이 한 번에 모두 보고된다
export const expectNoA11yViolations = async (page: Page, screen: string) => {
  const { violations } = await new AxeBuilder({ page }).disableRules(DISABLED_RULES).analyze();
  const summary = violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(" ")).join(" | ")}`,
  );
  expect.soft(summary, `${screen} 접근성 위반`).toEqual([]);
};
