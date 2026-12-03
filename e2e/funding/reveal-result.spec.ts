import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome } from "../home/helpers";

// 결과 화면 상품은 관리 상세 목(펀딩 13 = 두 번째 추천 상품)에서 온다
const product2 = MOCK_RECOMMENDED_PRODUCTS[1];

// 팡 연출을 건너뛰어 흐름만 검증한다. 홈 카드 → 공개 화면 진입은 e2e/home/funding-card-open.spec.ts가 검증한다
test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("개설자 펀딩 공개와 결과", () => {
  test("목표를 달성한 펀딩은 팡을 열어 롤링페이퍼를 본 뒤 결과 화면에서 모은 금액을 확인한다", async ({
    page,
  }) => {
    await loginToHome(page, "CLOSED_OPEN");
    await page.goto("/funding/13/reveal");

    await expect(page.getByRole("heading", { name: /친구 8명이\s*보탬을 보냈어요/ })).toBeVisible();
    await expect(page.getByText("429,000원이 모였어요 · 목표 달성")).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 공개");
    await page.getByRole("button", { name: "메시지 열어보기" }).click();

    const giftCta = page.getByRole("button", { name: "선물 받으러 가기" });
    await expect(giftCta).toBeVisible();
    await expectNoA11yViolations(page, "롤링페이퍼");
    await giftCta.click();

    await expect(page).toHaveURL("/funding/13/result");
    await expect(page.getByRole("heading", { name: /429,000원이\s*모두 모였어요/ })).toBeVisible();
    await expect(page.getByText(product2.name, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "쿠팡에서 선물 사러 가기" })).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 결과");
  });
});
