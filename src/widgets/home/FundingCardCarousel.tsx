"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import { cn } from "@/utils/cn";
import FundingCard, { type FundingCardProps } from "@/widgets/home/FundingCard";
import PageIndicator from "@/widgets/home/PageIndicator";

export type FundingCardData = Omit<
  FundingCardProps,
  "className" | "animate" | "highPriorityImage"
> & {
  id: string | number;
};

type FundingCardCarouselProps = {
  cards: FundingCardData[];
  animateOnMount?: boolean;
  className?: string;
};

const SWIPE_OFFSET_PX = 50;
const SWIPE_VELOCITY = 500;
// 손을 떼지 않아도 이만큼 끌면 바로 넘어간다
const COMMIT_OFFSET_PX = 90;
// 양옆 카드의 중심이 가운데 카드 중심에서 떨어진 거리
const PEEK_OFFSET_PX = 145;

const CENTER_SLOT = {
  x: 0,
  scale: 1,
  opacity: 1,
  filter: "blur(0px)",
  transitionEnd: { filter: "none" },
};

// 바깥 한 장씩은 흐린 자리에 투명하게 미리 두어, 카드가 보이는 채로 생기거나 사라지지 않게 한다
const slotOf = (offset: number) =>
  offset === 0
    ? CENTER_SLOT
    : {
        x: Math.sign(offset) * PEEK_OFFSET_PX,
        scale: 0.6991,
        opacity: Math.abs(offset) === 1 ? 0.29 : 0,
        filter: "blur(8.377px)",
      };

const TWEEN = { duration: 0.4, ease: [0.2, 0, 0, 1] } as const;
// motion-fallback: card-velocity — duration 기반 스프링은 속도를 무시해, bounce 0.2·0.4초에 해당하는 물리값을 쓴다
const SPRING = { type: "spring", stiffness: 247, damping: 25 } as const;

const NAV_BUTTON_STYLE =
  "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:top-1/2 focus-visible:z-10 focus-visible:-translate-y-1/2 focus-visible:rounded-full focus-visible:bg-semantic-fill-default focus-visible:px-3 focus-visible:py-2 focus-visible:text-semantic-text-primary focus-visible:shadow-[0_4px_16px_0_var(--color-semantic-shadow-weak)] focus-visible:[font:var(--semantic-label-x-small)]";

export default function FundingCardCarousel({
  cards,
  animateOnMount = false,
  className,
}: FundingCardCarouselProps) {
  const [page, setPage] = useState<{ index: number; velocity?: number }>({ index: 0 });
  // 끌고 있는 동안만 값이 있고, 가운데 카드만 이 값을 따라간다
  const [dragX, setDragX] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const regionRef = useRef<HTMLDivElement>(null);
  const slidesRef = useRef<HTMLDivElement>(null);
  const draggedRef = useRef(false);
  const committedRef = useRef(false);
  const index = Math.min(page.index, cards.length - 1);
  const current = cards[index];
  const isCarousel = cards.length > 1;

  if (!current) return null;

  const canMove = (step: number) => index + step >= 0 && index + step < cards.length;

  const paginate = (step: number, velocity?: number) => {
    if (!canMove(step)) return;
    // 넘기면 이전 카드의 버튼이 사라진다. 그 버튼에 있던 포커스는 캐러셀로 옮겨 방향키가 이어지게 한다
    if (slidesRef.current?.contains(document.activeElement)) {
      regionRef.current?.focus({ preventScroll: true });
    }
    setPage({ index: index + step, velocity });
  };

  const moveTransition = reduceMotion
    ? { duration: 0 }
    : page.velocity === undefined
      ? TWEEN
      : SPRING;
  // 손가락 속도(px/s)는 가운데 카드의 x에만 넘긴다. 크기에 넘기면 카드가 몇 배로 부풀고, 제자리 카드는 흔들린다
  const centerX =
    moveTransition === SPRING ? { ...SPRING, velocity: page.velocity } : moveTransition;

  const handlePan = (_: unknown, { offset, velocity }: PanInfo) => {
    if (committedRef.current) return;
    const step = offset.x < 0 ? 1 : -1;
    // 양 끝에서는 더 넘길 카드가 없는 방향으로 움직이지 않는다
    if (!canMove(step)) return setDragX(0);
    if (Math.abs(offset.x) < COMMIT_OFFSET_PX) return setDragX(offset.x);
    committedRef.current = true;
    setDragX(null);
    paginate(step, velocity.x);
  };

  const handlePanEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    if (committedRef.current) return;
    setDragX(null);
    const step =
      offset.x < -SWIPE_OFFSET_PX || velocity.x < -SWIPE_VELOCITY
        ? 1
        : offset.x > SWIPE_OFFSET_PX || velocity.x > SWIPE_VELOCITY
          ? -1
          : 0;
    if (step !== 0 && canMove(step)) paginate(step, velocity.x);
    else setPage({ index, velocity: dragX ? velocity.x : undefined });
  };

  const handleClickCapture = (event: MouseEvent) => {
    if (!draggedRef.current) return;
    event.stopPropagation();
    event.preventDefault();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    paginate(event.key === "ArrowRight" ? 1 : -1);
  };

  return (
    // WAI-ARIA 캐러셀 패턴: 캐러셀 영역에 포커스를 두고 좌우 방향키로 카드를 넘긴다
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={regionRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="펀딩 카드"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={isCarousel ? 0 : undefined}
      onKeyDown={isCarousel ? handleKeyDown : undefined}
      className={cn("relative flex w-80 flex-col items-center gap-2", className)}>
      <div className="relative flex w-full">
        <motion.div
          ref={slidesRef}
          onPointerDownCapture={event => {
            // 두 번째 손가락이 닿아도 진행 중인 제스처의 잠금을 풀지 않는다
            if (!event.isPrimary) return;
            draggedRef.current = false;
            committedRef.current = false;
          }}
          onPanStart={isCarousel ? () => (draggedRef.current = true) : undefined}
          onPan={isCarousel ? handlePan : undefined}
          onPanEnd={isCarousel ? handlePanEnd : undefined}
          onClickCapture={handleClickCapture}
          className="grid w-full touch-pan-y select-none">
          {cards.map((card, cardIndex) => {
            const offset = cardIndex - index;
            if (Math.abs(offset) > 2) return null;
            const isCurrent = offset === 0;
            const isDragging = isCurrent && dragX !== null;
            return (
              <motion.div
                key={card.id}
                role={isCurrent ? "group" : undefined}
                aria-roledescription={isCurrent ? "slide" : undefined}
                aria-label={isCurrent ? `${cards.length}개 중 ${index + 1}번째` : undefined}
                aria-hidden={isCurrent ? undefined : true}
                initial={animateOnMount && isCurrent ? { x: 80, opacity: 0 } : false}
                animate={isDragging ? { ...CENTER_SLOT, x: dragX } : slotOf(offset)}
                transition={{
                  default: TWEEN,
                  x: isDragging ? { duration: 0 } : isCurrent ? centerX : moveTransition,
                  scale: moveTransition,
                }}
                className={cn(
                  "self-center [grid-area:1/1]",
                  isCurrent ? "z-1" : "pointer-events-none",
                )}>
                {/* 첫 화면에 처음 보이는 카드가 LCP라 그 카드만 사진을 우선 받는다 */}
                <FundingCard
                  {...card}
                  onClick={isCurrent ? card.onClick : undefined}
                  animate={isCurrent}
                  highPriorityImage={isCurrent && index === 0}
                />
              </motion.div>
            );
          })}
        </motion.div>
        {isCarousel && (
          <>
            <button
              type="button"
              onClick={() => paginate(-1)}
              aria-disabled={index === 0}
              className={cn(NAV_BUTTON_STYLE, "focus-visible:left-2")}>
              이전 카드
            </button>
            <button
              type="button"
              onClick={() => paginate(1)}
              aria-disabled={index === cards.length - 1}
              className={cn(NAV_BUTTON_STYLE, "focus-visible:right-2")}>
              다음 카드
            </button>
          </>
        )}
      </div>
      {isCarousel && <PageIndicator total={cards.length} current={index + 1} />}
    </div>
  );
}
