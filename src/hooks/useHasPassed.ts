import { useSyncExternalStore } from "react";

import {
  getDeadlineRefetchInterval,
  hasPassedDeadline,
} from "@/utils/funding/getDeadlineRefetchInterval";

// 서버 시각(시간대 표기 없는 서울 시각)이 지났는지. 화면을 켜 둔 채 지나도 true로 바뀐다
export function useHasPassed(dateTime: string | null | undefined): boolean {
  const target = dateTime ?? null;

  const subscribe = (onChange: () => void) => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const delay = getDeadlineRefetchInterval([target]);
      if (delay === false) return;
      timer = setTimeout(() => {
        onChange();
        schedule();
      }, delay);
    };
    schedule();
    // 화면이 꺼진 동안에는 타이머가 멈출 수 있어 돌아올 때 다시 판단한다
    document.addEventListener("visibilitychange", onChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onChange);
    };
  };

  return useSyncExternalStore(
    subscribe,
    () => hasPassedDeadline([target]),
    () => false,
  );
}
