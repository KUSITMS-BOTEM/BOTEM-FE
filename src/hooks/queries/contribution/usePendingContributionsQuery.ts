import { useQuery } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";

export const pendingContributionsQueryKey = (fundingId: number | null) =>
  ["fundings", fundingId, "contributions", "pending"] as const;

export const usePendingContributionsQuery = ({
  fundingId,
  enabled,
}: {
  fundingId: number | null;
  enabled: boolean;
}) =>
  useQuery({
    queryKey: pendingContributionsQueryKey(fundingId),
    queryFn: () => contributionService.getPendingContributions(fundingId!),
    enabled: enabled && fundingId !== null,
    // 입금 확인 시트가 실패 문구와 재시도를 직접 보여주므로 전역 에러 대화상자는 띄우지 않는다
    meta: { skipGlobalError: true },
  });
