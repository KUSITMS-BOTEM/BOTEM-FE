import { HttpResponse } from "msw";

export type MockFailureTarget = "home-fundings" | "funding-management";

// E2E가 조회 실패 화면을 볼 수 있게 이 쿠키에 적힌 요청만 500으로 응답한다 (e2e/home/load-states.spec.ts 등)
export const MOCK_FAILURE_COOKIE = "botem-mock-failure";

// msw/node에는 document가 없어 서버 컴포넌트 요청은 쿠키로 실패시킬 수 없다 (서버는 MOCK_SERVER_ERROR_FUNDING_ID로 만든다)
export const isMockFailure = (target: MockFailureTarget) => {
  if (typeof document === "undefined") return false;
  const match = document.cookie.match(new RegExp(`(?:^|; )${MOCK_FAILURE_COOKIE}=([^;]+)`));
  return match?.[1] === target;
};

export const mockServerErrorResponse = () =>
  HttpResponse.json(
    { success: false, data: null, error: { code: "COMMON_500", message: "서버 오류" } },
    { status: 500 },
  );
