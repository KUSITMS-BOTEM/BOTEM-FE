import { useQuery } from "@tanstack/react-query";

import { homeService } from "@/apis/home/homeService";
import { homeQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";
import { QUERY_CACHE } from "@/constants/queryCache";

export const homeSurpriseRevealsQueryKey = [...homeQueryKey, "surprise-reveals"] as const;

export const useHomeSurpriseRevealsQuery = () =>
  useQuery({
    queryKey: homeSurpriseRevealsQueryKey,
    queryFn: homeService.getSurpriseReveals,
    // 공개 시각이 지나면 mutation 없이도 카드가 바뀐다
    ...QUERY_CACHE.DYNAMIC,
    // 공개 카드는 홈 펀딩 카드 앞에 덧붙는 보조 영역이라 실패해도 전역 토스트 없이 카드만 생략한다
    meta: { skipGlobalError: true },
    // 홈 스켈레톤이 이 조회를 함께 기다리므로, 재시도(기본 3회 ≈ 7초)로 홈 전체를 붙잡지 않고 한 번 실패하면 카드만 뺀다
    retry: false,
  });
