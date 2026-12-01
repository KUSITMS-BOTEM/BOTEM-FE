import type { useLogoutMutation } from "@/hooks/mutations/auth/useLogoutMutation";

type LogoutMutate = ReturnType<typeof useLogoutMutation>["mutate"];

// 성공하면 훅이 전체 새로고침으로 랜딩에 가므로, 여기서는 실패했을 때 잠금만 푼다
export const handleLogoutClick = (mutate: LogoutMutate, onFail?: () => void) => {
  mutate(undefined, {
    onError: () => onFail?.(),
  });
};
