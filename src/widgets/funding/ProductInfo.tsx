import Image from "next/image";

import IconLock from "@/assets/icons/icon-lock.svg?react";
import { useOptimizedImage } from "@/hooks/useOptimizedImage";
import { cn } from "@/utils/cn";
import { formatDeadlineShort } from "@/utils/funding/formatDeadline";
import { getDDayLabel } from "@/utils/funding/getDDayLabel";

type ProductInfoProps = {
  productImageUrl: string;
  productName: string;
  /** "YYYY-MM-DD" */
  deadline: string;
  /** 서프라이즈 펀딩이라 마감일 옆에 자물쇠를 보여준다 */
  locked?: boolean;
  /** 마감일 문구 대신 보여줄 두 번째 줄 (예: 펀딩 기간) */
  caption?: string;
  // 이미지로 저장하는 카드에서는 켜지 않는다. 캡처가 주소에 쿼리를 덧붙여 최적화 요청이 거절될 수 있다
  optimizeImage?: boolean;
  className?: string;
};

export default function ProductInfo({
  productImageUrl,
  productName,
  deadline,
  locked = false,
  caption,
  optimizeImage = false,
  className,
}: ProductInfoProps) {
  const optimization = useOptimizedImage(productImageUrl);
  // 날짜 형식이 틀리면 빈 문자열이라 구분자(·)를 붙이지 않는다
  const dDay = getDDayLabel(deadline);

  return (
    <div
      className={cn(
        "text-semantic-text-on-fill flex w-full items-center gap-[10.532px] overflow-clip rounded-[18px] bg-linear-to-b from-transparent from-43% to-white/20 p-3 [letter-spacing:var(--letter-spacing-default)]",
        className,
      )}>
      <div className="bg-base-gray-200 relative size-12 shrink-0 overflow-hidden rounded-[6.857px]">
        {/* 카드가 최대 1.25배로 확대돼 48px 칸이 60px까지 커진다 */}
        <Image
          src={productImageUrl}
          alt=""
          fill
          sizes="60px"
          {...(optimizeImage ? optimization : { unoptimized: true })}
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[1.755px]">
        <p className="truncate [font:var(--semantic-label-small)]">{productName}</p>
        <div className="flex items-center gap-0.5">
          <p className="truncate [font:var(--semantic-body-x-small)]">
            {caption ?? (
              <>
                마감 {formatDeadlineShort(deadline)}
                {dDay && ` · ${dDay}`}
              </>
            )}
          </p>
          {locked && <IconLock aria-hidden className="size-4 shrink-0 [&_path]:fill-white" />}
        </div>
      </div>
    </div>
  );
}
