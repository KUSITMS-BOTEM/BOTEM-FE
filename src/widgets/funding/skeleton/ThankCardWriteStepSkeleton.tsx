import ShimmerBar from "@/components/skeleton/ShimmerBar";

const PALETTE_COUNT = 4;

export default function ThankCardWriteStepSkeleton() {
  return (
    <div
      role="status"
      aria-label="보낸 감사 카드를 불러오는 중"
      className="flex w-full max-w-[324px] flex-col gap-4 pt-4">
      <div className="flex justify-center gap-3">
        {Array.from({ length: PALETTE_COUNT }, (_, index) => (
          <ShimmerBar key={index} className="size-8 rounded-full" />
        ))}
      </div>
      <ShimmerBar className="h-[338px] w-full rounded-[28px]" />
    </div>
  );
}
