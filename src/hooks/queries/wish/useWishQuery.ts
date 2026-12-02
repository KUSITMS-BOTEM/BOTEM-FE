import { useQuery } from "@tanstack/react-query";

import { wishService } from "@/apis/wish/wishService";
import { QUERY_CACHE } from "@/constants/queryCache";
import { ApiError } from "@/types/api";

// GET /api/wishes/{wishId}
export const wishQueryKey = (wishId: string) => ["wishes", wishId] as const;

export const useWishQuery = (wishId: string) =>
  useQuery({
    queryKey: wishQueryKey(wishId),
    queryFn: () => wishService.getWish(wishId),
    // 위시 status·fundingId가 펀딩 마감 같은 시간 경과로도 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    meta: { skipGlobalError: true },
    // WISH_002(없음)·AUTH_*(인증 실패)는 페이지에서 리다이렉트로 즉시 처리하므로 재시도하지 않고, 네트워크 오류 등은 기본대로 재시도한다
    retry: (failureCount, error) => {
      if (
        error instanceof ApiError &&
        (error.code === "WISH_002" || error.code.startsWith("AUTH_"))
      ) {
        return false;
      }
      return failureCount < 3;
    },
  });
