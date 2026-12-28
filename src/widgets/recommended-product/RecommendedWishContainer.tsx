"use client";

import { useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import Asset from "@/components/Asset";
import Button from "@/components/Button";
import ChipGroup from "@/components/ChipGroup";
import Header from "@/components/Header";
import List from "@/components/List";
import PageExitMotion from "@/components/effects/PageExitMotion";
import Title from "@/components/Title";
import WishCard from "@/widgets/wish/WishCard";
import RecommendedWishListSkeleton from "@/widgets/recommended-product/skeleton/RecommendedWishListSkeleton";

import { useInfiniteScroll } from "@/hooks/useInfiniteScroll";
import { usePageExit } from "@/hooks/usePageExit";
import { useRecommendedProductsQuery } from "@/hooks/queries/recommended-product/useRecommendedProductsQuery";
import { RECOMMENDED_PRODUCT_CATEGORIES } from "@/constants/recommendedProductCategory";
import type { RecommendedProductCategory } from "@/types/recommended-product/recommendedProduct";
import { getRecommendedProductHref } from "@/utils/recommended-product/getRecommendedProductHref";
import IconFundingOpen from "@/assets/icons/multicolor/icon-funding-open.svg?react";
import IconLeft from "@/assets/icons/icon-left.svg?react";
import IconRight from "@/assets/icons/icon-right.svg?react";

const ALL_CATEGORY_VALUE = "ALL" as const;
const CATEGORY_CHIPS = [
  { value: ALL_CATEGORY_VALUE, label: "전체" },
  ...RECOMMENDED_PRODUCT_CATEGORIES,
];

type CategoryFilter = RecommendedProductCategory | typeof ALL_CATEGORY_VALUE;

export default function RecommendedWishContainer() {
  const router = useRouter();
  const { pageExit, exitPage } = usePageExit();
  const [category, setCategory] = useState<CategoryFilter>(ALL_CATEGORY_VALUE);
  const {
    data,
    isLoading,
    isError,
    isFetching,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useRecommendedProductsQuery(category === ALL_CATEGORY_VALUE ? undefined : category);
  const recommendedProducts = data?.pages.flatMap(page => page?.content ?? []);
  const sentinelRef = useRef<HTMLDivElement>(null);
  // 재조회 중에 다음 페이지를 요청하면 재조회가 취소되고, 실패한 뒤에도 관찰하면 요청이 되풀이된다
  useInfiniteScroll(
    sentinelRef,
    fetchNextPage,
    hasNextPage && !isFetching && !isFetchNextPageError,
  );

  return (
    <PageExitMotion exit={pageExit}>
      <div className="flex flex-col">
        <Header
          title="위시 추가"
          leftItem={{
            icon: <IconLeft />,
            ariaLabel: "뒤로 가기",
            onClick: () => exitPage("slide", () => router.back()),
          }}
        />
        <main className="flex flex-col gap-6 px-5 pb-8">
          <div className="flex flex-col gap-3">
            <Title
              type="a2z"
              title="이런 선물은 어때요?"
              description="혼자 사긴 부담되는 선물을 골라봤어요."
            />
            <ChipGroup
              items={CATEGORY_CHIPS}
              value={category}
              onChange={value => setCategory(value as CategoryFilter)}
            />
            {isLoading && <RecommendedWishListSkeleton />}
            {isError && !recommendedProducts && (
              <div className="flex flex-col items-center gap-4 py-10 text-center">
                <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">
                  추천 상품을 불러오지 못했어요
                </p>
                <Button onClick={() => refetch()}>다시 시도</Button>
              </div>
            )}
            {recommendedProducts && (
              <div className="grid grid-cols-2 gap-x-3 gap-y-4">
                {recommendedProducts.map(product => (
                  <Link key={product.id} href={getRecommendedProductHref(product)}>
                    <WishCard
                      type={product.fundingInProgress ? "funding" : "default"}
                      productName={product.name}
                      price={product.price}
                      productImageUrl={product.imageUrl}
                      className="w-full transition-transform active:scale-95"
                    />
                  </Link>
                ))}
              </div>
            )}
            {isFetchingNextPage && <RecommendedWishListSkeleton />}
            {isFetchNextPageError && (
              <Button
                color="neutral"
                variant="weak"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
                className="w-full">
                다시 시도
              </Button>
            )}
            {/* 높이 0인 감시 요소 때문에 gap만큼 여백이 늘지 않게 상쇄한다 */}
            <div ref={sentinelRef} aria-hidden className="-mt-3" />
          </div>
          {!isLoading && (
            <List
              leading={<IconFundingOpen />}
              title="찾는 선물이 없어요"
              description={"상품의 쿠팡 링크를 보내주세요.\n보탬에 추가해 드려요"}
              right={
                <Asset icon={<IconRight />} size="small" className="text-semantic-icon-default" />
              }
              onClick={() => router.push("/wish/request")}
            />
          )}
        </main>
      </div>
    </PageExitMotion>
  );
}
