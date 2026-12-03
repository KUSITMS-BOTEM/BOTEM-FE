import { useQuery } from "@tanstack/react-query";

import { wishService } from "@/apis/wish/wishService";
import { QUERY_CACHE } from "@/constants/queryCache";

// GET /api/wishes/{wishId}
export const wishQueryKey = (wishId: string) => ["wishes", wishId] as const;

export const useWishQuery = (wishId: string) =>
  useQuery({
    queryKey: wishQueryKey(wishId),
    queryFn: () => wishService.getWish(wishId),
    // 위시 status·fundingId가 펀딩 마감 같은 시간 경과로도 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    meta: { skipGlobalError: true },
  });
