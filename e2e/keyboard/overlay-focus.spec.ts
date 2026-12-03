import { expect, type Locator, type Page, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import {
  clickFundingCard,
  loginToHome,
  openFloatingMenuItem,
  pickFirstAvailableDate,
} from "../home/helpers";

const product1 = MOCK_RECOMMENDED_PRODUCTS[0];
const product4 = MOCK_RECOMMENDED_PRODUCTS[3];

test.use({ contextOptions: { reducedMotion: "reduce" } });

// axe가 보지 못하는 키보드 동선(.claude/rules/accessibility.md 「키보드 내비게이션」).
// modal: 시트·확인 창 — 열면 포커스가 안으로 들어가고 Tab이 안에서만 돈다
// popover: 시트 위에 뜨는 비모달 팝오버 — 열면 포커스가 안으로 들어가고, Escape는 팝오버만 닫는다
// disclosure: 버튼이 펼치는 메뉴 — 포커스는 버튼에 남고 Escape로 접힌다
// 공통: Escape로 닫고, 닫은 뒤 포커스가 연 버튼(returnTo)으로 돌아온다
type OverlayCase = {
  name: string;
  kind: "modal" | "popover" | "disclosure";
  // 연 버튼이 보이는 곳까지 가는 동작
  setup: (page: Page) => Promise<void>;
  trigger: (page: Page) => Locator;
  overlay: (page: Page) => Locator;
  // 닫은 뒤 포커스가 돌아갈 곳(없으면 trigger)
  returnTo?: (page: Page) => Locator;
  // popover가 닫혀도 남아 있어야 하는 바깥 시트
  container?: (page: Page) => Locator;
};

const openFundingDetail = async (page: Page) => {
  await loginToHome(page, "IN_PROGRESS");
  await clickFundingCard(page, product4.name);
  await expect(page).toHaveURL("/funding/16");
};

const fundingInfoStep = (page: Page) => page.getByRole("dialog", { name: "펀딩 정보" });

// 바텀시트 <dialog>는 패널이 fixed라 열려 있어도 자기 크기가 0이어서 Playwright가 hidden으로 본다.
// 열림·닫힘은 안쪽 첫 버튼이 보이는지로 판단한다
const shownPart = (overlay: Locator) => overlay.getByRole("button").first();

const CASES: OverlayCase[] = [
  {
    name: "펀딩 상세 더보기 시트",
    kind: "modal",
    setup: openFundingDetail,
    trigger: page => page.getByRole("button", { name: "더보기" }),
    overlay: page => page.getByRole("dialog", { name: "더보기" }),
  },
  {
    name: "조기 마감 확인 창",
    kind: "modal",
    // 시트도 키보드로 열어, 시트가 닫히고 확인 창이 뜬 뒤 포커스가 돌아갈 곳을 남긴다
    setup: async page => {
      await openFundingDetail(page);
      await page.getByRole("button", { name: "더보기" }).focus();
      await page.keyboard.press("Enter");
    },
    trigger: page =>
      page.getByRole("dialog", { name: "더보기" }).getByRole("button", { name: /조기 마감하기/ }),
    overlay: page => page.getByRole("dialog", { name: "지금 마감할까요?" }),
    // 확인 창을 연 시트는 이미 닫혔으므로 시트를 연 버튼으로 돌아간다
    returnTo: page => page.getByRole("button", { name: "더보기" }),
  },
  {
    name: "펀딩 열기 마감일 선택",
    kind: "popover",
    setup: async page => {
      await loginToHome(page, "SINGLE_FUNDING");
      await openFloatingMenuItem(page, "펀딩 추가");
      await page
        .getByRole("dialog", { name: "펀딩 열기" })
        .getByRole("button", { name: new RegExp(product1.name) })
        .click();
      const amountStep = page.getByRole("dialog", { name: "금액 정보" });
      await amountStep.getByRole("button", { name: "기본 상품 가격" }).click();
      await amountStep.getByRole("button", { name: "다음" }).click();
      await expect(shownPart(fundingInfoStep(page))).toBeVisible();
    },
    trigger: page => fundingInfoStep(page).getByRole("button", { name: /^마감일/ }),
    overlay: page => page.getByRole("dialog", { name: "마감일 선택" }),
    container: fundingInfoStep,
  },
  {
    name: "홈 추가 메뉴",
    kind: "disclosure",
    setup: page => loginToHome(page, "SINGLE_FUNDING"),
    trigger: page => page.getByRole("button", { name: /추가 메뉴/ }),
    overlay: page => page.getByRole("button", { name: "펀딩 추가" }),
  },
];

const containsFocus = (locator: Locator) =>
  locator.evaluate(element => element.contains(document.activeElement));

// 실패했을 때 포커스가 어디로 새었는지 보여 준다
const describeFocus = (page: Page) =>
  page.evaluate(() => {
    const element = document.activeElement;
    if (!element || element === document.body) return "body";
    const name = element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 20);
    return `<${element.tagName.toLowerCase()}> ${name ?? ""}`;
  });

const countFocusable = (locator: Locator) =>
  locator.evaluate(
    element =>
      element.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ).length,
  );

for (const item of CASES) {
  test(`${item.name}: 키보드로 열고 Escape로 닫으면 연 버튼으로 포커스가 돌아온다`, async ({
    page,
  }) => {
    await item.setup(page);
    const trigger = item.trigger(page);
    await trigger.focus();
    await page.keyboard.press("Enter");

    const overlay = item.overlay(page);
    const shown = item.kind === "disclosure" ? overlay : shownPart(overlay);
    await expect(shown).toBeVisible();

    if (item.kind === "disclosure") {
      await expect(trigger).toBeFocused();
    } else {
      await expect.poll(() => containsFocus(overlay), "열면 포커스가 안으로 들어간다").toBe(true);
    }

    if (item.kind === "modal") {
      // 모달 <dialog>는 마지막 요소 다음에 포커스를 브라우저 UI(주소창)로 넘긴다. headless에선 body로 보이고,
      // 페이지의 나머지는 inert라 다음 Tab에 다시 안으로 돌아온다. 바깥 페이지 요소로 새는 것만 실패로 본다
      const presses = (await countFocusable(overlay)) + 2;
      for (let index = 0; index < presses; index += 1) {
        await page.keyboard.press("Tab");
        const focus = await describeFocus(page);
        expect(
          focus === "body" || (await containsFocus(overlay)),
          `Tab ${index + 1}번째에 바깥 요소로 새지 않는다 (포커스: ${focus})`,
        ).toBe(true);
      }
      if ((await describeFocus(page)) === "body") await page.keyboard.press("Tab");
      expect(await containsFocus(overlay), "한 바퀴 돈 뒤 다시 안으로 돌아온다").toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(shown).toBeHidden();
    if (item.container) await expect(shownPart(item.container(page))).toBeVisible();
    await expect(
      item.returnTo?.(page) ?? trigger,
      `닫으면 연 버튼으로 돌아온다 (포커스: ${await describeFocus(page)})`,
    ).toBeFocused();
  });
}

// 개설 완료 시트는 닫으면 시트가 사라지는 대신 개설한 펀딩 상세로 이동해서 CASES의 "닫으면 연 버튼으로 복귀"와 맞지 않는다.
// 그래서 열면 포커스가 안으로 들어가고, Escape가 상세로 이동시키는 것만 따로 본다
test("펀딩 개설 완료 시트: 키보드로 개설하면 포커스가 시트 안으로 들어가고 Escape는 펀딩 상세로 이동한다", async ({
  page,
}) => {
  await loginToHome(page, "SINGLE_FUNDING");
  await openFloatingMenuItem(page, "펀딩 추가");
  await page
    .getByRole("dialog", { name: "펀딩 열기" })
    .getByRole("button", { name: new RegExp(product1.name) })
    .click();
  const amountStep = page.getByRole("dialog", { name: "금액 정보" });
  await amountStep.getByRole("button", { name: "기본 상품 가격" }).click();
  await amountStep.getByRole("button", { name: "다음" }).click();
  const infoStep = fundingInfoStep(page);
  await pickFirstAvailableDate(infoStep, "마감일");
  await infoStep.getByLabel("사연").fill("올해 생일 선물로 꼭 받고 싶어요");
  await infoStep.getByLabel("사연").blur();
  await infoStep.getByRole("button", { name: "다음" }).click();
  const accountStep = page.getByRole("dialog", { name: "계좌 정보" });
  await expect(accountStep.getByRole("button", { name: "펀딩 열기" })).toBeEnabled();
  await accountStep.getByRole("button", { name: "펀딩 열기" }).click();

  const confirmButton = page
    .getByRole("dialog", { name: "펀딩 열기 확인" })
    .getByRole("button", { name: "펀딩 열기" });
  await confirmButton.focus();
  await page.keyboard.press("Enter");

  const complete = page.getByRole("dialog", { name: "펀딩이 시작됐어요!" });
  await expect(shownPart(complete)).toBeVisible();
  await expect.poll(() => containsFocus(complete), "열면 포커스가 안으로 들어간다").toBe(true);

  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/funding\/\d+$/);
});
