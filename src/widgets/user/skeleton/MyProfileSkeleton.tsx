import ShimmerBar from "@/components/skeleton/ShimmerBar";

const MENU_ROW_COUNT = 3;

export default function MyProfileSkeleton() {
  return (
    <div role="status" className="flex w-full flex-col gap-1">
      <span className="sr-only">내 프로필을 불러오는 중이에요</span>
      <div className="flex w-full justify-center">
        <ShimmerBar className="size-17 rounded-full" />
      </div>
      {Array.from({ length: MENU_ROW_COUNT }, (_, index) => (
        <div key={index} className="flex w-full items-center justify-between py-3">
          <ShimmerBar className="h-5.25 w-16" />
          <ShimmerBar className="h-4.5 w-20" />
        </div>
      ))}
      <ShimmerBar className="rounded-xx-large h-23 w-full" />
    </div>
  );
}
