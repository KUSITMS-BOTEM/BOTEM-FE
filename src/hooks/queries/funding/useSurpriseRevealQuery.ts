import { useQuery } from "@tanstack/react-query";

import { fundingService } from "@/apis/funding/fundingService";

// 다시 조회해도 같은 응답이라 화면이 재시도 대신 notFound로 보낸다
// FUNDING_002: 없는 펀딩이거나 받는 사람이 아님, FUNDING_014: 서프라이즈가 아님, FUNDING_017: 조회할 수 없는 상태
export const SURPRISE_UNAVAILABLE_CODES = ["FUNDING_002", "FUNDING_014", "FUNDING_017"];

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
  });
