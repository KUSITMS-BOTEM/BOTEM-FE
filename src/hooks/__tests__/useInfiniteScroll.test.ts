import { renderHook } from "@testing-library/react";

import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";

let notify: (isIntersecting: boolean) => void;
const observe = vi.fn();
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    notify = isIntersecting =>
      callback(
        [{ isIntersecting } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
  }
  observe = observe;
  disconnect = disconnect;
}

const targetRef = { current: document.createElement("div") };

describe("useInfiniteScroll", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("감시 요소가 보일 때만 콜백을 호출한다", () => {
    const onReach = vi.fn();
    renderHook(() => useInfiniteScroll(targetRef, onReach, true));
    expect(observe).toHaveBeenCalledWith(targetRef.current);

    notify(false);
    expect(onReach).not.toHaveBeenCalled();

    notify(true);
    expect(onReach).toHaveBeenCalledTimes(1);
  });

  it("비활성이면 관찰하지 않는다", () => {
    renderHook(() => useInfiniteScroll(targetRef, vi.fn(), false));

    expect(observe).not.toHaveBeenCalled();
  });

  it("비활성으로 바뀌면 관찰을 끊고, 다시 활성이 되면 새로 관찰한다", () => {
    const onReach = vi.fn();
    const { rerender } = renderHook(
      ({ enabled }) => useInfiniteScroll(targetRef, onReach, enabled),
      { initialProps: { enabled: true } },
    );

    rerender({ enabled: false });
    expect(disconnect).toHaveBeenCalledTimes(1);

    rerender({ enabled: true });
    expect(observe).toHaveBeenCalledTimes(2);
  });
});
