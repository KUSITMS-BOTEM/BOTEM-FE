import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";

import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import type { RecommendedProductCategory } from "@/types/recommended-product/recommendedProduct";
import { getDeadlineRefetchInterval } from "@/utils/funding/getDeadlineRefetchInterval";

export const recommendedProductsQueryKey = ["recommended-products"] as const;

export const useRecommendedProductsQuery = (category?: RecommendedProductCategory) =>
  useInfiniteQuery({
    queryKey: [...recommendedProductsQueryKey, category],
    queryFn: ({ pageParam }) =>
      recommendedProductService.getRecommendedProducts(pageParam, category),
    initialPageParam: 0,
    getNextPageParam: lastPage => (lastPage?.hasNext ? lastPage.page + 1 : undefined),
    // 카테고리 전환 시 그리드 전체가 스켈레톤으로 깜빡이지 않도록 이전 결과를 유지한 채 백그라운드로 갱신한다
    placeholderData: keepPreviousData,
    // 마감 뒤에도 fundingId·deadline은 남으므로 진행 중인 펀딩만 보고, 마감되면 '펀딩 중' 뱃지를 내리도록 다시 받는다
    refetchInterval: query =>
      getDeadlineRefetchInterval(
        query.state.data?.pages
          .flatMap(page => page?.content ?? [])
          .filter(product => product.fundingInProgress)
          .map(product => product.deadline) ?? [],
      ),
  });
