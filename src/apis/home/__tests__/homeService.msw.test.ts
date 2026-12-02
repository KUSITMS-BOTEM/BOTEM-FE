import { setupServer } from "msw/node";

import { MOCK_FAILURE_COOKIE } from "@/mocks/mockFailure";

import { createHomeHandlers, MOCK_HOME_SCENARIO_COOKIE } from "../homeService.msw";

describe("homeHandlers", () => {
  const server = setupServer(...createHomeHandlers("CLOSED_OPEN"));

  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it("마감 후 확인 대기가 없으면 GET /api/home/fundings는 open 카드를 반환한다", async () => {
    const response = await fetch("http://localhost/api/home/fundings");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.fundingCards).toEqual([
      expect.objectContaining({
        fundingId: 13,
        cardType: "CLOSED_UNOPENED",
        remainingDays: null,
        pendingContributionCount: 0,
      }),
    ]);
    expect(body.data.activeFundingCount).toBe(0);
    expect(body.data.canOpenFunding).toBe(true);
  });

  it("home-fundings 실패 쿠키가 있으면 GET /api/home/fundings는 500으로 응답한다", async () => {
    document.cookie = `${MOCK_FAILURE_COOKIE}=home-fundings; path=/`;

    const response = await fetch("http://localhost/api/home/fundings");
    document.cookie = `${MOCK_FAILURE_COOKIE}=; path=/; max-age=0`;

    expect(response.status).toBe(500);
  });

  it("IN_PROGRESS 시나리오는 진행 중 펀딩 5개로 개설 불가 상태를 반환한다", async () => {
    server.use(...createHomeHandlers("IN_PROGRESS"));

    const response = await fetch("http://localhost/api/home/fundings");
    const body = await response.json();

    expect(body.data.fundingCards).toHaveLength(5);
    expect(body.data.activeFundingCount).toBe(5);
    expect(body.data.canOpenFunding).toBe(false);
  });

  it("FUNDING 시나리오는 할 일 남은 마감 카드 → 기간 만료 → 진행 중(등록순) 순서로 반환한다", async () => {
    server.use(...createHomeHandlers("FUNDING"));

    const response = await fetch("http://localhost/api/home/fundings");
    const body = await response.json();

    expect(body.data.fundingCards.map((card: { fundingId: number }) => card.fundingId)).toEqual([
      12, 13, 20, 21, 14, 15, 16, 17, 18, 19, 22, 23,
    ]);
  });

  it("시나리오 쿠키가 있으면 기본 시나리오 대신 쿠키의 시나리오로 응답한다", async () => {
    document.cookie = `${MOCK_HOME_SCENARIO_COOKIE}=EMPTY; path=/`;

    try {
      const fundings = await (await fetch("http://localhost/api/home/fundings")).json();
      const noFunding = await fetch("http://localhost/api/home/no-funding");

      expect(fundings.data.fundingCards).toEqual([]);
      expect(noFunding.status).toBe(200);
    } finally {
      document.cookie = `${MOCK_HOME_SCENARIO_COOKIE}=; path=/; max-age=0`;
    }
  });

  it("펀딩이 있으면 GET /api/home/no-funding은 200과 state HAS_FUNDING, 빈 위시를 반환한다", async () => {
    const response = await fetch("http://localhost/api/home/no-funding");
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.state).toBe("HAS_FUNDING");
    expect(body.data.birthdayDday).toBeNull();
    expect(body.data.wishes.content).toEqual([]);
  });
});
