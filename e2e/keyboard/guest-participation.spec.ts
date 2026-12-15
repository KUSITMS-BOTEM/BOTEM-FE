import { expect, type Locator, type Page, test } from "@playwright/test";

import { toMockShareKey } from "@/mocks/mockShareKey";

const SHARE_KEY = toMockShareKey(12);

test.use({ contextOptions: { reducedMotion: "reduce" } });

// 마우스 없이 Tab·Enter·Space·글자 입력만으로 비회원 공유 링크 참여를 끝까지 마칠 수 있는지 본다.
// 마우스 경로는 e2e/share/participation.spec.ts가 검증한다.
// focus()를 코드로 부르지 않고 Tab을 눌러 대상에 닿는지까지 확인해, 포커스 순서에서 빠진 컨트롤을 잡는다
const MAX_TABS = 40;

const isFocused = (target: Locator) =>
  target.evaluate(element => element === document.activeElement);

const tabTo = async (page: Page, target: Locator) => {
  await expect(target).toBeVisible();
  for (let presses = 0; presses < MAX_TABS && !(await isFocused(target)); presses += 1) {
    await page.keyboard.press("Tab");
  }
  await expect(target, `Tab만으로 도달한다 (Tab ${MAX_TABS}번 안에)`).toBeFocused();
};

const activate = async (page: Page, target: Locator) => {
  await tabTo(page, target);
  await page.keyboard.press("Enter");
};

const typeInto = async (page: Page, field: Locator, text: string) => {
  await tabTo(page, field);
  await page.keyboard.type(text);
};

const containsFocus = (overlay: Locator) =>
  overlay.evaluate(element => element.contains(document.activeElement));

test("비회원은 키보드만으로 공유 링크에서 금액·편지·비밀번호·송금 확인까지 마친다", async ({
  page,
}) => {
  await page.goto(`/share/${SHARE_KEY}`);
  await activate(page, page.getByRole("button", { name: "보태러 가기" }));

  const memberCheck = page.getByRole("dialog", { name: "이미 보탬 회원이신가요?" });
  await expect
    .poll(() => containsFocus(memberCheck), "회원 확인 창으로 포커스가 들어간다")
    .toBe(true);
  await activate(page, memberCheck.getByRole("button", { name: "아니오" }));
  await activate(page, page.getByRole("button", { name: "보태기", exact: true }));

  // 앞 시트를 연 채 위에 쌓이고 제목이 같아, 시트마다 고유한 입력칸으로 구분한다
  const sheetWith = (field: Locator) =>
    page.getByRole("dialog", { name: /에게 보태기/ }).filter({ has: field });
  const amountField = page.getByRole("textbox", { name: "보탬 금액" });
  await typeInto(page, amountField, "10000");
  await activate(page, sheetWith(amountField).getByRole("button", { name: "다음" }));

  const confirm = page.getByRole("dialog", { name: "이 금액으로 확정할까요?" });
  await expect.poll(() => containsFocus(confirm), "확정 창으로 포커스가 들어간다").toBe(true);
  await activate(page, confirm.getByRole("button", { name: "예" }));

  const letter = page.getByRole("textbox", { name: "편지 내용" });
  await typeInto(page, letter, "생일 축하해!");
  await typeInto(page, page.getByRole("textbox", { name: "친구에게 보여질 이름" }), "민수");
  await activate(page, sheetWith(letter).getByRole("button", { name: "다음" }));

  const passwordField = page.getByLabel("비밀번호 4자리");
  await typeInto(page, passwordField, "1234");
  await activate(page, sheetWith(passwordField).getByRole("button", { name: "보태러 가기" }));

  // 체크박스는 Enter가 아니라 Space로 토글한다
  const sentCheckbox = page.getByRole("checkbox", { name: "송금했어요" });
  await tabTo(page, sentCheckbox);
  await page.keyboard.press("Space");
  await expect(sentCheckbox).toBeChecked();
  await activate(page, page.getByRole("button", { name: "완료하기" }));
  const sentCheck = page.getByRole("dialog", { name: "정말 송금하셨나요?" });
  await expect
    .poll(() => containsFocus(sentCheck), "송금 확인 창으로 포커스가 들어간다")
    .toBe(true);
  await activate(page, sentCheck.getByRole("button", { name: "예" }));

  await expect(page).toHaveURL(`/share/${SHARE_KEY}/complete`);
  await expect(page.getByText(/민수가 민재에게\s*보탰어요!/)).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }), "완료 화면에 h1이 있다").toHaveCount(1);
});
