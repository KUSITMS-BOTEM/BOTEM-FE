import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { clickFundingCard, loginToHome } from "./helpers";

const [product1, product2] = MOCK_RECOMMENDED_PRODUCTS;

// 펑 연출이 끝나야 이동하는 카드가 있어, 연출을 건너뛰는 모션 줄이기 설정으로 흐름만 검증한다
test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("홈 펀딩 카드 열기", () => {
  // 결과 목(MOCK_RESULTS)에 19번 데이터가 없어 공개 화면 내용은 참여자 0명으로 나오므로 이동까지만 본다
  test("마감 전 목표를 채운 펀딩은 카드를 누르면 공개 화면으로 이동한다", async ({ page }) => {
    await loginToHome(page, "EARLY_COMPLETE");

    await clickFundingCard(page, product2.name);

    await expect(page).toHaveURL("/funding/19/reveal");
  });

  test("마감 후 확인 대기가 없는 펀딩은 카드를 누르면 공개 화면으로 이동한다", async ({ page }) => {
    await loginToHome(page, "CLOSED_OPEN");

    await clickFundingCard(page, product2.name);

    await expect(page).toHaveURL("/funding/13/reveal");
    await expect(page.getByRole("heading", { name: /보탬을 보냈어요/ })).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 공개");
  });

  test("마감 후 확인 대기가 남은 펀딩은 입금을 모두 확인해야 공개 화면으로 갈 수 있다", async ({
    page,
  }) => {
    await loginToHome(page, "CLOSED_PENDING");

    await clickFundingCard(page, product1.name);

    const sheet = page.getByRole("dialog", { name: "입금 확인" });
    const revealButton = sheet.getByRole("button", { name: "팡! 열어보기" });
    await expect(sheet.getByText("확인이 필요한 보탬이 2건 있어요.")).toBeVisible();
    await expect(revealButton).toHaveCount(0);
    await expectNoA11yViolations(page, "입금 확인 시트");
    await sheet.getByText("전체 선택", { exact: true }).click();
    await sheet.getByRole("button", { name: "받았어요", exact: true }).click();

    await expect(sheet.getByText("모든 내역을 확인했어요")).toBeVisible();
    await revealButton.click();

    await expect(page).toHaveURL("/funding/12/reveal");
  });
});
