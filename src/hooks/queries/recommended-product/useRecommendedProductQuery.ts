import { useQuery } from "@tanstack/react-query";

import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import { recommendedProductsQueryKey } from "@/hooks/queries/recommended-product/useRecommendedProductsQuery";
import { ApiError } from "@/types/api";
import { getDeadlineRefetchInterval } from "@/utils/funding/getDeadlineRefetchInterval";
import { QUERY_CACHE } from "@/constants/queryCache";

export const recommendedProductQueryKey = (productId: string) =>
  [...recommendedProductsQueryKey, productId] as const;

export const useRecommendedProductQuery = (productId: string) =>
  useQuery({
    queryKey: recommendedProductQueryKey(productId),
    queryFn: () => recommendedProductService.getRecommendedProduct(productId),
    // 목록과 같은 이유로 펀딩 상태가 시간 경과로 바뀌어 짧게만 믿는다
    ...QUERY_CACHE.DYNAMIC,
    meta: { skipGlobalError: true },
    // 마감 뒤에도 fundingId·deadline은 남으므로 진행 중일 때만 마감 시각에 다시 받는다
    refetchInterval: query => {
      const product = query.state.data;
      return product?.fundingInProgress ? getDeadlineRefetchInterval([product.deadline]) : false;
    },
    // PRODUCT_001(없음)·AUTH_*(인증 실패)는 페이지에서 리다이렉트로 즉시 처리하므로 재시도하지 않는다
    retry: (failureCount, error) => {
      if (
        error instanceof ApiError &&
        (error.code === "PRODUCT_001" || error.code.startsWith("AUTH_"))
      ) {
        return false;
      }
      return failureCount < 3;
    },
  });
