import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome, pickFirstAvailableDate } from "../home/helpers";

const product1 = MOCK_RECOMMENDED_PRODUCTS[0];

// 목 친구 id별 분기는 src/apis/friend/friendService.msw.ts의 PROFILE_CASES 참고
const FRIEND_WITH_WISHES_ONLY = 4;
const FRIEND_WITH_ACTIVE_SURPRISE = 6;
// 친구 위시 id는 추천 상품 id에 200을 더한 값이다
const toFriendWishId = (productId: number) => 200 + productId;

test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("친구 프로필", () => {
  test("친구 위시로 서프라이즈 펀딩을 열면 시작 안내 시트가 뜬다", async ({ page }) => {
    // 친구 프로필도 홈 펀딩 조회로 개설 한도를 판단하므로 한도 미만 시나리오로 둔다
    await loginToHome(page, "SINGLE_FUNDING");
    await page.goto(`/friends/${FRIEND_WITH_WISHES_ONLY}`);

    await expect(page.getByRole("button", { name: "서프라이즈 열기" })).toBeEnabled();
    await expectNoA11yViolations(page, "친구 프로필");
    await page.getByRole("button", { name: "서프라이즈 열기" }).click();
    await page
      .getByRole("dialog", { name: "서프라이즈 위시 선택" })
      .getByRole("button", { name: `${product1.name} 선택하기` })
      .click();

    const amountStep = page.getByRole("dialog", { name: "금액 정보" });
    await amountStep.getByRole("button", { name: "기본 상품 가격" }).click();
    await amountStep.getByRole("button", { name: "다음" }).click();

    const infoStep = page.getByRole("dialog", { name: "서프라이즈 정보" });
    await pickFirstAvailableDate(infoStep, "마감일");
    await pickFirstAvailableDate(infoStep, "펀딩 공개일");
    await expectNoA11yViolations(page, "서프라이즈 정보");
    await infoStep.getByRole("button", { name: "다음" }).click();
    await page
      .getByRole("dialog", { name: "프로필 펀딩 노출" })
      .getByRole("button", { name: "예" })
      .click();

    const accountStep = page.getByRole("dialog", { name: "펀딩 계좌" });
    await expect(accountStep.getByRole("button", { name: "펀딩 열기" })).toBeEnabled();
    await accountStep.getByRole("button", { name: "펀딩 열기" }).click();

    await page
      .getByRole("dialog", { name: "서프라이즈 펀딩 열기 확인" })
      .getByRole("button", { name: "펀딩 열기" })
      .click();

    // 시트의 <dialog> 자체는 크기가 0이라 보임 여부는 안쪽 제목으로 판단한다
    await expect(
      page.getByRole("dialog", { name: "서프라이즈 시작" }).getByText("서프라이즈가 시작됐어요!"),
    ).toBeVisible();
    await expectNoA11yViolations(page, "서프라이즈 시작 시트");
  });

  test("진행 중인 서프라이즈가 있는 위시도 이 상품으로 펀딩 열기로 개설 시트를 연다", async ({
    page,
  }) => {
    await loginToHome(page, "SINGLE_FUNDING");
    await page.goto(`/friends/${FRIEND_WITH_ACTIVE_SURPRISE}/wish/${toFriendWishId(product1.id)}`);

    await expect(page.getByRole("button", { name: "이 상품으로 펀딩 열기" })).toBeEnabled();
    await expectNoA11yViolations(page, "친구 위시 상세");
    await page.getByRole("button", { name: "이 상품으로 펀딩 열기" }).click();

    await expect(
      page.getByRole("dialog", { name: "금액 정보" }).getByText("목표 금액은 얼마인가요?"),
    ).toBeVisible();
  });
});
