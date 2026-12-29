import { mockPointer } from "@/__tests__/mockPointer";
import { matchesMedia } from "@/utils/matchesMedia";

afterEach(() => vi.unstubAllGlobals());

describe("matchesMedia", () => {
  it("matchMedia가 없으면 false를 반환한다", () => {
    expect(matchesMedia("(pointer: coarse)")).toBe(false);
  });

  it("쿼리가 일치하면 true를 반환한다", () => {
    mockPointer("coarse");

    expect(matchesMedia("(pointer: coarse)")).toBe(true);
  });

  it("쿼리가 일치하지 않으면 false를 반환한다", () => {
    mockPointer("fine");

    expect(matchesMedia("(pointer: coarse)")).toBe(false);
  });
});
