import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// 밀어서 닫은 토스트를 같은 문구로 다시 띄운 것을 ToastMessage가 알 수 있게 띄운 횟수를 센다
let showCount = 0;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getShowCount = () => showCount;

export function useToastShowCount() {
  return useSyncExternalStore(subscribe, getShowCount, getShowCount);
}

// 보여줄 값을 들고 있다가 durationMs 뒤에 비운다. 같은 값을 다시 띄워도 표시 시간을 새로 재도록 타이머를 effect가 아닌 showToast에서 시작한다
export function useToast<T>(durationMs: number) {
  const [toast, setToast] = useState<T | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const showToast = (value: T) => {
    setToast(value);
    showCount += 1;
    listeners.forEach(listener => listener());
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setToast(null), durationMs);
  };

  // 남은 타이머는 다음 showToast가 지우므로 값만 비운다. ref를 건드리지 않아 렌더 중에도 부를 수 있다
  const hideToast = () => setToast(null);

  return { toast, showToast, hideToast };
}
