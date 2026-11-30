import { renderHook } from "@testing-library/react";

import { mockReducedMotion } from "@/__tests__/mockReducedMotion";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";

afterEach(() => vi.unstubAllGlobals());

describe("usePrefersReducedMotion", () => {
  it("matchMedia가 없는 환경은 모션을 줄이지 않는다", () => {
    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(false);
  });

  it.each([true, false])("모션 감소 설정이 %s면 같은 값을 돌려준다", reduce => {
    mockReducedMotion(reduce);
    const { result } = renderHook(() => usePrefersReducedMotion());

    expect(result.current).toBe(reduce);
  });
});
