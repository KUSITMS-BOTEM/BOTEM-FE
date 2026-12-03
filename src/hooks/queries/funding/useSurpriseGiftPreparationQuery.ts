import { useQuery } from "@tanstack/react-query";

import { fundingService } from "@/apis/funding/fundingService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const surpriseGiftPreparationQueryKey = (fundingId: number) =>
  ["fundings", fundingId, "surprise", "gift-preparation"] as const;

export const useSurpriseGiftPreparationQuery = (fundingId: number) =>
  useQuery({
    queryKey: surpriseGiftPreparationQueryKey(fundingId),
    queryFn: () => fundingService.getSurpriseGiftPreparation(fundingId),
    // 선물 준비 단계가 개설자 행동으로 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
  });
