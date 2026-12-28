import { useCallback, useSyncExternalStore } from "react";

import { matchesMedia } from "@/utils/matchesMedia";

// serverValue: 서버에서는 알 수 없어 화면마다 안전한 쪽을 정한다
export function useMediaQuery(query: string, serverValue: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchesMedia(query),
    () => serverValue,
  );
}
