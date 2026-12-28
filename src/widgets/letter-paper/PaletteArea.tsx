import { cn } from "@/utils/cn";
import IconButton from "@/components/IconButton";
import {
  LETTER_ACCENT_BG_CLASS,
  LETTER_PALETTE_RING_BORDER_CLASS,
  type Color,
} from "@/constants/color";
import IconPlus from "@/assets/icons/icon-plus.svg?react";
import TooltipTail from "@/assets/icons/multicolor/tooltip-tail.svg?react";

type PaletteAreaProps = {
  color: Color;
  onColorChange?: (color: Color) => void;
  onAddClick?: () => void;
  tooltip?: boolean;
  // false면 플러스 버튼과 그 위 툴팁을 숨긴다(감사 카드처럼 편지 꾸미기가 없는 화면)
  showAddButton?: boolean;
  className?: string;
};

const PALETTE_COLORS: { color: Color; label: string }[] = [
  { color: "orange", label: "주황" },
  { color: "lime", label: "라임" },
  { color: "pink", label: "핑크" },
  { color: "blue", label: "파랑" },
];

export default function PaletteArea({
  color,
  onColorChange,
  onAddClick,
  tooltip = true,
  showAddButton = true,
  className,
}: PaletteAreaProps) {
  return (
    <div className={cn("relative flex w-full flex-col px-5 pt-1 pb-5", className)}>
      <div className="flex w-full items-center justify-between">
        <div role="group" aria-label="편지지 색상" className="flex items-center gap-3">
          {PALETTE_COLORS.map(item => {
            const isSelected = item.color === color;
            return (
              <button
                key={item.color}
                type="button"
                aria-pressed={isSelected}
                aria-label={item.label}
                onClick={() => onColorChange?.(item.color)}
                className={cn(
                  "relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-transform active:scale-95",
                  "before:absolute before:-inset-2 before:content-['']",
                  isSelected && "border-[1.5px]",
                  isSelected && LETTER_PALETTE_RING_BORDER_CLASS[item.color],
                )}>
                <span className={cn("size-4 rounded-full", LETTER_ACCENT_BG_CLASS[item.color])} />
              </button>
            );
          })}
        </div>
        {showAddButton && (
          <IconButton
            size="xlarge"
            aria-label="나만의 편지 만들기"
            icon={<IconPlus aria-hidden />}
            onClick={onAddClick}
            className="bg-semantic-fill-default/70 shadow-[0_4px_16px_var(--color-semantic-shadow-weak)] backdrop-blur-[3.57px]"
          />
        )}
      </div>
      {showAddButton && tooltip && (
        <div
          role="tooltip"
          className="bg-semantic-fill-neutral text-semantic-text-on-fill absolute right-7 bottom-full rounded-lg px-3 py-2 whitespace-nowrap [font:var(--semantic-label-x-small)]">
          나만의 편지를 만들어 볼까요?
          <TooltipTail
            aria-hidden
            className="text-semantic-fill-neutral absolute top-[29px] right-[11px] rotate-90"
          />
        </div>
      )}
    </div>
  );
}
