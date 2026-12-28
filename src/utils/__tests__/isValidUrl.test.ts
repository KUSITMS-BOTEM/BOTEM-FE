import { isValidUrl, toSafeImageUrl } from "@/utils/isValidUrl";

describe("isValidUrl", () => {
  it("https://로 시작하는 URL이면 true를 반환한다", () => {
    expect(isValidUrl("https://www.coupang.com")).toBe(true);
  });

  it("http://로 시작하는 URL이면 true를 반환한다", () => {
    expect(isValidUrl("http://www.coupang.com")).toBe(true);
  });

  it("프로토콜이 없는 문자열이면 false를 반환한다", () => {
    expect(isValidUrl("www.coupang.com")).toBe(false);
  });

  it("빈 문자열이면 false를 반환한다", () => {
    expect(isValidUrl("")).toBe(false);
  });

  it("http/https가 아닌 프로토콜이면 false를 반환한다", () => {
    expect(isValidUrl("ftp://example.com")).toBe(false);
  });

  it("javascript:·data: 스킴이면 false를 반환한다", () => {
    expect(isValidUrl("javascript:alert(1)")).toBe(false);
    expect(isValidUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });

  it("URL 형식이 아닌 임의 문자열이면 false를 반환한다", () => {
    expect(isValidUrl("not a url")).toBe(false);
  });
});

describe("toSafeImageUrl", () => {
  it("http(s) 주소는 그대로 돌려준다", () => {
    expect(toSafeImageUrl("https://example.com/a.png")).toBe("https://example.com/a.png");
  });

  it.each([null, undefined, "", "/a.png", "javascript:alert(1)"])("%s는 버린다", url => {
    expect(toSafeImageUrl(url)).toBeUndefined();
  });
});
