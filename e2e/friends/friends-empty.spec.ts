import { expect, test } from "@playwright/test";

import { MOCK_HOME_SCENARIO_COOKIE } from "@/apis/home/homeService.msw";

import { expectNoA11yViolations } from "../a11y";
import { seedLoginCookies } from "../home/helpers";

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("친구가 없으면 전체 0명과 초대를 권하는 빈 상태를 보여준다", async ({ page }) => {
  await seedLoginCookies(page, { [MOCK_HOME_SCENARIO_COOKIE]: "EMPTY" });
  await page.goto("/friends");

  await expect(page.getByRole("heading", { name: "아직 친구가 없어요" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "전체 0명" })).toBeVisible();
  await expect(page.getByRole("button", { name: "초대링크 전송" })).toBeEnabled();
  await expectNoA11yViolations(page, "친구 없음");
});
