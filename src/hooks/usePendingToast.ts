import { useEffect, useState } from "react";

const PENDING_TOAST_DURATION_MS = 1000;

type PendingToastStore<T> = {
  getState: () => { pending: unknown; consume: (kind: T) => unknown };
};

// 이동해 온 직후에만 true. 초기값으로 읽고 새로고침·재방문엔 안 뜨도록 곧바로 비운다
// kind: 한 store가 여러 토스트를 예약하면 이 화면이 띄울 종류
export function usePendingToast<T = true>(store: PendingToastStore<T>, kind: T = true as T) {
  const [show, setShow] = useState(() => store.getState().pending === kind);

  useEffect(() => {
    store.getState().consume(kind);
  }, [store, kind]);

  // 소비 effect와 분리: StrictMode가 effect를 두 번 돌려도 타이머가 지워지지 않게 한다
  useEffect(() => {
    if (!show) return;
    const timer = setTimeout(() => setShow(false), PENDING_TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [show]);

  return show;
}
