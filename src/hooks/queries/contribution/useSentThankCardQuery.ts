import { useQuery } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const sentThankCardQueryKey = (fundingId: number, contributionId: number) =>
  ["fundings", fundingId, "contributions", contributionId, "thank-card"] as const;

// 이미 보낸 보탬에만 조회한다. 실패하면 시트에서 재시도 UI를 직접 보여준다
export const useSentThankCardQuery = (
  fundingId: number,
  contributionId: number,
  enabled: boolean,
) =>
  useQuery({
    queryKey: sentThankCardQueryKey(fundingId, contributionId),
    queryFn: () => contributionService.getSentThankCard(fundingId, contributionId),
    // 보낸 감사카드는 본인 수정 mutation이 캐시를 직접 갱신한다
    ...QUERY_CACHE.SEMI_STATIC,
    enabled,
    meta: { skipGlobalError: true },
  });
