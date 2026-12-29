import type { QueryClient } from "@tanstack/react-query";

import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";

// 입금 처리와 되돌리기가 바꾸는 쿼리. 진행률은 서버가 계산하므로 다시 받는다
export const invalidateContributionQueries = (queryClient: QueryClient, fundingId: number) => {
  queryClient.invalidateQueries({ queryKey: homeFundingsQueryKey });
  queryClient.invalidateQueries({ queryKey: fundingManagementQueryKey(fundingId) });
  // 결과의 확인 금액과 선물 준비의 확인 대기 여부도 입금 처리로 바뀐다
  queryClient.invalidateQueries({ queryKey: fundingResultQueryKey(fundingId) });
  queryClient.invalidateQueries({ queryKey: surpriseGiftPreparationQueryKey(fundingId) });
  queryClient.invalidateQueries({ queryKey: pendingContributionsQueryKey(fundingId) });
};
