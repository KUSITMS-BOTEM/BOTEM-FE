"use client";

import { notFound, useParams, useRouter } from "next/navigation";

import { useRecommendedProductQuery } from "@/hooks/queries/recommended-product/useRecommendedProductQuery";
import ProductDetailFallback from "@/components/ProductDetailFallback";
import ProductDetailView from "@/components/ProductDetailView";
import ProductDetailViewSkeleton from "@/components/skeleton/ProductDetailViewSkeleton";
import { ApiError } from "@/types/api";

export default function FundingGiftChangeProductContainer() {
  const router = useRouter();
  const { productId } = useParams<{ productId: string }>();
  const { data: product, error, isLoading, refetch } = useRecommendedProductQuery(productId);

  if (error instanceof ApiError && error.code === "PRODUCT_001") notFound();
  if (isLoading) return <ProductDetailViewSkeleton />;

  if (!product) {
    return (
      <ProductDetailFallback
        message="상품 정보를 불러오지 못했어요"
        onBack={() => router.back()}
        onRetry={() => refetch()}
      />
    );
  }

  if (product.status === "DISCONTINUED") {
    return (
      <ProductDetailFallback
        message="지금은 고를 수 없는 선물이에요"
        onBack={() => router.back()}
      />
    );
  }

  // 선물 변경 API가 위시(wishId)만 받아 추천 상품으로 바꾸는 CTA 동작은 연결하지 않았다
  return (
    <ProductDetailView
      productImageUrl={product.imageUrl}
      productName={product.name}
      price={product.price}
      sellerName={product.sellerName}
      onBack={() => router.back()}
      ctaLabel="이 상품으로 변경하기"
    />
  );
}
