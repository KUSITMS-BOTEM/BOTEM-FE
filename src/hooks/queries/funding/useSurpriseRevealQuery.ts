import { useQuery } from "@tanstack/react-query";

import { fundingService } from "@/apis/funding/fundingService";

export const surpriseRevealQueryKey = (fundingId: number) =>
  ["fundings", fundingId, "surprise"] as const;

export const useSurpriseRevealQuery = (fundingId: number, enabled = true) =>
  useQuery({
    enabled,
    queryKey: surpriseRevealQueryKey(fundingId),
    queryFn: () => fundingService.getSurprise(fundingId),
    // 공개 시각이 지나면 mutation 없이도 바뀌어 캐시를 믿지 않고 마운트마다 다시 받는다(실시간 등급)
    // 공개 전 404(FUNDING_016)는 화면이 잠금 안내로 처리한다
    meta: { skipGlobalError: true },
    // 403·404는 다시 호출해도 같다
    retry: false,
  });
