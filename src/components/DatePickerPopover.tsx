import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import dynamic from "next/dynamic";
import LazyLoadBoundary from "@/components/LazyLoadBoundary";
import { retryImport } from "@/utils/retryImport";

// react-day-picker는 달력을 열 때만 필요하다
const DatePickerCalendar = dynamic(
  () => retryImport(() => import("@/components/DatePickerCalendar")),
  { ssr: false },
);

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
  triggerProps: {
    id?: string;
    "aria-labelledby"?: string;
    "aria-describedby"?: string;
  };
  children: ReactNode;
};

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
    // 달력 로드 실패 안내(모달)가 열려 있으면 트리거가 inert라, 화면에서 먼저 치운 뒤 포커스를 준다
    flushSync(() => setOpen(false));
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
      flushSync(() => setOpen(false));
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

  const handleSelect = (date: string) => {
    onSelect(date);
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
            <LazyLoadBoundary open onClose={closeToTrigger}>
              <DatePickerCalendar
                variant={variant}
                value={value}
                minDate={minDate}
                maxDate={maxDate}
                onSelect={handleSelect}
              />
            </LazyLoadBoundary>
          </div>,
          position.portalTarget,
        )}
    </span>
  );
}
