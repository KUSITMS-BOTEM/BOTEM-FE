import { useQuery } from "@tanstack/react-query";

import { friendService } from "@/apis/friend/friendService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const friendWishQueryKey = (friendId: string, wishId: string) =>
  ["friends", friendId, "wishes", wishId] as const;

export const useFriendWishQuery = (friendId: string, wishId: string) =>
  useQuery({
    queryKey: friendWishQueryKey(friendId, wishId),
    queryFn: () => friendService.getFriendWish(friendId, wishId),
    // 친구의 서프라이즈 진행 여부는 타인 행동으로 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    // 위시 상세 화면이 재시도 UI를 직접 보여주므로 전역 에러 다이얼로그를 띄우지 않는다
    meta: { skipGlobalError: true },
  });
