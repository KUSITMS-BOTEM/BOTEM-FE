import { expect, test } from "@playwright/test";

import { MOCK_FUNDING_CARDS } from "@/apis/home/homeService.msw";
import { DEFAULT_ERROR_MESSAGE } from "@/constants/errorMessages";
import { MOCK_FAILURE_COOKIE } from "@/mocks/mockFailure";

import { expectNoA11yViolations } from "../a11y";
import { seedLoginCookies } from "../home/helpers";

const FUNDING_ID = 16;
const PRODUCT_NAME = MOCK_FUNDING_CARDS.find(card => card.fundingId === FUNDING_ID)!.productName;

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("펀딩 상세 조회가 실패하면 오류를 알리고, 다시 시도하면 상세를 보여준다", async ({ page }) => {
  await seedLoginCookies(page, { [MOCK_FAILURE_COOKIE]: "funding-management" });
  await page.goto(`/funding/${FUNDING_ID}`);

  // 상세 조회는 화면 전용 예외가 없어 전역 오류 확인 창이 먼저 뜬다
  const errorDialog = page.getByRole("dialog", { name: DEFAULT_ERROR_MESSAGE.message });
  await errorDialog.getByRole("button", { name: "확인" }).click();
  await expect(errorDialog).toBeHidden();

  const errorMessage = page.getByText("펀딩 정보를 불러오지 못했어요");
  await expect(errorMessage).toBeVisible();
  await expectNoA11yViolations(page, "펀딩 상세 불러오기 실패");

  await page.context().clearCookies({ name: MOCK_FAILURE_COOKIE });
  await page.getByRole("button", { name: "다시 시도" }).click();

  await expect(page.getByText(PRODUCT_NAME).first()).toBeVisible();
  await expect(errorMessage).toBeHidden();
});
