import {
  addDays,
  clampDate,
  formatMonthDay,
  toBirthdayValue,
  getDaysInMonth,
  getInitialDate,
  parseDateString,
  toDateString,
} from "@/utils/date/dateString";

describe("toDateString", () => {
  it("로컬 날짜를 YYYY-MM-DD로 만들고 한 자리 월·일은 0으로 채운다", () => {
    expect(toDateString(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("로컬 자정 기준이라 시간대와 상관없이 같은 날짜가 나온다", () => {
    expect(toDateString(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });
});

describe("parseDateString", () => {
  it("YYYY-MM-DD를 로컬 날짜로 파싱한다", () => {
    const date = parseDateString("2026-11-20");

    expect([date?.getFullYear(), date?.getMonth(), date?.getDate()]).toEqual([2026, 10, 20]);
  });

  it("toDateString과 서로 되돌릴 수 있다", () => {
    expect(toDateString(parseDateString("2000-02-29")!)).toBe("2000-02-29");
  });

  it("빈 문자열이나 형식이 틀린 값은 undefined를 돌려준다", () => {
    expect(parseDateString("")).toBeUndefined();
    expect(parseDateString("abc")).toBeUndefined();
  });

  it("없는 날짜(월·일 범위 초과)는 다음 달로 넘기지 않고 undefined를 돌려준다", () => {
    expect(parseDateString("2026-02-31")).toBeUndefined();
    expect(parseDateString("2026-13-01")).toBeUndefined();
  });
});

describe("getInitialDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 13, 15, 30));
  });
  afterEach(() => vi.useRealTimers());

  it("value가 있으면 그 날짜를 쓴다", () => {
    expect(toDateString(getInitialDate("2026-11-20"))).toBe("2026-11-20");
  });

  it("value가 없으면 오늘을 쓴다", () => {
    expect(toDateString(getInitialDate(""))).toBe("2026-11-13");
    expect(toDateString(getInitialDate("", new Date(2026, 10, 1)))).toBe("2026-11-13");
  });

  it("value가 없고 min이 오늘보다 늦으면 min을 쓴다", () => {
    expect(toDateString(getInitialDate("", new Date(2026, 11, 5)))).toBe("2026-12-05");
  });

  it("value가 없고 max가 오늘보다 이르면 max를 쓴다", () => {
    expect(toDateString(getInitialDate("", undefined, new Date(2026, 10, 1)))).toBe("2026-11-01");
  });
});

describe("getDaysInMonth", () => {
  it("윤년 여부에 따라 2월 일수가 달라진다", () => {
    expect(getDaysInMonth(2000, 2)).toBe(29);
    expect(getDaysInMonth(2027, 2)).toBe(28);
  });

  it("31일·30일인 달을 구분한다", () => {
    expect(getDaysInMonth(2026, 12)).toBe(31);
    expect(getDaysInMonth(2026, 11)).toBe(30);
  });
});

describe("clampDate", () => {
  it("없는 날은 그 달 말일로 맞춘다", () => {
    expect(toDateString(clampDate(2027, 2, 31))).toBe("2027-02-28");
  });

  it("min보다 이르면 min으로 올리고, 같거나 늦으면 그대로 둔다", () => {
    const min = new Date(2026, 10, 13);

    expect(toDateString(clampDate(2026, 11, 5, min))).toBe("2026-11-13");
    expect(toDateString(clampDate(2026, 11, 13, min))).toBe("2026-11-13");
    expect(toDateString(clampDate(2027, 1, 1, min))).toBe("2027-01-01");
  });

  it("max보다 늦으면 max로 내리고, 같거나 이르면 그대로 둔다", () => {
    const max = new Date(2026, 11, 13);

    expect(toDateString(clampDate(2026, 12, 20, undefined, max))).toBe("2026-12-13");
    expect(toDateString(clampDate(2026, 12, 13, undefined, max))).toBe("2026-12-13");
    expect(toDateString(clampDate(2026, 11, 1, undefined, max))).toBe("2026-11-01");
  });
});

describe("addDays", () => {
  it.each([
    ["2026-10-13", 7, "2026-10-20"],
    ["2026-10-25", 14, "2026-11-08"],
    ["2026-12-25", 14, "2027-01-08"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-10-13", 0, "2026-10-13"],
  ])("%s에 %i일을 더하면 %s", (date, days, expected) => {
    expect(addDays(date, days)).toBe(expected);
  });
});

describe("formatMonthDay", () => {
  it("월·일을 0 없이 붙인다", () => {
    expect(formatMonthDay(1, 5)).toBe("1월 5일");
  });
});

describe("toBirthdayValue", () => {
  it("한 자리 월·일은 0으로 채운 MM-DD다", () => {
    expect(toBirthdayValue(1, 5)).toBe("01-05");
  });
});
