import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { seedLoginCookies } from "../home/helpers";
import { expectPurchaseTab } from "./helpers";

// 위시 목(src/apis/wish/wishService.msw.ts)은 추천 상품 1~5번이다. 모인 420,000원 안에서 고를 수 있는 건
// AVAILABLE인 1번(359,000원)·5번(59,000원)이고, 3번(492,000원)은 금액을 넘고 2·4번은 상태가 맞지 않는다
const [wish1, wish2, wish3, , wish5] = MOCK_RECOMMENDED_PRODUCTS;
// 상품 변경 목이 바꾼 상품에 넣는 구매 링크
const CHANGED_PRODUCT_URL = "https://link.coupang.com/a/example";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("서프라이즈 받는 사람의 선물 바꾸기", () => {
  test("목표 미달 결과에서 위시로 선물을 바꾸고 바꾼 선물을 사러 간다", async ({ page }) => {
    // 상품 변경 목은 브라우저 메모리에 남으므로 처음 한 번만 이동하고 이후는 화면 안에서 넘어간다
    await seedLoginCookies(page);
    await page.goto("/surprised/22/result");
    await page.getByRole("button", { name: "다른 선물 고르기" }).click();

    await expect(page).toHaveURL("/surprised/22/change-gift");
    await expect(page.getByText(/모인 420,000원 안에서\s*골라보세요/)).toBeVisible();
    const wishButton = (name: string) => page.getByRole("button").filter({ hasText: name });
    await expect(wishButton(wish1.name)).toBeVisible();
    await expect(wishButton(wish5.name)).toBeVisible();
    await expect(wishButton(wish2.name)).toHaveCount(0);
    await expect(wishButton(wish3.name)).toHaveCount(0);
    await expectNoA11yViolations(page, "서프라이즈 다른 선물 고르기");
    await wishButton(wish1.name).click();

    await expect(page).toHaveURL(`/surprised/22/change-gift/wish/${wish1.id}`);
    await page.getByRole("button", { name: "이 선물로 변경하기" }).click();
    const buy = page.getByRole("button", { name: "쿠팡에서 선물 사러 가기" });
    await expect(buy).toBeVisible();
    // 서프라이즈는 선물 인증을 하지 않는다 (docs/decisions/surprise_gift_flow_without_verification.md)
    await expect(page.getByText("24시간 안에 구매 후 인증해 주세요")).toHaveCount(0);
    await expectNoA11yViolations(page, "서프라이즈 위시 변경");
    await expectPurchaseTab(page, buy, CHANGED_PRODUCT_URL);

    await page.getByRole("button", { name: "뒤로 가기" }).click();
    await expect(page).toHaveURL("/surprised/22/result");
    await expect(page.getByText(wish1.name, { exact: true })).toBeVisible();
    await expect(page.getByText("변경한 선물")).toBeVisible();
    await expect(page.getByRole("button", { name: "다른 선물 고르기" })).toHaveCount(0);
  });
});
