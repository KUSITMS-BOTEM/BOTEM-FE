import { isMockFailure, MOCK_FAILURE_COOKIE, mockServerErrorResponse } from "../mockFailure";

const setFailureCookie = (value: string) => {
  document.cookie = `${MOCK_FAILURE_COOKIE}=${value}; path=/`;
};

describe("mockFailure", () => {
  afterEach(() => {
    document.cookie = `${MOCK_FAILURE_COOKIE}=; path=/; max-age=0`;
  });

  it("쿠키가 없으면 어떤 요청도 실패시키지 않는다", () => {
    expect(isMockFailure("home-fundings")).toBe(false);
  });

  it("쿠키에 적힌 대상만 실패시킨다", () => {
    setFailureCookie("home-fundings");

    expect(isMockFailure("home-fundings")).toBe(true);
    expect(isMockFailure("funding-management")).toBe(false);
  });

  it("실패 응답은 500과 success false 본문이다", async () => {
    const response = mockServerErrorResponse();

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ success: false, error: { code: "COMMON_500" } });
  });
});
