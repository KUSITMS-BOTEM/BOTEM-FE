import { useQuery } from "@tanstack/react-query";

import { homeService } from "@/apis/home/homeService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const giftVerificationTargetsQueryKey = ["home", "gift-verifications"] as const;

export const useGiftVerificationTargetsQuery = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: giftVerificationTargetsQueryKey,
    queryFn: homeService.getGiftVerificationTargets,
    // 마감 시각 경과로 인증 대상이 생겨 mutation 없이도 바뀐다
    ...QUERY_CACHE.DYNAMIC,
    enabled,
    meta: { skipGlobalError: true },
  });
