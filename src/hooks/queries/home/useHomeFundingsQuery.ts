import { useQuery } from "@tanstack/react-query";

import { homeService } from "@/apis/home/homeService";
import { QUERY_CACHE } from "@/constants/queryCache";
import { getDeadlineRefetchInterval } from "@/utils/funding/getDeadlineRefetchInterval";

// 개설 직후 "fundings"와 "no-funding" 둘 다 바뀌므로 변경 쪽은 이 접두사로 한 번에 무효화한다
export const homeQueryKey = ["home"] as const;

export const homeFundingsQueryKey = [...homeQueryKey, "fundings"] as const;

export const useHomeFundingsQuery = () =>
  useQuery({
    queryKey: homeFundingsQueryKey,
    queryFn: homeService.getFundings,
    // 친구가 보태 달성률이 바뀌어도 mutation이 없어 짧게만 믿는다. 내 변경은 homeQueryKey 무효화로 반영한다
    ...QUERY_CACHE.DYNAMIC,
    meta: { skipGlobalError: true },
    // 마감 시각이 지나면 카드가 마감 상태로 바뀌므로 그때 다시 받는다. 조기 마감은 이미 CLOSED_UNOPENED라 제외된다
    refetchInterval: query =>
      getDeadlineRefetchInterval(
        query.state.data?.fundingCards
          .filter(card => card.cardType === "IN_PROGRESS")
          .map(card => card.deadline) ?? [],
      ),
  });
