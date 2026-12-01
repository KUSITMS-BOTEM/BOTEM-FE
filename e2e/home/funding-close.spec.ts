import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { clickFundingCard, loginToHome } from "./helpers";

const product4 = MOCK_RECOMMENDED_PRODUCTS[3];

test.use({ contextOptions: { reducedMotion: "reduce" } });

// 마감 목은 상태를 저장하지 않아 마감 뒤 카드가 바뀌지 않으므로, 마감 요청이 나가는 데까지만 검증한다
test.describe("펀딩 조기 마감", () => {
  test("진행 중인 펀딩은 상세의 더보기에서 조기 마감할 수 있다", async ({ page }) => {
    await loginToHome(page, "IN_PROGRESS");

    await clickFundingCard(page, product4.name);
    await expect(page).toHaveURL("/funding/16");

    await expect(page.getByRole("button", { name: "더보기" })).toBeVisible();
    await expectNoA11yViolations(page, "개설자 펀딩 상세");
    await page.getByRole("button", { name: "더보기" }).click();
    const closeMenu = page
      .getByRole("dialog", { name: "더보기" })
      .getByRole("button", { name: /조기 마감하기/ });
    await expect(closeMenu).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 상세 더보기");
    await closeMenu.click();

    const confirm = page.getByRole("dialog", { name: "지금 마감할까요?" });
    await expect(confirm.getByRole("button", { name: "예" })).toBeVisible();
    await expectNoA11yViolations(page, "조기 마감 확인");
    const closeRequest = page.waitForRequest(
      request => request.method() === "POST" && request.url().endsWith("/api/fundings/16/close"),
    );
    await confirm.getByRole("button", { name: "예" }).click();

    await closeRequest;
    await expect(confirm).toBeHidden();
  });

  test("마감 전 목표를 채운 서프라이즈는 지금 보내면 마감하고 선물 준비 화면으로 이동한다", async ({
    page,
  }) => {
    await loginToHome(page, "SURPRISE");

    await clickFundingCard(page, product4.name);
    const sendNow = page
      .getByRole("dialog", { name: "지금 선물을 보낼까요?" })
      .getByRole("button", { name: "지금 보내기" });
    await expect(sendNow).toBeVisible();
    await expectNoA11yViolations(page, "서프라이즈 지금 보내기 확인");
    await sendNow.click();

    await expect(page).toHaveURL("/funding/23/surprise-gift");
  });

  test("마감 전 목표를 채운 서프라이즈는 마감일에 보내기를 고르면 홈에 머문다", async ({
    page,
  }) => {
    await loginToHome(page, "SURPRISE");

    await clickFundingCard(page, product4.name);
    const dialog = page.getByRole("dialog", { name: "지금 선물을 보낼까요?" });
    await dialog.getByRole("button", { name: "마감일에 보낼게요" }).click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL("/home");
  });
});
