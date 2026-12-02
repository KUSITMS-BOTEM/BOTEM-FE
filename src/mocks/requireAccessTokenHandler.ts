import { http, HttpResponse } from "msw";

// 운영 백엔드는 Authorization 없는 요청에 401을 준다. 측정 빌드가 새로고침 직후의 401 → 재발급 → 재요청 흐름까지
// 재현하도록 다른 핸들러보다 앞에 둔다. 아무것도 반환하지 않으면 다음 핸들러가 응답한다
export const requireAccessTokenHandler = http.all("*/api/*", ({ request }) => {
  const { pathname } = new URL(request.url);
  if (pathname.startsWith("/api/auth/")) return;
  // 위시 프로필 조회는 비회원에게도 열린 공개 API라 운영에서 401이 나지 않는다
  if (request.method === "GET" && pathname.startsWith("/api/wish-profiles/")) return;
  if (request.headers.has("Authorization")) return;
  return HttpResponse.json(
    { success: false, data: null, error: { code: "UNAUTHORIZED", message: "인증이 필요합니다." } },
    { status: 401 },
  );
});
