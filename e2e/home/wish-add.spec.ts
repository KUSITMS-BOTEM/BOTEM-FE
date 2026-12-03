import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome, openFloatingMenuItem } from "./helpers";

// 목에서 아직 위시에 담지 않은(wishId 없음) 추천 상품
const unwishedProduct = MOCK_RECOMMENDED_PRODUCTS[2];

test.describe("홈에서 위시 추가", () => {
  test("플로팅 버튼으로 추천 상품을 위시에 담으면 위시 상세로 이동해 추가 안내를 보여준다", async ({
    page,
  }) => {
    await loginToHome(page, "SINGLE_FUNDING");
    await openFloatingMenuItem(page, "위시 추가");
    await expect(page).toHaveURL("/wish/recommended");

    // 상품 카드 링크는 접근 가능한 이름이 없어 안의 상품명으로 찾는다
    const productLink = page.getByRole("link").filter({ hasText: unwishedProduct.name });
    await expect(productLink).toBeVisible();
    await expectNoA11yViolations(page, "추천 위시 목록");
    await productLink.click();
    await expect(page).toHaveURL(`/wish/recommended/${unwishedProduct.id}`);
    await expect(page.getByRole("button", { name: "위시에 담기" })).toBeVisible();
    await expectNoA11yViolations(page, "추천 상품 상세");
    await page.getByRole("button", { name: "위시에 담기" }).click();

    await expect(page).toHaveURL(`/wish/${unwishedProduct.id}`);
    await expect(page.getByText("위시에 추가됐어요")).toBeVisible();
    await expectNoA11yViolations(page, "위시 상세");
  });
});
