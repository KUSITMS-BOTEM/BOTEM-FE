import BottomCTA from "@/components/BottomCTA";
import ShimmerBar from "@/components/skeleton/ShimmerBar";
import FundingProgressCardSkeleton from "@/widgets/funding/skeleton/FundingProgressCardSkeleton";

export default function SurpriseDetailViewSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="서프라이즈 펀딩 불러오는 중"
      className="flex min-h-dvh flex-col">
      <div aria-hidden className="flex h-16 items-center px-4.5">
        <ShimmerBar className="size-6" />
      </div>
      <div className="flex flex-col gap-4 px-5">
        <div aria-hidden className="flex items-start gap-2.5 py-1">
          <ShimmerBar className="size-6 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <ShimmerBar className="h-7 w-2/5" />
            <ShimmerBar className="h-7 w-3/5" />
          </div>
        </div>
        <FundingProgressCardSkeleton />
      </div>
      <BottomCTA>
        <ShimmerBar className="h-14 rounded-full" />
      </BottomCTA>
    </main>
  );
}
