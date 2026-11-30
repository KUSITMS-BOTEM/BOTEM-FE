import ShimmerBar from "@/components/skeleton/ShimmerBar";

const WISH_CARD_SKELETON_COUNT = 4;

export default function RecommendedWishListSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4">
      {Array.from({ length: WISH_CARD_SKELETON_COUNT }).map((_, index) => (
        <div key={index} className="flex w-42 flex-col overflow-hidden rounded-3xl">
          <ShimmerBar className="h-36.75 w-full rounded-none" />
          <div className="flex w-full flex-col gap-1 p-4">
            <ShimmerBar className="h-3.5 w-16" />
            <ShimmerBar className="h-4 w-20" />
          </div>
        </div>
      ))}
    </div>
  );
}
