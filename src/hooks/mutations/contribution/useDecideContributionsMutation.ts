import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";
import type {
  DecideContributionsRequest,
  PendingContributionListResponse,
} from "@/types/contribution/contribution";

type DecideContributionsVariables = DecideContributionsRequest & { fundingId: number };

// fundingId를 훅 인자가 아니라 변수로 받는다. 요청 중 시트가 다른 펀딩으로 바뀌어도 처리한 펀딩의 쿼리를 무효화해야 한다
export const useDecideContributionsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fundingId, ...body }: DecideContributionsVariables) =>
      contributionService.decideContributions(fundingId, body),
    onMutate: async ({ fundingId, contributionIds }) => {
      const queryKey = pendingContributionsQueryKey(fundingId);
      // 진행 중인 재조회가 늦게 도착해 뺀 항목을 되살리지 않게 먼저 취소한다
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<PendingContributionListResponse>(queryKey);
      queryClient.setQueryData<PendingContributionListResponse>(queryKey, current => {
        if (!current) return current;
        const contributions = current.contributions.filter(
          ({ contributionId }) => !contributionIds.includes(contributionId),
        );
        return { pendingContributionCount: contributions.length, contributions };
      });
      return { previous };
    },
    onError: (_error, { fundingId }, context) => {
      queryClient.setQueryData(pendingContributionsQueryKey(fundingId), context?.previous);
    },
    // 진행률은 서버가 계산하므로 미리 바꾸지 않는다. 목록은 이미 갱신돼 재조회를 기다리지 않는다
    onSettled: (_data, _error, { fundingId }) => {
      queryClient.invalidateQueries({ queryKey: homeFundingsQueryKey });
      queryClient.invalidateQueries({ queryKey: fundingManagementQueryKey(fundingId) });
      // 결과의 확인 금액과 선물 준비의 확인 대기 여부도 입금 처리로 바뀐다
      queryClient.invalidateQueries({ queryKey: fundingResultQueryKey(fundingId) });
      queryClient.invalidateQueries({ queryKey: surpriseGiftPreparationQueryKey(fundingId) });
      queryClient.invalidateQueries({ queryKey: pendingContributionsQueryKey(fundingId) });
    },
  });
};
