import { expect, type Locator, type Page } from "@playwright/test";

import { MOCK_HOME_SCENARIO_COOKIE, type MockHomeScenario } from "@/apis/home/homeService.msw";

// 로그인 흐름은 e2e/auth/onboarding.spec.ts가 검증한다. 여러 워커가 콜드 dev 서버로 동시에 콜백을 거치면
// 간헐적으로 랜딩으로 튕겨서, 로그인 목이 심는 쿠키(src/mocks/mockAuthCookies.ts)를 직접 심고
// accessToken은 앱이 reissue 목으로 받게 한다.
// 홈을 거치지 않는 스펙(라우트 가드·공유 링크 등)은 이 쿠키만 심고 원하는 경로로 바로 간다
export const seedLoginCookies = async (page: Page, extra: Record<string, string> = {}) => {
  const cookies = { isLoggedIn: "true", refreshToken: "mock-refresh-token", ...extra };
  await page.context().addCookies(
    Object.entries(cookies).map(([name, value]) => ({
      name,
      value,
      domain: "localhost",
      path: "/",
    })),
  );
};

// 홈 목 핸들러는 요청마다 시나리오 쿠키를 읽으므로 첫 이동 전에 함께 심는다
export const loginToHome = async (page: Page, scenario: MockHomeScenario) => {
  await seedLoginCookies(page, { [MOCK_HOME_SCENARIO_COOKIE]: scenario });
  await page.goto("/home");
};

// 캐러셀은 현재 카드만 누를 수 있어, 상품명이 맞는 카드가 나올 때까지 키보드로 넘긴 뒤 누른다
// (카드 제목은 "{닉네임}님의 펀딩" 또는 "{받는 사람}의 서프라이즈 펀딩"으로 겹치므로 상품명으로 구분한다)
export const clickFundingCard = async (page: Page, productName: string) => {
  const carousel = page.getByRole("region", { name: "펀딩 카드" });
  const firstSlide = carousel.getByRole("group").first();
  await expect(firstSlide).toBeVisible();
  const total = Number((await firstSlide.getAttribute("aria-label"))?.split("개")[0]);

  for (let index = 1; index <= total; index += 1) {
    const slide = carousel.getByRole("group", { name: `${total}개 중 ${index}번째` });
    // 맨 앞엔 서프라이즈 공개 카드("{개설자}외 N명이 준비한 선물")가 올 수 있고 상품명도 펀딩 카드와 겹칠 수 있어,
    // 이름이 "펀딩"으로 끝나는 펀딩 카드만 고른다
    const cardButton = slide.getByRole("button");
    const fundingCardButton = slide.getByRole("button", { name: /펀딩$/ });
    // 상품명은 카드 버튼과 같은 카드 안에 그려지므로, 버튼이 보인 뒤에 확인해야 덜 그려진 카드를 건너뛰지 않는다
    await expect(cardButton).toBeVisible();
    const isFundingCard = (await fundingCardButton.count()) > 0;
    if (isFundingCard && (await slide.filter({ hasText: productName }).count()) > 0) {
      await fundingCardButton.click();
      return;
    }
    await cardButton.press("ArrowRight");
  }
  throw new Error(`${productName} 펀딩 카드를 찾지 못했다`);
};

export const openFloatingMenuItem = async (page: Page, label: "위시 추가" | "펀딩 추가") => {
  await page.getByRole("button", { name: "추가 메뉴 열기" }).click();
  await page.getByRole("button", { name: label }).click();
};

// 선택 가능한 날짜는 실행 날짜·최소/최대 날짜에 따라 달라서, 열린 달에서 고를 수 있는 첫 날짜를 고르고 없으면 다음 달로 넘긴다
// 이미 선택된 날짜를 누르면 선택이 풀려 달력이 닫히지 않으므로 제외한다
export const pickFirstAvailableDate = async (scope: Locator, fieldLabel: string) => {
  await scope.getByRole("button", { name: new RegExp(`^${fieldLabel}`) }).click();
  const picker = scope.page().getByRole("dialog", { name: `${fieldLabel} 선택` });
  const grid = picker.getByRole("grid");
  const enabledDays = grid.getByRole("button", { name: /^(?!.*선택됨)/, disabled: false });

  for (let month = 0; month < 12; month += 1) {
    // 팝오버는 위치를 계산한 뒤에 그려지므로, 그리기 전에 세면 0개로 보고 다음 달로 넘어간다
    await expect(grid).toBeVisible();
    if ((await enabledDays.count()) > 0) {
      await enabledDays.first().click();
      await expect(picker).toBeHidden();
      return;
    }
    await picker.getByRole("button", { name: "다음 달로 이동" }).click();
  }
  throw new Error(`${fieldLabel}: 12개월 안에 고를 수 있는 날짜가 없다`);
};
