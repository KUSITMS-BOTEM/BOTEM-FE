import { expect, test } from "@playwright/test";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";

import { expectNoA11yViolations } from "../a11y";
import { clickFundingCard, loginToHome } from "./helpers";

const product1 = MOCK_RECOMMENDED_PRODUCTS[0];

// 1x1 투명 PNG
const PROOF_IMAGE = {
  name: "proof.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
};

test.describe("선물 인증", () => {
  test("공개 후 인증 전 펀딩은 구매를 확인하고 인증 사진을 보내면 공유 시트가 열린다", async ({
    page,
  }) => {
    await loginToHome(page, "VERIFY_PENDING");

    await clickFundingCard(page, product1.name);
    const purchased = page
      .getByRole("dialog", { name: /구매했나요/ })
      .getByRole("button", { name: "예" });
    await expect(purchased).toBeVisible();
    await expectNoA11yViolations(page, "선물 구매 확인");
    await purchased.click();
    await expect(page).toHaveURL("/funding/12/verify");

    const submit = page.getByRole("button", { name: "선물 도착 인증 보내기" });
    await expect(submit).toBeDisabled();
    await expectNoA11yViolations(page, "선물 인증");
    // 인증 사진과 감사 메세지가 모두 있어야 보낼 수 있다
    await page.locator('input[type="file"]').setInputFiles(PROOF_IMAGE);
    // 사진은 디코딩 검증 뒤에 반영되므로, 미리보기가 뜬 다음에야 "사진만으로는 못 보낸다"를 확인할 수 있다
    // (미리보기는 alt=""인 장식 이미지라 role로 잡히지 않는다)
    await expect(
      page.getByRole("button", { name: "인증 사진 선택" }).locator("img"),
    ).toBeAttached();
    await expect(submit).toBeDisabled();
    await page.getByLabel("감사 메세지").fill("덕분에 잘 쓸게 고마워!");
    await submit.click();

    // 시트의 <dialog> 자체는 크기가 0이라 보임 여부는 안쪽 제목으로 판단한다
    await expect(
      page.getByRole("dialog", { name: "공유하기" }).getByText("공유하기", { exact: true }),
    ).toBeVisible();
    await expectNoA11yViolations(page, "선물 인증 공유 시트");
  });
});
