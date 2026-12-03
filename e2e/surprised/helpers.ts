import { expect, type Locator, type Page } from "@playwright/test";

// 구매 버튼은 빈 탭을 먼저 열고 선물 선택 응답이 오면 쿠팡 주소로 보낸다(src/utils/openPendingTab.ts).
// 실제 쿠팡으로 나가지 않게 빈 응답으로 막고, 새 탭이 받은 주소만 확인한다
export const expectPurchaseTab = async (page: Page, button: Locator, url: string) => {
  await page.context().route(/coupang\.com/, route => route.fulfill({ body: "" }));
  const popupPromise = page.waitForEvent("popup");
  await button.click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(url);
  await popup.close();
};
