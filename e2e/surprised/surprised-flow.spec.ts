import { expect, test, type Page } from "@playwright/test";

import { MOCK_SURPRISE_ACHIEVED_ID } from "@/apis/funding/fundingService.msw";

import { expectNoA11yViolations } from "../a11y";
import { loginToHome, seedLoginCookies } from "../home/helpers";
import { expectPurchaseTab } from "./helpers";

// 공개 상세 목(src/apis/funding/fundingService.msw.ts)의 기본 상품. 받는 사람이 바꾸지 않았으면 이 상품으로 산다
const ORIGINAL_PRODUCT_NAME = "에어팟 프로 2";
const ORIGINAL_PRODUCT_URL = "https://www.coupang.com/vp/products/1";

// 팡 연출을 건너뛰어 흐름만 검증한다
test.use({ contextOptions: { reducedMotion: "reduce" } });

const openRollingPaper = async (page: Page) => {
  await page.getByRole("button", { name: "메시지 열어보기" }).click();
  await expect(page.getByText(/개의 메세지가\s*도착했어요!/)).toBeVisible();
};

test.describe("서프라이즈 받는 사람의 공개와 결과", () => {
  test("홈 공개 카드로 서프라이즈를 열고, 목표 미달 결과에서 차액으로 구매한다", async ({
    page,
  }) => {
    await loginToHome(page, "CLOSED_OPEN");
    await page.getByRole("button", { name: "하린외 4명이 준비한 선물" }).click();

    await expect(page).toHaveURL("/surprised/96/reveal");
    await expect(
      page.getByRole("heading", { name: /친구 5명이\s*보탬을 보냈어요!/ }),
    ).toBeVisible();
    await expect(page.getByText(/420,000원이 모였어요/)).toBeVisible();
    await expectNoA11yViolations(page, "서프라이즈 공개");
    await openRollingPaper(page);
    await expectNoA11yViolations(page, "서프라이즈 롤링페이퍼");
    await page.getByRole("button", { name: "선물 받으러 가기" }).click();

    await expect(page).toHaveURL("/surprised/96/result");
    await expect(
      page.getByRole("heading", { name: /420,000원이\s*모였어요\s*어떻게 할까요\?/ }),
    ).toBeVisible();
    await expect(page.getByText(ORIGINAL_PRODUCT_NAME, { exact: true })).toBeVisible();
    const changeGift = page.getByRole("button", { name: "다른 선물 고르기" });
    await expect(changeGift).toBeVisible();
    await expectNoA11yViolations(page, "서프라이즈 결과(목표 미달)");

    await expectPurchaseTab(
      page,
      page.getByRole("button", { name: "차액으로 구매" }),
      ORIGINAL_PRODUCT_URL,
    );
    // 선물을 정한 뒤엔 상품을 바꿀 수 없어 고르기 버튼이 사라진다
    await expect(changeGift).toBeHidden();
  });

  test("목표를 달성한 서프라이즈는 결과에서 쿠팡 구매만 보이고 선물 인증 안내가 없다", async ({
    page,
  }) => {
    await seedLoginCookies(page);
    await page.goto(`/surprised/${MOCK_SURPRISE_ACHIEVED_ID}/reveal`);
    await openRollingPaper(page);
    await page.getByRole("button", { name: "선물 받으러 가기" }).click();

    await expect(page).toHaveURL(`/surprised/${MOCK_SURPRISE_ACHIEVED_ID}/result`);
    await expect(page.getByRole("heading", { name: /459,000원이\s*모두 모였어요/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "다른 선물 고르기" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "차액으로 구매" })).toHaveCount(0);
    // 서프라이즈는 선물 인증을 하지 않는다 (docs/decisions/surprise_gift_flow_without_verification.md)
    await expect(page.getByText("24시간 안에 구매 후 인증해 주세요")).toHaveCount(0);
    await expectNoA11yViolations(page, "서프라이즈 결과(목표 달성)");

    await expectPurchaseTab(
      page,
      page.getByRole("button", { name: "쿠팡에서 선물 사러 가기" }),
      ORIGINAL_PRODUCT_URL,
    );
  });

  test("롤링페이퍼에서 고마운 친구를 골라 감사 카드를 보낸다", async ({ page }) => {
    await seedLoginCookies(page);
    await page.goto("/surprised/22/reveal");
    await openRollingPaper(page);
    await page.getByRole("button", { name: "감사카드 보내기" }).click();

    const friendsSheet = page.getByRole("dialog", { name: "고마운 친구들" });
    await expect(friendsSheet.getByText("함께한 친구 5명")).toBeVisible();
    await expectNoA11yViolations(page, "고마운 친구들 시트");
    await friendsSheet.getByRole("button", { name: "서준에게 감사카드 보내기" }).click();

    const cardSheet = page.getByRole("dialog", { name: "감사 카드" });
    await cardSheet
      .getByRole("textbox", { name: "감사 카드 내용" })
      .fill("함께 준비해줘서 고마워!");
    await expectNoA11yViolations(page, "감사 카드 작성");
    await cardSheet.getByRole("button", { name: "보내기" }).click();

    await expect(page.getByText(/서준에게\s*감사 카드를 보냈어요/)).toBeVisible();
    await expect(page.getByRole("button", { name: "친구에게 공유하기" })).toBeVisible();
    await expectNoA11yViolations(page, "감사 카드 완료");
  });
});

test.describe("서프라이즈 받는 사람의 상세·잠금", () => {
  test("지난 펀딩에서 들어온 받은 서프라이즈 상세는 롤링페이퍼를 다시 볼 수 있다", async ({
    page,
  }) => {
    await seedLoginCookies(page);
    await page.goto("/surprised/22");

    await expect(page.getByRole("heading", { name: /서준의\s*서프라이즈 펀딩/ })).toBeVisible();
    await expect(page.getByText(ORIGINAL_PRODUCT_NAME)).toBeVisible();
    await expectNoA11yViolations(page, "받은 서프라이즈 상세");
    await page.getByRole("button", { name: "롤링페이퍼 보기" }).click();

    await expect(page.getByText(/개의 메세지가\s*도착했어요!/)).toBeVisible();
    await expect(page.getByRole("button", { name: "선물 받으러 가기" })).toHaveCount(0);
  });

  test("공개 전 서프라이즈는 잠금 안내를 보여준다", async ({ page }) => {
    await seedLoginCookies(page);
    await page.goto("/surprised/98");

    await expect(page.getByText("아직 비밀이에요")).toBeVisible();
    await expectNoA11yViolations(page, "서프라이즈 잠금");
  });
});
