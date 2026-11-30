import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const hasMatchMedia = () => typeof window.matchMedia === "function";

function subscribe(onChange: () => void) {
  if (!hasMatchMedia()) return () => {};
  const mql = window.matchMedia(QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

// 서버에서는 설정을 알 수 없어 줄이는 쪽으로 본다. 모션 감소 사용자에게 애니메이션이 먼저 재생되지 않게 한다
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => hasMatchMedia() && window.matchMedia(QUERY).matches,
    () => true,
  );
}
