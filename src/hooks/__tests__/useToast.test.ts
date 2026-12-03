import { act, renderHook } from "@testing-library/react";

import { useToast } from "@/hooks/useToast";

describe("useToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("띄운 값을 보여주다가 정한 시간이 지나면 비운다", () => {
    const { result } = renderHook(() => useToast<string>(2000));
    expect(result.current.toast).toBeNull();

    act(() => result.current.showToast("복사했어요"));
    expect(result.current.toast).toBe("복사했어요");

    act(() => vi.advanceTimersByTime(1999));
    expect(result.current.toast).toBe("복사했어요");
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.toast).toBeNull();
  });

  it("같은 값을 다시 띄우면 표시 시간을 처음부터 다시 잰다", () => {
    const { result } = renderHook(() => useToast<string>(2000));

    act(() => result.current.showToast("복사했어요"));
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current.showToast("복사했어요"));
    act(() => vi.advanceTimersByTime(1500));
    expect(result.current.toast).toBe("복사했어요");

    act(() => vi.advanceTimersByTime(500));
    expect(result.current.toast).toBeNull();
  });

  it("먼저 닫고 새로 띄운 토스트는 앞 토스트의 타이머에 지워지지 않는다", () => {
    const { result } = renderHook(() => useToast<string>(2000));

    act(() => result.current.showToast("첫 번째"));
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current.hideToast());
    expect(result.current.toast).toBeNull();

    act(() => result.current.showToast("두 번째"));
    act(() => vi.advanceTimersByTime(1500));
    expect(result.current.toast).toBe("두 번째");
  });

  it("언마운트하면 남은 타이머를 정리한다", () => {
    const { result, unmount } = renderHook(() => useToast<string>(2000));
    act(() => result.current.showToast("복사했어요"));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
