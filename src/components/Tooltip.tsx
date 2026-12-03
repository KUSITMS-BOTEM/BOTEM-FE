import { type ReactNode } from "react";
import { cn } from "@/utils/cn";
import TooltipTail from "@/assets/icons/multicolor/tooltip-tail.svg?react";

type TooltipDirection = "right" | "up" | "down";

type TooltipProps = {
  children: ReactNode;
  direction?: TooltipDirection;
  // direction="right"에서만 쓴다
  tone?: "light" | "dark";
  className?: string;
};

const BUBBLE_STYLE =
  "rounded-lg px-3 py-2 [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-x-small-weak)]";

// direction은 꼬리가 가리키는 방향이다. right면 대상의 왼쪽, up이면 아래, down이면 위에 놓는다
export default function Tooltip({
  children,
  direction = "right",
  tone = "light",
  className,
}: TooltipProps) {
  if (direction === "down") {
    return (
      <div className={cn("relative z-10", className)}>
        <p className="bg-semantic-fill-neutral text-semantic-text-on-fill rounded-lg px-3 py-2 [letter-spacing:var(--letter-spacing-default)] whitespace-nowrap [font:var(--semantic-label-x-small)]">
          {children}
        </p>
        <TooltipTail
          aria-hidden
          className="text-semantic-fill-neutral absolute top-[calc(100%-4px)] left-1/2 h-3 w-1.5 -translate-x-1/2 rotate-90"
        />
      </div>
    );
  }

  if (direction === "up") {
    return (
      <div className={cn("relative z-10", className)}>
        <p
          className={cn(
            BUBBLE_STYLE,
            "bg-semantic-icon-default text-semantic-text-on-fill whitespace-pre-line",
          )}>
          {children}
        </p>
        <TooltipTail
          aria-hidden
          className="text-semantic-icon-default absolute top-[-9px] right-[11px] h-3 w-1.5 -rotate-90"
        />
      </div>
    );
  }

  const isDark = tone === "dark";

  return (
    <div className={cn("relative z-10 flex items-center", className)}>
      <p
        className={cn(
          BUBBLE_STYLE,
          "whitespace-nowrap",
          isDark
            ? "bg-semantic-fill-neutral text-semantic-text-on-fill [font:var(--semantic-label-x-small)]"
            : "bg-semantic-border-inverted text-semantic-text-primary shadow-[0_4px_8px_0_var(--color-semantic-shadow-weak)]",
        )}>
        {children}
      </p>
      <TooltipTail
        aria-hidden
        className={cn(
          "h-3 w-1.5 shrink-0",
          isDark ? "text-semantic-fill-neutral" : "text-semantic-border-inverted",
        )}
      />
    </div>
  );
}
