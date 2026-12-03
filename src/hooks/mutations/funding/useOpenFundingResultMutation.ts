import { useMutation, useQueryClient } from "@tanstack/react-query";

import { fundingService } from "@/apis/funding/fundingService";
import { closedFundingsQueryKey } from "@/hooks/queries/funding/useClosedFundingsQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { homeQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";

export const useOpenFundingResultMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (fundingId: number) => fundingService.openResult(fundingId),
    // 응답이 결과 조회와 같은 형태라 캐시에 바로 쓰고, 홈 카드의 열람 상태와 마감 목록의 롤링페이퍼 정보는 다시 조회한다
    // 공개 전에 시작된 결과 조회가 늦게 끝나며 열람 전 값으로 덮어쓰지 않도록 먼저 취소한다
    onSuccess: async (data, fundingId) => {
      await queryClient.cancelQueries({ queryKey: fundingResultQueryKey(fundingId) });
      queryClient.setQueryData(fundingResultQueryKey(fundingId), data);
      queryClient.invalidateQueries({ queryKey: homeQueryKey });
      queryClient.invalidateQueries({ queryKey: closedFundingsQueryKey });
    },
  });
};
