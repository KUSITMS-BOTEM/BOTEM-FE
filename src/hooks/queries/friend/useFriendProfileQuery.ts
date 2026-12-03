import { useQuery } from "@tanstack/react-query";

import { friendService } from "@/apis/friend/friendService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const friendProfileQueryKey = (friendId: string) =>
  ["friends", friendId, "profile"] as const;

export const useFriendProfileQuery = (friendId: string) =>
  useQuery({
    queryKey: friendProfileQueryKey(friendId),
    queryFn: () => friendService.getFriendProfile(friendId),
    // 친구의 진행 중 펀딩은 타인 행동으로 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    // 친구 프로필 화면이 재시도 UI를 직접 보여주므로 전역 에러 다이얼로그를 띄우지 않는다
    meta: { skipGlobalError: true },
  });
