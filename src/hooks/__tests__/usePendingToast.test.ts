import { act, renderHook } from "@testing-library/react";

import { usePendingToast } from "@/hooks/usePendingToast";
import { useFundingExtendToastStore } from "@/store/fundingExtendToastStore";
import { useWishToastStore } from "@/store/wishToastStore";

describe("usePendingToast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useFundingExtendToastStore.setState({ pending: false });
    useWishToastStore.setState({ pending: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("예약이 없으면 false다", () => {
    const { result } = renderHook(() => usePendingToast(useFundingExtendToastStore));

    expect(result.current).toBe(false);
  });

  it("예약돼 있으면 true로 시작해 1초 뒤 사라지고 예약을 비운다", () => {
    useFundingExtendToastStore.getState().mark();

    const { result } = renderHook(() => usePendingToast(useFundingExtendToastStore));

    expect(result.current).toBe(true);
    expect(useFundingExtendToastStore.getState().pending).toBe(false);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(false);
  });

  it("종류를 넘기면 같은 종류의 예약만 띄우고 비운다", () => {
    useWishToastStore.getState().mark("added");

    const { result } = renderHook(() => usePendingToast(useWishToastStore, "added"));

    expect(result.current).toBe(true);
    expect(useWishToastStore.getState().pending).toBeNull();
  });

  it("다른 종류가 예약돼 있으면 false이고 예약은 건드리지 않는다", () => {
    useWishToastStore.getState().mark("deleted");

    const { result } = renderHook(() => usePendingToast(useWishToastStore, "added"));

    expect(result.current).toBe(false);
    expect(useWishToastStore.getState().pending).toBe("deleted");
  });
});
