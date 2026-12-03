import {
  getDeadlineRefetchInterval,
  hasPassedDeadline,
  shorterRefetchInterval,
} from "@/utils/funding/getDeadlineRefetchInterval";

// 2026-12-10T12:00:00 서울 시각
const NOW = Date.parse("2026-12-10T12:00:00+09:00");

describe("getDeadlineRefetchInterval", () => {
  it("남은 마감 시각까지의 시간에 1초를 더해 돌려준다", () => {
    expect(getDeadlineRefetchInterval(["2026-12-10T12:00:10"], NOW)).toBe(11_000);
  });

  it("마감 시각을 브라우저 시간대와 무관하게 서울 시각으로 해석한다", () => {
    expect(getDeadlineRefetchInterval(["2026-12-10T13:00:00"], NOW)).toBe(60 * 60 * 1000 + 1_000);
  });

  it("여러 개면 가장 빠른 마감 시각을 기준으로 한다", () => {
    expect(getDeadlineRefetchInterval(["2026-12-10T12:01:00", "2026-12-10T12:00:30"], NOW)).toBe(
      31_000,
    );
  });

  it("마이크로초가 붙은 값도 밀리초까지 해석한다", () => {
    expect(getDeadlineRefetchInterval(["2026-12-10T12:00:10.500999"], NOW)).toBe(11_500);
  });

  it("지난 마감 시각과 null은 건너뛴다", () => {
    expect(
      getDeadlineRefetchInterval(["2026-12-10T11:00:00", null, "2026-12-10T12:00:05"], NOW),
    ).toBe(6_000);
  });

  it("남은 마감 시각이 없으면 false를 돌려준다", () => {
    expect(getDeadlineRefetchInterval(["2026-12-09T23:59:59", null], NOW)).toBe(false);
    expect(getDeadlineRefetchInterval([], NOW)).toBe(false);
  });

  it("형식이 틀린 값은 건너뛴다", () => {
    expect(getDeadlineRefetchInterval(["invalid"], NOW)).toBe(false);
  });

  it("타이머 상한(약 24.8일)을 넘지 않는다", () => {
    expect(getDeadlineRefetchInterval(["2027-03-01T00:00:00"], NOW)).toBe(2_147_483_647);
  });
});

describe("hasPassedDeadline", () => {
  it("지났거나 지금인 마감이 하나라도 있으면 true를 돌려준다", () => {
    expect(hasPassedDeadline(["2026-12-10T13:00:00", "2026-12-10T12:00:00"], NOW)).toBe(true);
  });

  it("남은 마감·null·형식이 틀린 값뿐이면 false를 돌려준다", () => {
    expect(hasPassedDeadline(["2026-12-10T12:00:01", null, "invalid"], NOW)).toBe(false);
  });
});

describe("shorterRefetchInterval", () => {
  it("둘 다 있으면 짧은 쪽을 돌려준다", () => {
    expect(shorterRefetchInterval(20_000, 6_000)).toBe(6_000);
    expect(shorterRefetchInterval(20_000, 60_000)).toBe(20_000);
  });

  it("한쪽이 false면 다른 쪽을, 둘 다 false면 false를 돌려준다", () => {
    expect(shorterRefetchInterval(false, 6_000)).toBe(6_000);
    expect(shorterRefetchInterval(20_000, false)).toBe(20_000);
    expect(shorterRefetchInterval(false, false)).toBe(false);
  });
});
