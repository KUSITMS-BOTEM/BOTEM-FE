import { type ReactNode } from "react";
import { cn } from "@/utils/cn";
import LoadingAnimation from "@/components/LoadingAnimation";
import Satets from "@/components/Satets";
import { APP_MAX_WIDTH_CLASS } from "@/constants/layout";
import LogoKakao from "@/assets/icons/multicolor/logo-kakao.svg?react";

type DefaultButtonAreaProps = {
  type?: "default";
  children: ReactNode;
  direction?: "horizontal" | "vertical";
  onClick?: never;
  label?: never;
  isLoading?: never;
};

type KakaoButtonAreaProps = {
  type: "kakao";
  onClick: () => void;
  label?: string;
  isLoading?: boolean;
  children?: never;
  direction?: never;
};

type BottomCTAProps = (DefaultButtonAreaProps | KakaoButtonAreaProps) & {
  upper?: ReactNode;
  // 상단 그라데이션 위에 겹쳐 버튼을 가리키는 말풍선. upper와 달리 CTA 높이를 늘리지 않는다
  tooltip?: ReactNode;
  lower?: ReactNode;
  className?: string;
};

export default function BottomCTA({ upper, tooltip, lower, className, ...props }: BottomCTAProps) {
  const direction = props.type === "kakao" ? "horizontal" : (props.direction ?? "horizontal");

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto flex w-full flex-col",
        APP_MAX_WIDTH_CLASS,
        className,
      )}>
      <div
        aria-hidden
        className="to-semantic-background-default h-9 w-full bg-linear-to-b from-transparent"
      />
      {tooltip && <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">{tooltip}</div>}
      <div className="bg-semantic-background-default pointer-events-auto flex w-full flex-col pb-[calc(var(--padding-large)+env(safe-area-inset-bottom))]">
        {upper && <div className="flex justify-center px-6 pb-6">{upper}</div>}
        <div
          className={cn(
            "flex gap-2 px-5",
            direction === "horizontal" ? "*:min-w-24 *:flex-1" : "flex-col *:w-full",
          )}>
          {props.type === "kakao" ? (
            <button
              type="button"
              onClick={props.onClick}
              disabled={props.isLoading}
              aria-busy={props.isLoading}
              className="group relative inline-flex h-14 cursor-pointer items-center justify-center gap-[5px] rounded-full bg-[#fee500] px-6 [letter-spacing:var(--letter-spacing-default)] whitespace-nowrap text-black/80 transition-transform [font:var(--semantic-label-medium)] active:scale-95 disabled:pointer-events-none">
              <Satets color="black" className="rounded-full" />
              {props.isLoading ? (
                <span aria-hidden className="relative z-10">
                  <LoadingAnimation size="large" color="black" />
                </span>
              ) : (
                <span aria-hidden className="relative z-10 flex size-5 justify-center pt-1">
                  <LogoKakao />
                </span>
              )}
              {/* 로딩 중에도 접근 가능한 이름 유지를 위해 라벨은 시각적으로만 숨긴다 */}
              <span className={cn("relative z-10", props.isLoading && "sr-only")}>
                {props.label ?? "카카오로 이용하기"}
              </span>
            </button>
          ) : (
            props.children
          )}
        </div>
        {lower && <div className="flex justify-center px-6 pt-6">{lower}</div>}
      </div>
    </div>
  );
}
