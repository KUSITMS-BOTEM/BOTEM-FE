import { expect, test } from "@playwright/test";

import { MOCK_HOME_SCENARIO_COOKIE } from "@/apis/home/homeService.msw";
import { MOCK_FAILURE_COOKIE } from "@/mocks/mockFailure";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome, seedLoginCookies } from "./helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("홈 불러오기 상태", () => {
  test("펀딩 목록 조회가 실패하면 재시도 안내를 보이고, 다시 시도하면 펀딩 카드를 보여준다", async ({
    page,
  }) => {
    await seedLoginCookies(page, {
      [MOCK_HOME_SCENARIO_COOKIE]: "SINGLE_FUNDING",
      [MOCK_FAILURE_COOKIE]: "home-fundings",
    });
    await page.goto("/home");

    // 쿼리 기본 재시도(3회, 약 7초)를 마친 뒤에 실패 화면이 보인다
    const errorMessage = page.getByText("홈 정보를 불러오지 못했어요");
    await expect(errorMessage).toBeVisible();
    await expectNoA11yViolations(page, "홈 불러오기 실패");

    await page.context().clearCookies({ name: MOCK_FAILURE_COOKIE });
    await page.getByRole("button", { name: "다시 시도" }).click();

    await expect(page.getByRole("region", { name: "펀딩 카드" })).toBeVisible();
    await expect(errorMessage).toBeHidden();
  });

  test("펀딩도 위시도 없으면 위시를 먼저 담도록 안내한다", async ({ page }) => {
    await loginToHome(page, "EMPTY");

    await expect(page.getByRole("button", { name: "위시 추가하기" })).toBeVisible();
    await expect(page.getByText(/먼저 담아볼까요/)).toBeVisible();
    await expectNoA11yViolations(page, "빈 홈");
  });
});
