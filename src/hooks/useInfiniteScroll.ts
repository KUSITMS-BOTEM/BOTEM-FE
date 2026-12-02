import { useEffect, type RefObject } from "react";

// 목록 끝에 닿기 전에 다음 목록을 받기 시작하는 여유 거리
const PREFETCH_MARGIN = "200px";

// enabled가 다시 true가 되면 새로 관찰해, 감시 요소가 계속 보이는 상태면 이어서 호출한다
export function useInfiniteScroll(
  targetRef: RefObject<Element | null>,
  onReach: () => void,
  enabled: boolean,
) {
  useEffect(() => {
    const target = targetRef.current;
    if (!enabled || !target) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) onReach();
      },
      { rootMargin: PREFETCH_MARGIN },
    );
    observer.observe(target);

    return () => observer.disconnect();
  }, [targetRef, onReach, enabled]);
}
