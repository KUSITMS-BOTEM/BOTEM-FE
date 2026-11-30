"use client";

import { useState } from "react";

import Image from "next/image";
import { cn } from "@/utils/cn";
import Badge from "@/components/Badge";
import Button from "@/components/Button";
import { OPTIMIZED_PRODUCT_IMAGE_PREFIX } from "@/constants/productImage";

export type WishCardType = "funding" | "default" | "button";

type WishCardProps = {
  type?: WishCardType;
  productName: string;
  price: number;
  productImageUrl: string;
  onOpenFunding?: () => void;
  className?: string;
};

export default function WishCard({
  type = "default",
  productName,
  price,
  productImageUrl,
  onOpenFunding,
  className,
}: WishCardProps) {
  const hasButton = type === "button";
  const [failedImageUrl, setFailedImageUrl] = useState<string>();
  // 설정하지 않은 주소를 최적화하면 렌더 중 에러가 난다. remotePatterns는 쿼리 문자열도 허용하지 않는다
  // 최적화가 실패하면(Vercel 변환 한도를 넘으면 402) 원본을 다시 받는다
  const unoptimized =
    !productImageUrl.startsWith(OPTIMIZED_PRODUCT_IMAGE_PREFIX) ||
    productImageUrl.includes("?") ||
    failedImageUrl === productImageUrl;
  const showOriginal = () => setFailedImageUrl(productImageUrl);
  // 흐림 배경과 본 이미지가 같은 값을 써야 한 번만 받는다. 버튼형이 아니면 2열 그리드 폭이다
  const sizes = hasButton ? "214px" : "(min-width: 440px) 194px, calc(50vw - 26px)";

  return (
    <article
      className={cn("relative flex flex-col", hasButton ? "min-h-85 w-53.5" : "w-42", className)}>
      <div
        className={cn(
          "absolute -bottom-5 h-42.25 overflow-hidden rounded-full opacity-32 blur-[25.5px]",
          hasButton ? "right-[20.56%] left-[18.69%]" : "right-[12.5%] left-[10.12%]",
        )}>
        <Image
          src={productImageUrl}
          alt=""
          fill
          sizes={sizes}
          unoptimized={unoptimized}
          onError={showOriginal}
          className="object-cover"
        />
      </div>
      <div
        className={cn(
          "relative flex w-full shrink-0 flex-col items-end overflow-hidden rounded-t-[20px] px-4 py-3",
          hasButton ? "h-49.25" : "h-36.75",
        )}>
        <Image
          src={productImageUrl}
          alt={productName}
          fill
          sizes={sizes}
          unoptimized={unoptimized}
          onError={showOriginal}
          className="object-cover"
        />
        {type === "funding" && (
          <Badge color="brand" variant="fill" label="펀딩 중" className="relative" />
        )}
      </div>
      <div
        className={cn(
          "from-semantic-fill-default to-semantic-fill-default/60 relative flex w-full flex-col rounded-b-3xl bg-linear-to-b p-4",
          hasButton && "gap-6",
        )}>
        <div className="flex w-full min-w-0 flex-col gap-1 whitespace-nowrap">
          <p className="text-semantic-text-secondary truncate [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-small-weak)]">
            {productName}
          </p>
          <p className="text-semantic-text-strong truncate [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-title-x-small)]">
            {price.toLocaleString("ko-KR")}원
          </p>
        </div>
        {hasButton && (
          <Button
            color="brand"
            variant="weak"
            size="large"
            onClick={onOpenFunding}
            className="w-full">
            펀딩 열기
          </Button>
        )}
      </div>
    </article>
  );
}
