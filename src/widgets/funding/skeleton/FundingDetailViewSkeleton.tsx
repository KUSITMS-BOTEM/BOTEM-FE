import BottomCTA from "@/components/BottomCTA";
import ShimmerBar from "@/components/skeleton/ShimmerBar";
import FundingProgressCardSkeleton from "@/widgets/funding/skeleton/FundingProgressCardSkeleton";

type FundingDetailViewSkeletonProps = {
  // guest: 공유 링크 화면 / owner: 개설자 화면
  variant?: "guest" | "owner";
  // 공유 화면에서 로그인한 방문자는 뒤로가기와 하단 버튼 2개, 아니면 하단 버튼 1개다. 개설자 화면에는 뒤로가기가 항상 있다
  showBack?: boolean;
};

export default function FundingDetailViewSkeleton({
  variant = "guest",
  showBack = false,
}: FundingDetailViewSkeletonProps) {
  const isOwner = variant === "owner";

  return (
    <main aria-busy="true" aria-label="펀딩 불러오는 중" className="flex min-h-dvh flex-col">
      <div aria-hidden className="flex h-16 items-center px-4.5">
        {(isOwner || showBack) && <ShimmerBar className="size-6" />}
        <div className="ml-auto flex gap-5">
          <ShimmerBar className="size-6" />
          {isOwner && <ShimmerBar className="size-6" />}
        </div>
      </div>
      <div className="flex flex-col gap-4 px-5">
        <div aria-hidden className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5 py-1">
            <ShimmerBar className="size-6 shrink-0 rounded-full" />
            <ShimmerBar className="h-8 w-3/5" />
          </div>
          <ShimmerBar className="h-10.5 w-full rounded-[20px]" />
        </div>
        <FundingProgressCardSkeleton />
        {isOwner && <ShimmerBar className="h-10 w-14.5 self-end rounded-full" />}
      </div>
      {!isOwner && (
        <BottomCTA>
          <ShimmerBar className="h-14 rounded-full" />
          {showBack && <ShimmerBar className="h-14 rounded-full" />}
        </BottomCTA>
      )}
    </main>
  );
}
