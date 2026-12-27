import { renderHook } from "@testing-library/react";

import { mockPointer } from "@/__tests__/mockPointer";
import { useMediaQuery } from "@/hooks/useMediaQuery";

const QUERY = "(pointer: coarse)";

afterEach(() => vi.unstubAllGlobals());

describe("useMediaQuery", () => {
  it.each([true, false])("matchMedia가 없는 환경은 서버 기본값이 %s여도 false다", serverValue => {
    const { result } = renderHook(() => useMediaQuery(QUERY, serverValue));

    expect(result.current).toBe(false);
  });

  it("쿼리가 일치하면 true다", () => {
    mockPointer("coarse");
    const { result } = renderHook(() => useMediaQuery(QUERY, false));

    expect(result.current).toBe(true);
  });

  it("쿼리가 일치하지 않으면 false다", () => {
    mockPointer("fine");
    const { result } = renderHook(() => useMediaQuery(QUERY, true));

    expect(result.current).toBe(false);
  });
});
