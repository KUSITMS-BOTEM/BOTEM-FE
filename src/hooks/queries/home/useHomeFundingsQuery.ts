import { useQuery } from "@tanstack/react-query";

import { homeService } from "@/apis/home/homeService";
import { getDeadlineRefetchInterval } from "@/utils/funding/getDeadlineRefetchInterval";

// 개설 직후 "fundings"와 "no-funding" 둘 다 바뀌므로 변경 쪽은 이 접두사로 한 번에 무효화한다
export const homeQueryKey = ["home"] as const;

export const homeFundingsQueryKey = [...homeQueryKey, "fundings"] as const;

export const useHomeFundingsQuery = () =>
  useQuery({
    queryKey: homeFundingsQueryKey,
    queryFn: homeService.getFundings,
    meta: { skipGlobalError: true },
    // 마감 시각이 지나면 카드가 마감 상태로 바뀌므로 그때 다시 받는다. 조기 마감은 이미 CLOSED_UNOPENED라 제외된다
    refetchInterval: query =>
      getDeadlineRefetchInterval(
        query.state.data?.fundingCards
          .filter(card => card.cardType === "IN_PROGRESS")
          .map(card => card.deadline) ?? [],
      ),
  });
