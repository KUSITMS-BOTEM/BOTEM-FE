import IconButton from "@/components/IconButton";
import SegmentControl, { type SegmentValue } from "@/widgets/home/SegmentControl";
import IconMenu from "@/assets/icons/icon-menu.svg?react";

type HomeHeaderProps = {
  segment: SegmentValue;
  onSegmentChange: (value: SegmentValue) => void;
  onMenuClick: () => void;
};

export default function HomeHeader({ segment, onSegmentChange, onMenuClick }: HomeHeaderProps) {
  return (
    <header className="flex w-full items-center justify-between px-5 py-3">
      {/* 화면에 제목 글자가 없어 스크린리더용 페이지 제목만 둔다 */}
      <h1 className="sr-only">보탬 홈</h1>
      <SegmentControl value={segment} onChange={onSegmentChange} />
      <IconButton
        size="large"
        variant="stroke"
        icon={<IconMenu />}
        aria-label="메뉴 열기"
        onClick={onMenuClick}
      />
    </header>
  );
}
