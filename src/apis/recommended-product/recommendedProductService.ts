import { clientApi } from "@/apis/client";
import type {
  RecommendedProductCategory,
  RecommendedProductPageResponse,
  RecommendedProductResponse,
} from "@/types/recommended-product/recommendedProduct";

const PAGE_SIZE = 10;

export const recommendedProductService = {
  getRecommendedProducts: (page: number, category?: RecommendedProductCategory) =>
    clientApi.get<RecommendedProductPageResponse>("/api/recommended-products", {
      page,
      size: PAGE_SIZE,
      ...(category && { category }),
    }),
  getRecommendedProduct: (productId: string) =>
    clientApi.get<RecommendedProductResponse>(`/api/recommended-products/${productId}`),
};
