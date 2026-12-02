import { useQuery } from "@tanstack/react-query";

import { friendService } from "@/apis/friend/friendService";
import { getDeadlineRefetchInterval } from "@/utils/funding/getDeadlineRefetchInterval";
import { QUERY_CACHE } from "@/constants/queryCache";

export const friendsQueryKey = ["friends"] as const;

export const useFriendsQuery = (enabled = true) =>
  useQuery({
    queryKey: friendsQueryKey,
    queryFn: friendService.getFriends,
    // 친구가 펀딩을 열고 닫는 것은 내 mutation으로 알 수 없어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    enabled,
    // 친구 화면은 재시도 UI를 직접 보여주고, 내 메뉴는 실패 시 직접 다이얼로그를 띄우므로 전역 에러 다이얼로그를 띄우지 않는다
    meta: { skipGlobalError: true },
    // 생일 펀딩이 마감되면 '펀딩 중' 배지가 사라져야 하므로 그때 다시 받는다
    refetchInterval: query => {
      const data = query.state.data;
      if (!data) return false;
      return getDeadlineRefetchInterval(
        [...data.upcomingBirthdayFriends, ...data.friends].map(friend => friend.fundingDeadline),
      );
    },
  });
