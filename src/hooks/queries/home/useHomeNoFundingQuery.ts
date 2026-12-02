import { useQuery } from "@tanstack/react-query";

import { homeService } from "@/apis/home/homeService";
import { homeQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";
import { QUERY_CACHE } from "@/constants/queryCache";

export const homeNoFundingQueryKey = [...homeQueryKey, "no-funding"] as const;

// 펀딩 목록 응답을 기다렸다가 보내면 펀딩 없는 홈이 그만큼 늦어져 목록과 동시에 보낸다.
// 펀딩이 있으면 서버가 state HAS_FUNDING으로 답하고, 화면은 펀딩이 0개일 때만 이 값을 쓴다
export const useHomeNoFundingQuery = () =>
  useQuery({
    queryKey: homeNoFundingQueryKey,
    queryFn: homeService.getNoFunding,
    // 내 변경은 홈 접두사 무효화로 반영하고 그 밖의 변화는 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    meta: { skipGlobalError: true },
  });
