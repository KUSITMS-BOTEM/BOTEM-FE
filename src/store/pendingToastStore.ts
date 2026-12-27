import { create } from "zustand";

export type WishToastKind = "added" | "deleted";

// 종류가 하나뿐인 store는 인자 없이 부른다
type KindArgs<T> = true extends T ? [kind?: T] : [kind: T];

type PendingToastState<T> = {
  pending: T | null;
  mark: (...args: KindArgs<T>) => void;
  consume: (...args: KindArgs<T>) => boolean;
};

// 이동한 화면에서만 토스트를 띄우기 위한 일회성 플래그(새로고침·다른 경로 진입에선 비어 있다)
const createPendingToastStore = <T = true>() =>
  create<PendingToastState<T>>((set, get) => ({
    pending: null,
    mark: (...[kind = true as T]) => set({ pending: kind }),
    consume: (...[kind = true as T]) => {
      const matched = get().pending === kind;
      if (matched) set({ pending: null });
      return matched;
    },
  }));

// 빈 펀딩을 마감한 직후 이동한 홈
export const useFundingCloseToastStore = createPendingToastStore();
// 결과 화면에서 연장한 직후 이동한 펀딩 상세
export const useFundingExtendToastStore = createPendingToastStore();
// 위시 담기·삭제 직후 이동한 화면
export const useWishToastStore = createPendingToastStore<WishToastKind>();
