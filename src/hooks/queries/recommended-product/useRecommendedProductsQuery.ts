import { type InfiniteData, keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import type {
  RecommendedProductCategory,
  RecommendedProductPageResponse,
} from "@/types/recommended-product/recommendedProduct";
import {
  getDeadlineRefetchInterval,
  hasPassedDeadline,
} from "@/utils/funding/getDeadlineRefetchInterval";

export const recommendedProductsQueryKey = ["recommended-products"] as const;

// 마감 뒤에도 fundingId·deadline은 남으므로 진행 중인 펀딩의 마감만 본다
const getOpenFundingDeadlines = (data?: InfiniteData<RecommendedProductPageResponse | null>) =>
  data?.pages
    .flatMap(page => page?.content ?? [])
    .filter(product => product.fundingInProgress)
    .map(product => product.deadline) ?? [];

export const useRecommendedProductsQuery = (category?: RecommendedProductCategory) =>
  useInfiniteQuery({
    queryKey: [...recommendedProductsQueryKey, category],
    queryFn: ({ pageParam }) =>
      recommendedProductService.getRecommendedProducts(pageParam, category),
    initialPageParam: 0,
    getNextPageParam: lastPage => (lastPage?.hasNext ? lastPage.page + 1 : undefined),
    // 카테고리 전환 시 그리드 전체가 스켈레톤으로 깜빡이지 않도록 이전 결과를 유지한 채 백그라운드로 갱신한다
    placeholderData: keepPreviousData,
    // 상품 목록은 자주 바뀌지 않아, 재진입·포커스 때마다 받은 페이지를 순차로 다시 받지 않는다. 위시·펀딩 변경은 mutation이 무효화한다
    // 화면을 벗어난 사이 지난 마감은 아래 재조회 예약에서 빠지므로, 바로 stale로 두어 재진입·포커스 때 다시 받는다
    staleTime: query => (hasPassedDeadline(getOpenFundingDeadlines(query.state.data)) ? 0 : 60_000),
    // 마감되면 '펀딩 중' 뱃지를 내리도록 다시 받는다
    refetchInterval: query => getDeadlineRefetchInterval(getOpenFundingDeadlines(query.state.data)),
  });
