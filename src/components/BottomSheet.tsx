"use client";

import { useId, useRef, type PointerEvent, type ReactNode } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useDragControls,
  useReducedMotion,
  type PanInfo,
  type Transition,
} from "framer-motion";
import { cn } from "@/utils/cn";
import { useSheetDialog } from "@/hooks/useSheetDialog";
import Button from "@/components/Button";
import SheetHeader from "@/components/SheetHeader";

type BottomSheetButtons = {
  leftLabel?: string;
  leftColor?: "neutral" | "brand";
  rightLabel: string;
  rightColor?: "brand" | "neutral";
  // 기본은 neutral이면 weak, 그 외 fill. 검정 채움 버튼이 필요할 때 neutral과 함께 fill로 지정한다
  rightVariant?: "fill" | "weak";
  onLeftClick?: () => void;
  onRightClick?: () => void;
  leftDisabled?: boolean;
  rightDisabled?: boolean;
  rightLoading?: boolean;
  upper?: ReactNode;
};

export type BottomSheetEnterTransition = { dim: Transition; sheet: Transition };

type BottomSheetProps = {
  open: boolean;
  title: string;
  height: "auto" | "max";
  headerType?: "title" | "handle";
  showHandleClose?: boolean;
  buttons?: BottomSheetButtons;
  showButtonFade?: boolean;
  toast?: ReactNode;
  enterTransition?: BottomSheetEnterTransition;
  onClose: () => void;
  children: ReactNode;
  className?: string;
};

// Figma Motion·바텀시트(P7) 디자인팀 노트: 진입 = 딤 450ms ease.standard, 50ms 지연 뒤 시트 spring bounce 0.25·550ms / 퇴장 = 딤·시트 동시 300ms ease.exit
const EASE_STANDARD = [0.2, 0, 0, 1] as const;
const EASE_EXIT = [0.3, 0, 1, 1] as const;
const DEFAULT_ENTER_TRANSITION: BottomSheetEnterTransition = {
  dim: { duration: 0.45, ease: EASE_STANDARD },
  sheet: { delay: 0.05, type: "spring", bounce: 0.25, duration: 0.55 },
};
// 시트 박스 자체를 24px 더 길게 만들고 그만큼 화면 아래로 내려(-bottom-6) 바운스 시 바닥에 틈이 보이지 않게 한다.
// Tailwind가 클래스명을 정적으로 스캔하므로 두 값을 완전한 리터럴 문자열로 각각 써야 한다(템플릿 리터럴 조립 금지).
// max는 풀스크린 취급 — safe-area만 피하고 상단까지 꽉 채우며, 상단 모서리도 둥글게 하지 않는다.
// -bottom-6(24px)만큼 내려가는 걸 상쇄하기 위해 높이에 24px을 더해 상단이 safe-area 바로 아래에 오게 한다.
// auto는 카드형이라 상단에 safe-area + 56px(높이 제한 32px + -bottom-6 오프셋 24px) 이상의 여백을 남기고 radius를 유지한다.
const SHEET_HEIGHT_MAX = "h-[calc(100dvh_-_env(safe-area-inset-top)_+_24px)]";
const SHEET_HEIGHT_AUTO =
  "rounded-t-xxx-large max-h-[calc(100dvh_-_env(safe-area-inset-top)_-_32px)]";

// motion-fallback: sheet-drag — 복귀 스프링은 진입 스프링(bounce 0.25·550ms)에 해당하는 물리값
const DRAG_RETURN = { bounceStiffness: 130, bounceDamping: 17 };

// 놓은 속도(px/s)까지 반영한 도착 위치가 시트 높이의 절반을 넘으면 닫는다
export function shouldDismissSheet(offsetY: number, velocityY: number, height: number) {
  return offsetY + velocityY * 0.5 > height / 2;
}

export default function BottomSheet({
  open,
  title,
  height,
  headerType = "title",
  showHandleClose,
  buttons,
  showButtonFade = true,
  toast,
  enterTransition = DEFAULT_ENTER_TRANSITION,
  onClose,
  children,
  className,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const visible = useSheetDialog(dialogRef, { open, onClose });
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  // 드래그 복귀에는 MotionConfig가 적용되지 않아, 동작 줄이기 설정이면 튕기지 않는 감쇠값(임계 감쇠)을 직접 준다
  const reduceMotion = useReducedMotion();
  // 손잡이가 보이는 시트만 끌어서 닫는다
  const draggable = headerType === "handle" || height === "auto";

  const startDrag = (event: PointerEvent) => {
    if ((event.target as Element).closest("button")) return;
    dragControls.start(event);
  };

  const handleDragEnd = (event: Event, { offset, velocity }: PanInfo) => {
    // 시스템이 취소한 드래그도 onDragEnd로 들어온다
    if (event.type === "pointercancel") return;
    const sheetHeight = sheetRef.current?.offsetHeight ?? 0;
    if (shouldDismissSheet(offset.y, velocity.y, sheetHeight)) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headerType === "title" ? titleId : undefined}
      aria-label={headerType === "handle" ? title : undefined}
      className="m-0 border-none bg-transparent p-0 outline-none backdrop:bg-transparent">
      <MotionConfig reducedMotion="user">
        <AnimatePresence onExitComplete={() => dialogRef.current?.close()}>
          {visible && (
            <>
              <motion.div
                key="dim"
                aria-hidden
                className="bg-semantic-background-dim fixed inset-0"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: enterTransition.dim }}
                exit={{ opacity: 0, transition: { duration: 0.3, ease: EASE_EXIT } }}
                onClick={onClose}
              />
              <motion.div
                key="sheet"
                ref={sheetRef}
                drag={draggable ? "y" : false}
                dragListener={false}
                dragControls={dragControls}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.1, bottom: 1 }}
                dragTransition={reduceMotion ? { ...DRAG_RETURN, bounceDamping: 23 } : DRAG_RETURN}
                onDragEnd={handleDragEnd}
                className={cn(
                  "bg-semantic-fill-default fixed inset-x-0 -bottom-6 mx-auto flex w-full flex-col overflow-clip",
                  "max-w-app",
                  height === "max" ? SHEET_HEIGHT_MAX : SHEET_HEIGHT_AUTO,
                  className,
                )}
                initial={{ y: "100%" }}
                animate={{ y: 0, transition: enterTransition.sheet }}
                exit={{ y: "100%", transition: { duration: 0.3, ease: EASE_EXIT } }}>
                <SheetHeader
                  title={title}
                  titleId={titleId}
                  onClose={onClose}
                  showHandle={height === "auto"}
                  type={headerType}
                  showHandleClose={showHandleClose}
                  onDragPointerDown={draggable ? startDrag : undefined}
                />
                <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 pt-1 pb-4">
                  {children}
                </div>
                <div className="relative flex w-full shrink-0 flex-col items-start">
                  {toast && (
                    // 토스트가 숨은 동안에도 live region을 위해 마운트돼 있어, 빈 래퍼가 아래 본문 탭을 가로채지 않게 한다
                    <div className="pointer-events-none absolute inset-x-0 bottom-full flex justify-center px-5 pb-3 *:pointer-events-auto">
                      {toast}
                    </div>
                  )}
                  {buttons && (
                    <>
                      {showButtonFade && (
                        <div className="from-semantic-background-default/0 to-semantic-background-default h-9 w-full bg-gradient-to-b" />
                      )}
                      <div className="bg-semantic-background-default flex w-full flex-col pb-5">
                        {buttons.upper && (
                          <div className="flex w-full justify-center px-6 pb-6">
                            {buttons.upper}
                          </div>
                        )}
                        <div className="flex w-full items-start justify-center gap-2 px-5">
                          {buttons.leftLabel && (
                            <Button
                              color={buttons.leftColor ?? "neutral"}
                              variant="weak"
                              size="xlarge"
                              className="flex-1"
                              disabled={buttons.leftDisabled}
                              onClick={buttons.onLeftClick}>
                              {buttons.leftLabel}
                            </Button>
                          )}
                          <Button
                            color={buttons.rightColor ?? "brand"}
                            variant={
                              buttons.rightVariant ??
                              (buttons.rightColor === "neutral" ? "weak" : "fill")
                            }
                            size="xlarge"
                            className="flex-1"
                            disabled={buttons.rightDisabled}
                            states={buttons.rightLoading ? "loading" : "default"}
                            onClick={buttons.onRightClick}>
                            {buttons.rightLabel}
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
                {/* -bottom-6 오프셋은 height와 무관하게 시트 하단을 뷰포트보다 24px 아래에 고정하므로, 버튼 영역이 가려지지 않도록 두 모드 모두에서 여백을 채워준다 */}
                <div aria-hidden className="bg-semantic-fill-default h-6 w-full shrink-0" />
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </MotionConfig>
    </dialog>
  );
}
