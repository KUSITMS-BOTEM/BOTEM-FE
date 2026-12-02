import { useQuery } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const myContributionsQueryKey = (shareKey: string) =>
  ["fundings", "share", shareKey, "contributions", "me"] as const;

// 비로그인 화면에서는 401이 나가지 않도록 enabled로 막는다
export const useMyContributionsQuery = (shareKey: string, enabled: boolean) =>
  useQuery({
    queryKey: myContributionsQueryKey(shareKey),
    queryFn: () => contributionService.getMyContributions(shareKey),
    // 개설자가 확인·거절하면 내 보탬 상태가 바뀌지만 내 mutation은 아니다
    ...QUERY_CACHE.DYNAMIC,
    enabled,
    retry: false,
  });
