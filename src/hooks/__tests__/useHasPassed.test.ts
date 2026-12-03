import { act, renderHook } from "@testing-library/react";

import { useHasPassed } from "@/hooks/useHasPassed";

const REVEAL_AT = "2026-11-25T00:00:00";

describe("useHasPassed", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T23:59:00+09:00"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("서울 시각 기준으로 이미 지난 시각이면 true다", () => {
    vi.setSystemTime(new Date("2026-11-25T00:00:00+09:00"));
    const { result } = renderHook(() => useHasPassed(REVEAL_AT));

    expect(result.current).toBe(true);
  });

  it.each([null, undefined])("시각이 %s이면 false다", dateTime => {
    const { result } = renderHook(() => useHasPassed(dateTime));

    expect(result.current).toBe(false);
  });

  it("시각이 지나는 순간 true로 바뀐다", () => {
    const { result } = renderHook(() => useHasPassed(REVEAL_AT));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(61_000));

    expect(result.current).toBe(true);
  });

  it("타이머 상한(약 24.8일)보다 먼 시각도 지나면 true로 바뀐다", () => {
    const { result } = renderHook(() => useHasPassed("2026-12-25T00:00:00"));

    act(() => vi.advanceTimersByTime(25 * 24 * 60 * 60 * 1000));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(6 * 24 * 60 * 60 * 1000));

    expect(result.current).toBe(true);
  });

  it("화면이 꺼져 타이머가 멈췄어도 돌아오면 다시 판단한다", () => {
    const { result } = renderHook(() => useHasPassed(REVEAL_AT));

    // 타이머는 돌리지 않고 시각만 넘긴다
    vi.setSystemTime(new Date("2026-11-25T00:10:00+09:00"));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });

    expect(result.current).toBe(true);
  });

  it("시각이 바뀌면 이전 타이머를 지우고 새 시각으로 다시 판단한다", () => {
    const { result, rerender } = renderHook(({ dateTime }) => useHasPassed(dateTime), {
      initialProps: { dateTime: "2026-11-25T01:00:00" },
    });

    rerender({ dateTime: REVEAL_AT });
    expect(vi.getTimerCount()).toBe(1);
    act(() => vi.advanceTimersByTime(61_000));

    expect(result.current).toBe(true);
  });

  it("화면을 떠나면 타이머와 화면 복귀 감지를 정리한다", () => {
    const removeListener = vi.spyOn(document, "removeEventListener");
    const { unmount } = renderHook(() => useHasPassed(REVEAL_AT));
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
    expect(removeListener).toHaveBeenCalledWith("visibilitychange", expect.any(Function));
    removeListener.mockRestore();
  });
});
