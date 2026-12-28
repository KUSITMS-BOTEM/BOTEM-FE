import { type PointerEvent, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import IconButton from "@/components/IconButton";
import IconClose from "@/assets/icons/icon-close.svg?react";
import IconLeft from "@/assets/icons/icon-left.svg?react";

type SheetHeaderProps = {
  title: string;
  titleId?: string;
  onClose: () => void;
  showHandle?: boolean;
  // close-left: 닫기(X) 아이콘을 뒤로 가기 자리(좌측)에 둔다
  closeType?: "close" | "back" | "close-left";
  type?: "title" | "handle";
  showHandleClose?: boolean;
  rightAction?: ReactNode;
  // 넘기면 헤더를 시트 끌기 손잡이로 쓴다
  onDragPointerDown?: (event: PointerEvent) => void;
  className?: string;
};

export default function SheetHeader({
  title,
  titleId,
  onClose,
  showHandle = true,
  closeType = "close",
  type = "title",
  showHandleClose = false,
  rightAction,
  onDragPointerDown,
  className,
}: SheetHeaderProps) {
  if (type === "handle") {
    return (
      <div
        onPointerDown={onDragPointerDown}
        className={cn(
          "from-semantic-background-default to-semantic-background-default/0 relative flex h-16 w-full shrink-0 flex-col items-center bg-gradient-to-b py-2 backdrop-blur-[2px]",
          onDragPointerDown && "touch-none",
          className,
        )}>
        <div className="bg-semantic-border-default h-1.5 w-[46px] shrink-0 rounded-full" />
        {showHandleClose && (
          <IconButton
            size="large"
            icon={<IconClose />}
            aria-label="닫기"
            onClick={onClose}
            className="absolute top-2 right-[11px]"
          />
        )}
      </div>
    );
  }

  return (
    <div
      onPointerDown={onDragPointerDown}
      className={cn(
        "from-semantic-background-default to-semantic-background-default/0 relative flex h-16 w-full shrink-0 flex-col items-center bg-gradient-to-b py-2 backdrop-blur-[2px]",
        showHandle ? "justify-between" : "justify-center",
        onDragPointerDown && "touch-none",
        className,
      )}>
      {showHandle && (
        <div className="bg-semantic-border-default h-1.5 w-[46px] shrink-0 rounded-full" />
      )}
      <div className="flex h-[42px] items-center justify-center">
        <p
          id={titleId}
          className="text-semantic-text-primary w-[246px] overflow-hidden text-center [letter-spacing:var(--letter-spacing-default)] text-ellipsis whitespace-nowrap [font:var(--semantic-label-medium-strong)]">
          {title}
        </p>
      </div>
      {rightAction && (
        // 닫기 버튼(right 11px + 36px)과 4px 간격. 뒤로 가기 모드에는 우측 닫기 버튼이 없어 우측 끝(20px)에 둔다
        <div
          className={cn(
            "absolute",
            closeType === "close" ? "top-2 right-[51px]" : "top-3 right-5",
          )}>
          {rightAction}
        </div>
      )}
      {closeType !== "close" ? (
        <IconButton
          size="xlarge"
          icon={closeType === "back" ? <IconLeft /> : <IconClose />}
          aria-label={closeType === "back" ? "뒤로 가기" : "닫기"}
          onClick={onClose}
          className="absolute top-3 left-2.5"
        />
      ) : (
        <IconButton
          size="large"
          icon={<IconClose />}
          aria-label="닫기"
          onClick={onClose}
          className="absolute top-2 right-[11px]"
        />
      )}
    </div>
  );
}
