import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DayPicker, type ChevronProps } from "react-day-picker";
import { ko } from "react-day-picker/locale";
import { BIRTH_YEAR, getInitialDate, parseDateString, toDateString } from "@/utils/date/dateString";
import Asset from "@/components/Asset";
import IconLeft from "@/assets/icons/icon-left.svg?react";
import IconRight from "@/assets/icons/icon-right.svg?react";

type DatePickerPopoverProps = {
  variant: "birth" | "deadline";
  // "YYYY-MM-DD". 비어 있으면 오늘이 선택된 상태로 열린다
  value: string;
  // deadline에서 선택할 수 있는 가장 이른 날짜("YYYY-MM-DD"). 없으면 오늘
  minDate?: string;
  // deadline에서 선택할 수 있는 가장 늦은 날짜("YYYY-MM-DD"). 없으면 제한 없음
  maxDate?: string;
  // 달력의 접근성 이름. 없으면 variant에 맞는 기본 이름
  title?: string;
  onSelect: (date: string) => void;
  disabled?: boolean;
  // 트리거 아이콘 버튼에 전달된다
  triggerProps: {
    id?: string;
    "aria-labelledby"?: string;
    "aria-describedby"?: string;
  };
  children: ReactNode;
};

const CLASS_NAMES = {
  months: "relative",
  month_caption: "flex h-5 items-center justify-center",
  caption_label: "text-semantic-text-strong [font:var(--semantic-label-x-small)]",
  nav: "absolute inset-x-0 top-0 flex h-5 items-center justify-between",
  button_previous:
    "text-semantic-icon-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full aria-disabled:pointer-events-none aria-disabled:opacity-30",
  button_next:
    "text-semantic-icon-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full aria-disabled:pointer-events-none aria-disabled:opacity-30",
  month_grid: "mt-1 border-collapse",
  weekday: "text-semantic-text-quaternary size-5 text-center [font:var(--semantic-subtext-small)]",
  day: "p-0 text-center",
  day_button:
    "text-semantic-text-primary hover:bg-semantic-fill-neutral-weak flex size-5 cursor-pointer items-center justify-center rounded-full [font:var(--semantic-subtext-small)]",
  today: "[&>button]:underline",
  selected:
    "[&>button]:bg-semantic-fill-brand! [&>button]:text-semantic-text-on-fill! [&>button]:cursor-default",
  disabled: "[&>button]:text-semantic-text-quaternary [&>button]:pointer-events-none opacity-40",
  hidden: "invisible",
};

function Chevron({ orientation }: ChevronProps) {
  const Icon = orientation === "left" ? IconLeft : IconRight;
  return <Asset icon={<Icon aria-hidden />} size="xsmall" />;
}

export default function DatePickerPopover({
  variant,
  value,
  minDate,
  maxDate,
  title,
  onSelect,
  disabled,
  triggerProps,
  children,
}: DatePickerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    right: number;
    portalTarget: Element;
  } | null>(null);
  const containerRef = useRef<HTMLSpanElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isBirth = variant === "birth";

  // 포커스가 있던 달력이 사라지므로 연 버튼으로 돌려준다. 바깥을 눌러 닫을 때는 누른 곳에 포커스가 가므로 옮기지 않는다
  const closeToTrigger = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const updatePosition = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPosition({
        top: rect.bottom + 8,
        right: window.innerWidth - rect.right,
        portalTarget: containerRef.current?.closest("dialog") ?? document.body,
      });
    };
    updatePosition();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!containerRef.current?.contains(target) && !popoverRef.current?.contains(target))
        setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // 시트(<dialog>) 안에서 열리면 같은 Escape가 시트의 닫기 요청(cancel)으로도 가서 이탈 확인 창이 뜬다. 팝오버만 닫는다
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    // 시트 본문처럼 트리거를 감싼 스크롤 영역이 움직여도 따라가도록 캡처 단계에서 듣는다
    window.addEventListener("scroll", updatePosition, true);
    window.addEventListener("resize", updatePosition);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", updatePosition, true);
      window.removeEventListener("resize", updatePosition);
    };
  }, [open]);

  const earliest = (minDate && parseDateString(minDate)) || new Date();
  const latest = maxDate ? parseDateString(maxDate) : undefined;
  const picked = isBirth ? getInitialDate(value) : getInitialDate(value, earliest, latest);
  const selected = isBirth ? new Date(BIRTH_YEAR, picked.getMonth(), picked.getDate()) : picked;
  const disabledDates = isBirth
    ? []
    : [{ before: earliest }, ...(latest ? [{ after: latest }] : [])];

  const handleSelect = (date: Date) => {
    onSelect(toDateString(date));
    closeToTrigger();
  };

  return (
    <span ref={containerRef} className="size-6 shrink-0">
      {/* after 요소가 가장 가까운 relative 조상(SelectBox 박스) 전체를 클릭 영역으로 만든다 */}
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(prev => !prev)}
        className="size-full cursor-pointer after:absolute after:inset-0 disabled:cursor-not-allowed"
        {...triggerProps}>
        {children}
      </button>
      {open &&
        position &&
        // 바텀시트 본문의 overflow에 잘리지 않도록 포탈로 띄운다. 모달 <dialog>(top layer) 안이면 body로 보내면 dim 아래에 깔리므로 가장 가까운 dialog에 붙인다
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label={title ?? (isBirth ? "생일 선택" : "마감일 선택")}
            style={{ top: position.top, right: position.right }}
            className="bg-semantic-background-floated fixed z-50 w-fit rounded-xl p-2 shadow-[0_4px_16px_var(--color-semantic-shadow-default)]">
            <DayPicker
              mode="single"
              required
              autoFocus
              locale={ko}
              selected={selected}
              onSelect={handleSelect}
              classNames={CLASS_NAMES}
              components={{ Chevron }}
              defaultMonth={selected}
              disabled={disabledDates}
              {...(isBirth
                ? {
                    startMonth: new Date(BIRTH_YEAR, 0),
                    endMonth: new Date(BIRTH_YEAR, 11),
                    // 연도가 없는 값이라 BIRTH_YEAR 기준 요일은 실제와 달라 숨긴다
                    hideWeekdays: true,
                    formatters: { formatCaption: (month: Date) => `${month.getMonth() + 1}월` },
                  }
                : { startMonth: earliest, endMonth: latest })}
            />
          </div>,
          position.portalTarget,
        )}
    </span>
  );
}
