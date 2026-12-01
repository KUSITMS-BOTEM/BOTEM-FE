import type { useLogoutMutation } from "@/hooks/mutations/auth/useLogoutMutation";

type LogoutMutate = ReturnType<typeof useLogoutMutation>["mutate"];

// 클라이언트 이동은 이전 계정의 쿼리 캐시·메모리 store를 남기므로 전체 새로고침으로 랜딩에 간다
export const handleLogoutClick = (mutate: LogoutMutate, onFail?: () => void) => {
  mutate(undefined, {
    onSuccess: () => window.location.replace("/"),
    onError: () => onFail?.(),
  });
};
