"use client";

import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { cn } from "@/utils/cn";
import SheetHeader from "@/components/SheetHeader";
import { APP_MAX_WIDTH_CLASS } from "@/constants/layout";
import { SLIDE_TRANSITION } from "@/components/effects/PageExitMotion";

export type OpenSheetProps = {
  open: boolean;
  title: string;
  // title이 비어 화면에 제목이 없을 때 다이얼로그 이름으로 쓴다
  ariaLabel?: string;
  onClose: () => void;
  slideOutOnClose?: boolean;
  slideInOnOpen?: boolean;
  closeType?: ComponentProps<typeof SheetHeader>["closeType"];
  headerAction?: ReactNode;
  hideScrollbar?: boolean;
  // 헤더까지 포함한 시트 전체 위에 겹쳐 그린다
  overlay?: ReactNode;
  children: ReactNode;
  className?: string;
};

const NO_TRANSITION = { duration: 0 } as const;

export default function OpenSheet({
  open,
  title,
  ariaLabel,
  onClose,
  slideOutOnClose = false,
  slideInOnOpen = true,
  closeType,
  headerAction,
  hideScrollbar = false,
  overlay,
  children,
  className,
}: OpenSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [visible, setVisible] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // showModal()이 동기적으로 일으키는 스크롤을 호출 전 위치로 되돌린다(시트는 fixed라 스크롤과 무관).
      const scrollX = window.scrollX;
      const scrollY = window.scrollY;
      dialog.showModal();
      window.scrollTo(scrollX, scrollY);
      dialog.focus({ preventScroll: true });
    }
    setVisible(open);
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleCancel = (event: Event) => {
      // 내부 <input type="file">에서 파일 선택을 취소해도 cancel이 버블링돼 올라오므로, dialog 자신의 cancel(Esc)만 처리한다
      if (event.target !== dialog) return;
      event.preventDefault();
      onClose();
    };
    // 브라우저가 cancel을 막지 못하고 dialog를 강제로 닫는 경우 open prop과 DOM 상태를 동기화한다.
    const handleClose = () => {
      if (open) onClose();
    };
    dialog.addEventListener("cancel", handleCancel);
    dialog.addEventListener("close", handleClose);
    return () => {
      dialog.removeEventListener("cancel", handleCancel);
      dialog.removeEventListener("close", handleClose);
    };
  }, [open, onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : ariaLabel}
      className="m-0 border-none bg-transparent p-0 outline-none backdrop:bg-transparent">
      <MotionConfig reducedMotion="user">
        <AnimatePresence onExitComplete={() => dialogRef.current?.close()}>
          {visible && (
            <>
              {/* 앱 폭 컬럼 안에서만 슬라이드하도록 overflow를 잘라, 넓은 화면에서 시트가 컬럼 밖에 보이지 않게 한다 */}
              <motion.div
                key="clip"
                className={cn(
                  "fixed inset-x-0 top-[env(safe-area-inset-top)] bottom-0 mx-auto w-full overflow-clip",
                  APP_MAX_WIDTH_CLASS,
                )}>
                <motion.div
                  className={cn(
                    "bg-semantic-fill-default relative flex h-full w-full flex-col overflow-clip",
                    className,
                  )}
                  initial={slideInOnOpen ? { x: "100%" } : false}
                  animate={{ x: 0, transition: SLIDE_TRANSITION }}
                  exit={{
                    x: "100%",
                    transition: slideOutOnClose ? SLIDE_TRANSITION : NO_TRANSITION,
                  }}>
                  <SheetHeader
                    title={title}
                    titleId={titleId}
                    onClose={onClose}
                    showHandle={false}
                    closeType={closeType}
                    rightAction={headerAction}
                  />
                  <div
                    className={cn(
                      "flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 pt-1 pb-4",
                      hideScrollbar &&
                        "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
                    )}>
                    {children}
                  </div>
                  {overlay}
                </motion.div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </MotionConfig>
    </dialog>
  );
}
