import type { useWithdrawMutation } from "@/hooks/mutations/user/useWithdrawMutation";

type WithdrawMutate = ReturnType<typeof useWithdrawMutation>["mutate"];

// 성공하면 훅이 전체 새로고침으로 랜딩에 가므로, 여기서는 실패했을 때 잠금만 푼다
export const handleWithdrawClick = (mutate: WithdrawMutate, onFail?: () => void) => {
  mutate(undefined, {
    onError: () => onFail?.(),
  });
};
