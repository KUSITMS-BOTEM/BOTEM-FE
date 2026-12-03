import ShimmerBar from "@/components/skeleton/ShimmerBar";

export default function HomeFundingTabSkeleton() {
  return (
    <section
      aria-busy
      aria-label="펀딩 불러오는 중"
      className="flex w-full flex-col items-center gap-1">
      <div className="flex w-full flex-col gap-1 pt-2 pb-5">
        <ShimmerBar className="bg-base-gray-100 h-8 w-40" />
        <ShimmerBar className="bg-base-gray-100 h-8 w-56" />
      </div>
      <div className="flex w-80 flex-col overflow-hidden rounded-3xl">
        <ShimmerBar className="bg-base-gray-100 h-63.75 w-full rounded-none" />
        <div className="bg-semantic-fill-default flex w-full flex-col gap-4 px-4 pt-2.5 pb-5">
          <div className="flex w-full flex-col gap-1">
            <ShimmerBar className="h-[23px] w-40" />
            <ShimmerBar className="h-5 w-48" />
          </div>
          <div className="flex w-full flex-col gap-1">
            <div className="flex h-7 w-full items-center">
              <ShimmerBar className="h-3 w-full rounded-full" />
            </div>
            <div className="flex w-full items-center justify-between">
              <ShimmerBar className="h-[18px] w-20" />
              <ShimmerBar className="h-[18px] w-24" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
