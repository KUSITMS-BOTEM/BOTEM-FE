"use client";

import { useId, useRef, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { cn } from "@/utils/cn";
import { useSheetDialog } from "@/hooks/useSheetDialog";
import SheetHeader from "@/components/SheetHeader";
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
  const visible = useSheetDialog(dialogRef, { open, onClose });
  const titleId = useId();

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
                  "max-w-app",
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
