import { expect, test } from "@playwright/test";

import { ERROR_MESSAGES } from "@/constants/errorMessages";
import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome, openFloatingMenuItem, pickFirstAvailableDate } from "./helpers";

const product1 = MOCK_RECOMMENDED_PRODUCTS[0];

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("홈에서 펀딩 열기", () => {
  test("플로팅 버튼으로 위시를 골라 금액·정보·계좌를 입력하면 펀딩이 열린다", async ({ page }) => {
    await loginToHome(page, "SINGLE_FUNDING");
    await openFloatingMenuItem(page, "펀딩 추가");

    const wishButton = page
      .getByRole("dialog", { name: "펀딩 열기" })
      .getByRole("button", { name: new RegExp(product1.name) });
    await expect(wishButton).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 열기 위시 선택");
    await wishButton.click();

    const amountStep = page.getByRole("dialog", { name: "금액 정보" });
    await amountStep.getByRole("button", { name: "기본 상품 가격" }).click();
    await expectNoA11yViolations(page, "펀딩 열기 금액 정보");
    await amountStep.getByRole("button", { name: "다음" }).click();

    const infoStep = page.getByRole("dialog", { name: "펀딩 정보" });
    await pickFirstAvailableDate(infoStep, "마감일");
    await infoStep.getByLabel("사연").fill("올해 생일 선물로 꼭 받고 싶어요");
    // 공약·다음 버튼은 사연 입력을 마치고(blur) 나서야 나타난다
    await infoStep.getByLabel("사연").blur();
    await expect(infoStep.getByRole("button", { name: "다음" })).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 열기 펀딩 정보");
    await infoStep.getByRole("button", { name: "다음" }).click();

    const accountStep = page.getByRole("dialog", { name: "계좌 정보" });
    // 대표 계좌가 채워져야 버튼이 활성화된다
    await expect(accountStep.getByRole("button", { name: "펀딩 열기" })).toBeEnabled();
    await expectNoA11yViolations(page, "펀딩 열기 계좌 정보");
    await accountStep.getByRole("button", { name: "펀딩 열기" }).click();

    const createRequest = page.waitForRequest(
      request => request.method() === "POST" && request.url().endsWith("/api/fundings"),
    );
    // 시트의 <dialog> 자체는 크기가 0이라 보임 여부는 안쪽 요소로 판단한다
    const confirmButton = page
      .getByRole("dialog", { name: "펀딩 열기 확인" })
      .getByRole("button", { name: "펀딩 열기" });
    await confirmButton.click();

    // 요청 본문은 MSW 서비스워커가 가로채 Playwright에서 읽히지 않으므로,
    // 성공 응답과 완료 시트 노출(실패 시 확인 시트가 그대로 남는다)로 판단한다
    const request = await createRequest;
    expect((await request.response())?.ok()).toBe(true);
    await expect(page.getByText("펀딩이 시작됐어요!")).toBeVisible();
    await expectNoA11yViolations(page, "펀딩 열기 완료");
  });

  test("펀딩 없는 홈의 추천 위시로 열면 위시 선택을 건너뛰고 금액 입력부터 시작한다", async ({
    page,
  }) => {
    await loginToHome(page, "WISH_ONLY");

    await page.getByRole("button", { name: "펀딩 열기" }).first().click();

    const amountStep = page.getByRole("dialog", { name: "금액 정보" });
    await expect(amountStep.getByText("목표 금액은 얼마인가요?")).toBeVisible();
    await expect(page.getByText("어떤 선물을 받고 싶나요?")).toHaveCount(0);
  });

  test("진행 중인 펀딩이 한도에 차면 펀딩 추가 시 시트 대신 한도 안내를 띄운다", async ({
    page,
  }) => {
    await loginToHome(page, "IN_PROGRESS");
    await openFloatingMenuItem(page, "펀딩 추가");

    await expect(page.getByText(ERROR_MESSAGES.FUNDING_019.message)).toBeVisible();
    await expect(page.getByRole("dialog", { name: "펀딩 열기" })).toHaveCount(0);
    await expectNoA11yViolations(page, "펀딩 개설 한도 안내");
  });
});
