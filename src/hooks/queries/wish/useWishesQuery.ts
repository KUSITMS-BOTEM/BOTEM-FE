import { useQuery } from "@tanstack/react-query";

import { wishService } from "@/apis/wish/wishService";
import { QUERY_CACHE } from "@/constants/queryCache";

// GET /api/wishes — 위시 키 전체의 prefix라 invalidateQueries({ queryKey: wishesQueryKey })로 도메인 단위 무효화도 된다
export const wishesQueryKey = ["wishes"] as const;

// 시트처럼 항상 마운트돼 있는 UI가 열릴 때만 요청하도록 enabled를 받는다
export const useWishesQuery = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: wishesQueryKey,
    queryFn: wishService.getWishes,
    // 위시 status·fundingId가 펀딩 마감 같은 시간 경과로도 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    enabled,
    meta: { skipGlobalError: true },
  });
