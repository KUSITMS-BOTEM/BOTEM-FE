import { expect, type Locator, test } from "@playwright/test";

import { EXISTING_USER_KAKAO_CODE, NEW_USER_KAKAO_CODE } from "@/apis/auth/authService.msw";
import {
  MOCK_CANCELLED_FUNDING_ID,
  MOCK_SERVER_ERROR_FUNDING_ID,
} from "@/apis/funding/fundingService.msw";
import { toMockShareKey } from "@/mocks/mockShareKey";

import { expectNoA11yViolations } from "../a11y";
import { seedLoginCookies } from "../home/helpers";

const SHARE_KEY = toMockShareKey(12);

// 시트·제목 등장 모션을 건너뛰어 흐름만 검증한다
test.use({ contextOptions: { reducedMotion: "reduce" } });

test.describe("공유 링크 참여", () => {
  test("비로그인은 카카오 로그인 버튼만 본다", async ({ page }) => {
    await page.goto(`/share/${SHARE_KEY}`);

    await expect(page.getByRole("button", { name: "카카오로 3초 만에 보태기" })).toBeVisible();
    await expect(page.getByRole("button", { name: "보태기", exact: true })).toBeHidden();
    await expectNoA11yViolations(page, "비로그인 공유 펀딩 상세");
  });

  test("비로그인은 카카오 로그인을 마치면 같은 공유 페이지로 돌아와 보탤 수 있다", async ({
    page,
  }) => {
    await page.goto(`/share/${SHARE_KEY}`);
    await page.getByRole("button", { name: "카카오로 3초 만에 보태기" }).click();

    // 목 로그인은 카카오를 거치지 않고 기존 회원 코드로 콜백에 바로 돌아온다(src/apis/auth/authService.msw.ts)
    await expect(page.getByRole("button", { name: "보태기", exact: true })).toBeVisible();
    await expect(page).toHaveURL(`/share/${SHARE_KEY}`);
  });

  test("신규 회원은 온보딩까지 마치면 같은 공유 페이지로 돌아와 보탤 수 있다", async ({ page }) => {
    // 목 로그인은 늘 기존 회원 코드로 돌아와, 콜백 화면이 읽기 전에 신규 회원 코드로 바꾼다
    await page.addInitScript(
      ([from, to]) => {
        if (location.pathname !== "/auth/callback") return;
        history.replaceState(history.state, "", location.href.replace(from, to));
      },
      [EXISTING_USER_KAKAO_CODE, NEW_USER_KAKAO_CODE],
    );
    await page.goto(`/share/${SHARE_KEY}`);
    await page.getByRole("button", { name: "카카오로 3초 만에 보태기" }).click();

    await expect(page).toHaveURL("/auth/profile-check");
    await page.getByRole("button", { name: "다음으로" }).click();
    await page.getByLabel("계좌번호").fill("11012345678");
    await page.getByRole("button", { name: /은행/ }).click();
    await page.getByRole("button", { name: "토스뱅크" }).click();
    await page.getByRole("button", { name: "시작하기" }).click();

    await expect(page).toHaveURL(`/share/${SHARE_KEY}`);
    await expect(page.getByRole("button", { name: "보태기", exact: true })).toBeVisible();
  });

  test("회원은 금액·편지를 거쳐 송금을 마치면 완료 화면에서 보낸 이름을 본다", async ({ page }) => {
    await seedLoginCookies(page);
    await page.goto(`/share/${SHARE_KEY}`);
    const joinButton = page.getByRole("button", { name: "보태기", exact: true });
    await expect(joinButton).toBeVisible();
    await expectNoA11yViolations(page, "공유 펀딩 상세");
    await joinButton.click();

    // 금액 → 편지 시트는 앞 시트를 연 채 위에 쌓이고 제목이 같아, 시트마다 고유한 입력칸으로 구분한다
    const sheetWith = (field: Locator) =>
      page.getByRole("dialog", { name: /에게 보태기/ }).filter({ has: field });
    const amountField = page.getByRole("textbox", { name: "보탬 금액" });
    const amountSheet = sheetWith(amountField);
    await amountField.fill("10000");
    await expectNoA11yViolations(page, "보탬 금액");
    await amountSheet.getByRole("button", { name: "다음" }).click();
    await page
      .getByRole("dialog", { name: "이 금액으로 확정할까요?" })
      .getByRole("button", { name: "예" })
      .click();

    const letter = page.getByRole("textbox", { name: "편지 내용" });
    await letter.fill("생일 축하해!");
    await expectNoA11yViolations(page, "편지 쓰기");
    await sheetWith(letter).getByRole("button", { name: "다음" }).click();

    await page.getByText("송금했어요", { exact: true }).click();
    await expectNoA11yViolations(page, "송금 안내");
    await page.getByRole("button", { name: "완료하기" }).click();
    await page
      .getByRole("dialog", { name: "정말 송금하셨나요?" })
      .getByRole("button", { name: "예" })
      .click();

    await expect(page).toHaveURL(`/share/${SHARE_KEY}/complete`);
    await expect(page.getByText(/이정민이 민재에게\s*보탰어요!/)).toBeVisible();
    await expectNoA11yViolations(page, "보태기 완료");
  });

  // 서버 목은 localStorage를 못 읽어 비회원은 서버가 받은 인증 전 값만 본다(docs/decisions/server_component_msw_node.md).
  // 회원은 마운트 때 다시 조회하므로 로그인 상태로 리다이렉트를 확인한다
  test("선물 인증까지 끝난 펀딩은 공유 링크로 들어오면 인증 결과 화면으로 이동한다", async ({
    page,
  }) => {
    await seedLoginCookies(page);
    // 인증 완료 기록의 키·형태는 src/mocks/mockGiftVerifications.ts를 따른다
    await page.addInitScript(() => {
      window.localStorage.setItem(
        "botem-mock-completed-gift-verifications",
        JSON.stringify({
          12: {
            imageUrl: "https://picsum.photos/seed/botem-proof/400/400",
            thankYouMessage: "덕분에 잘 쓸게 고마워!",
            completedAt: "2026-11-30T12:00:00",
          },
        }),
      );
    });

    await page.goto(`/share/${SHARE_KEY}`);

    await expect(page).toHaveURL(`/share/${SHARE_KEY}/gift`);
    await expect(page.getByRole("img", { name: "선물 도착 인증 사진" })).toBeVisible();
    await expect(page.getByText(/친구 4명의 보탬으로/)).toBeVisible();
    await expectNoA11yViolations(page, "선물 인증 결과");
  });

  for (const [label, shareKey] of [
    ["없는 펀딩", "unknown-key"],
    ["취소된 펀딩", toMockShareKey(MOCK_CANCELLED_FUNDING_ID)],
  ]) {
    test(`${label}의 공유 링크는 찾을 수 없는 페이지로 처리돼 랜딩으로 이동한다`, async ({
      page,
    }) => {
      await page.goto(`/share/${shareKey}`);

      // dev 서버는 스트리밍으로 응답해 HTTP 상태가 200이라, not-found.tsx가 랜딩으로 보내는 것으로 확인한다
      await expect(page).toHaveURL("/");
    });
  }

  test("서버 조회가 서버 오류로 실패하면 오류 화면에서 다시 시도하거나 닫을 수 있다", async ({
    page,
  }) => {
    await page.goto(`/share/${toMockShareKey(MOCK_SERVER_ERROR_FUNDING_ID)}`);

    await expect(page.getByRole("heading", { name: "잠시 문제가 생겼어요" })).toBeVisible();
    await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
    await expectNoA11yViolations(page, "공유 펀딩 조회 실패");

    await page.getByRole("button", { name: "닫기" }).click();
    await expect(page).toHaveURL("/");
  });
});
