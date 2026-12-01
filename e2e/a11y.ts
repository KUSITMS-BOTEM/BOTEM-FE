import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// 색 대비가 모자란 브랜드·시맨틱 토큰 조합(글자색/배경색). 토큰을 바꾸려면 디자인 결정이 필요해 이 조합만 허용한다
// (docs/decisions/a11y_color_contrast_excluded.md). 목록 밖 조합은 새로 생긴 대비 문제라 실패한다
const KNOWN_LOW_CONTRAST = new Set([
  "#ffffff/#ff6200", // 주 버튼·CTA (text-on-fill / fill-brand)
  "#d45000/#fff0eb", // 약한 브랜드 버튼·뱃지 (text-brand / fill-brand-weak)
  "#9e9e9e/#ffffff", // 입력칸 placeholder
  "#d45000/#ffffff", // 텍스트 버튼·브랜드 텍스트
  "#e47983/#ffffff", // 입력칸 에러 문구
  "#ffffff/#f04452", // 위험 버튼
  "#ff6200/#fff0eb", // 공개 화면 칩 (fill-brand / fill-brand-weak)
  "#fc298a/#ffeef2", // 공개 화면 칩 (fill-pink / fill-pink-weak)
  "#00a1e2/#ecf5fb", // 공개 화면 칩 (fill-blue / fill-blue-weak)
  "#808080/#f7f7f7", // 값을 고르기 전 SelectBox 안내 문구 (text-quaternary / fill-neutral-weak)
]);

type AxeNode = { target: unknown[]; any: { id: string; data: unknown }[] };
type ContrastData = { fgColor?: string; bgColor?: string };

const contrastPair = (node: AxeNode) => {
  const data = node.any.find(check => check.id === "color-contrast")?.data as
    ContrastData | undefined;
  return `${data?.fgColor}/${data?.bgColor}`;
};

const describeNode = (id: string, node: AxeNode) => {
  const target = node.target.join(" ");
  return id === "color-contrast" ? `${target} (${contrastPair(node)})` : target;
};

// soft 단언이라 위반이 있어도 흐름은 끝까지 진행되고, 화면별 위반이 한 번에 모두 보고된다
export const expectNoA11yViolations = async (page: Page, screen: string) => {
  // 색 대비는 그려진 색을 재므로 중간 상태를 피한다. 클릭한 버튼에 남은 hover 색을 치우고,
  // reducedMotion에서도 framer-motion이 남겨 두는 opacity 페이드가 끝난 뒤에 검사한다
  await page.mouse.move(0, 0);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        // 로딩 shimmer 같은 무한 반복은 끝나지 않으므로 기다리지 않는다
        .filter(animation => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map(animation => animation.finished.catch(() => null)),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  const summary = violations
    .map(({ id, nodes }) => ({
      id,
      nodes:
        id === "color-contrast"
          ? nodes.filter(node => !KNOWN_LOW_CONTRAST.has(contrastPair(node)))
          : nodes,
    }))
    .filter(({ nodes }) => nodes.length > 0)
    .map(({ id, nodes }) => `${id}: ${nodes.map(node => describeNode(id, node)).join(" | ")}`);
  expect.soft(summary, `${screen} 접근성 위반`).toEqual([]);
};
