import { expect, test } from "@playwright/test";

import { toMockShareKey } from "@/mocks/mockShareKey";

import { seedLoginCookies } from "../home/helpers";

test.describe("라우트 가드", () => {
  for (const path of ["/home", "/funding/13", "/my"]) {
    test(`비로그인으로 ${path}에 들어가면 랜딩으로 이동한다`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL("/");
    });
  }

  test("로그인 상태로 랜딩에 들어가면 홈으로 이동한다", async ({ page }) => {
    // 홈은 refreshToken으로 accessToken을 재발급받아야 그려지므로 isLoggedIn만이 아니라 로그인 목 쿠키를 모두 심는다
    await seedLoginCookies(page);

    await page.goto("/");

    await expect(page).toHaveURL("/home");
  });

  test("비로그인이어도 공유 링크는 가드 없이 공유 화면을 보여준다", async ({ page }) => {
    const sharePath = `/share/${toMockShareKey(12)}`;

    await page.goto(sharePath);

    await expect(page).toHaveURL(sharePath);
    await expect(page.getByRole("button", { name: "카카오로 3초 만에 보태기" })).toBeVisible();
  });
});
