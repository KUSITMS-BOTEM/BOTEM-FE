import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";
import type {
  PendingContributionListResponse,
  PendingContributionResponse,
} from "@/types/contribution/contribution";

// 요청 본문은 id만 필요하지만, 응답 전에 목록에 되살리려면 항목 전체가 있어야 한다
type UndoContributionDecisionsVariables = {
  fundingId: number;
  contributions: PendingContributionResponse[];
};

// 서버의 확인 대기 목록과 같은 순서(참여 시각, id 오름차순)
const byParticipatedAt = (a: PendingContributionResponse, b: PendingContributionResponse) =>
  a.participatedAt.localeCompare(b.participatedAt) || a.contributionId - b.contributionId;

const toListResponse = (
  contributions: PendingContributionResponse[],
): PendingContributionListResponse => ({
  pendingContributionCount: contributions.length,
  contributions,
});

// 처리와 같은 쿼리를 무효화한다. 되돌린 참여가 확인 대기 목록과 진행률에 다시 반영돼야 한다
export const useUndoContributionDecisionsMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fundingId, contributions }: UndoContributionDecisionsVariables) =>
      contributionService.undoContributionDecisions(fundingId, {
        contributionIds: contributions.map(({ contributionId }) => contributionId),
      }),
    onMutate: async ({ fundingId, contributions }) => {
      const queryKey = pendingContributionsQueryKey(fundingId);
      // 진행 중인 재조회가 늦게 도착해 되살린 항목을 다시 지우지 않게 먼저 취소한다
      await queryClient.cancelQueries({ queryKey });
      const current = queryClient.getQueryData<PendingContributionListResponse>(queryKey);
      if (!current) return { restoredIds: [] };
      const restored = contributions.filter(
        ({ contributionId }) =>
          !current.contributions.some(item => item.contributionId === contributionId),
      );
      queryClient.setQueryData<PendingContributionListResponse>(
        queryKey,
        toListResponse([...current.contributions, ...restored].sort(byParticipatedAt)),
      );
      return { restoredIds: restored.map(({ contributionId }) => contributionId) };
    },
    // 이전 목록을 통째로 되돌리면 그 사이 처리 요청이 바꾼 것까지 덮어써서, 이번에 되살린 항목만 뺀다
    onError: (_error, { fundingId }, context) => {
      queryClient.setQueryData<PendingContributionListResponse>(
        pendingContributionsQueryKey(fundingId),
        current =>
          current &&
          toListResponse(
            current.contributions.filter(
              ({ contributionId }) => !context?.restoredIds.includes(contributionId),
            ),
          ),
      );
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
