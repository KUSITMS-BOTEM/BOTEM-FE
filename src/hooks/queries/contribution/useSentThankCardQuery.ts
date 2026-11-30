import { useQuery } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";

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
    enabled,
    meta: { skipGlobalError: true },
  });
