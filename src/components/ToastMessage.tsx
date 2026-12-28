"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { cn } from "@/utils/cn";
import Asset from "@/components/Asset";
import Button from "@/components/Button";
import { useToastShowCount } from "@/hooks/useToast";
import IconCheckCircleFill from "@/assets/icons/icon-checkcirclefill.svg?react";
import IconErrorCircleFill from "@/assets/icons/icon-errorcirclefill.svg?react";

type ToastMessageBaseProps = {
  show: boolean;
  text: string;
  state?: boolean;
  withIcon?: ReactNode;
  className?: string;
};

type ToastMessageProps = ToastMessageBaseProps &
  (
    | { showButton: true; buttonText: string; onButtonClick: () => void }
    | { showButton?: false; buttonText?: never; onButtonClick?: never }
  );

// motion-fallback: toast-swipe
const DISMISS_OFFSET_PX = 30;
const DISMISS_VELOCITY = 500;
const DRAG_RETURN = { bounceStiffness: 247, bounceDamping: 32 };
const toastVariants = {
  hidden: { opacity: 0, scale: 0.5, y: 8 },
  visible: { opacity: 1, scale: 1, y: 0 },
  // 밀어서 닫으면 민 방향(아래)으로 마저 나간다
  exit: (swiped: boolean) => (swiped ? { opacity: 0, y: 40 } : { opacity: 0, scale: 0.5, y: 8 }),
};

export function shouldDismissToast(offsetY: number, velocityY: number) {
  return offsetY > DISMISS_OFFSET_PX || velocityY > DISMISS_VELOCITY;
}

export default function ToastMessage({
  show,
  text,
  state,
  withIcon,
  showButton = false,
  buttonText,
  onButtonClick,
  className,
}: ToastMessageProps) {
  // 밀어서 닫은 문구를 기억한다. 토스트가 꺼지거나, 문구가 바뀌거나, 다시 띄우면 보여준다
  const showCount = useToastShowCount();
  const [dismissed, setDismissed] = useState<{ text: string; showCount: number } | null>(null);
  if (dismissed !== null && !show) setDismissed(null);
  const swiped = show && dismissed?.text === text && dismissed.showCount === showCount;

  const handleDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    if (shouldDismissToast(offset.y, velocity.y)) setDismissed({ text, showCount });
  };

  const icon =
    state === true ? (
      <IconCheckCircleFill aria-hidden />
    ) : state === false ? (
      <IconErrorCircleFill aria-hidden />
    ) : (
      withIcon
    );
  const iconColor =
    state === true
      ? "text-semantic-icon-success"
      : state === false
        ? "text-semantic-icon-danger"
        : "text-semantic-icon-default";

  return (
    <div role="status">
      <AnimatePresence custom={swiped}>
        {show && !swiped && (
          <motion.div
            variants={toastVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            transition={{ duration: 0.2, ease: "easeOut" }}
            // 버튼이 있는 토스트는 밀어서 닫으면 '실행 취소' 같은 동작을 다시 할 수 없어 끌지 않는다
            drag={showButton ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            dragTransition={DRAG_RETURN}
            onDragEnd={handleDragEnd}
            className={cn(
              "bg-semantic-fill-default/70 pointer-events-auto flex w-fit max-w-80 touch-none items-center gap-4 rounded-2xl px-5 py-4 shadow-[0px_4px_16px_0px_var(--color-semantic-shadow-default)] backdrop-blur-[10px]",
              className,
            )}>
            <div className={cn("flex min-w-0 flex-1 items-start", icon && "gap-2")}>
              {icon && (
                <span className="flex h-4 shrink-0 items-center">
                  <Asset icon={icon} size="small" className={iconColor} />
                </span>
              )}
              <p className="text-semantic-text-primary min-w-0 flex-1 [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-x-small)]">
                {text}
              </p>
            </div>
            {showButton && (
              <Button color="neutral" variant="stroke" size="small" onClick={onButtonClick}>
                {buttonText}
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
