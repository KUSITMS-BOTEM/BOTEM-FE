"use client";

import { useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";

import {
  MotionConfig,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "framer-motion";

import { useAudioPlayback } from "@/hooks/useAudioPlayback";
import type { LetterPaperProps } from "@/widgets/letter-paper/LetterPaper";
import PlayButton from "@/widgets/letter-paper/PlayButton";
import type { RollingPaperVoice } from "@/widgets/rolling-paper/toRollingPaperVoice";
import RollingPaperWheelCard from "@/widgets/rolling-paper/RollingPaperWheelCard";
import RollingPaperWheelProfile from "@/widgets/rolling-paper/RollingPaperWheelProfile";
import {
  ARRIVAL_CARD_ENTRANCES,
  CARD_LAYER_VARIANTS,
  PROFILE_LAYER_VARIANTS,
  VOICE_PLAYER_VARIANTS,
} from "@/widgets/rolling-paper/rollingPaperMotion";
import {
  PX_PER_STEP,
  WHEEL_ITEM_COUNT,
  clampProgress,
  toLetterIndex,
  toSnapTarget,
  toWheelOffset,
} from "@/widgets/rolling-paper/wheelGeometry";

const SNAP_SPRING = { type: "spring", stiffness: 260, damping: 30 } as const;
// 등장 모션이 가장 늦게 끝나는 카드(중앙)가 끝나면 드래그를 연다
const LAST_ENTERING_INDEX = 0;
// 위로 끌면 progress가 늘어나므로 아래/위 방향키를 다음/이전 카드로 맞춘다
const KEY_STEPS: Record<string, number> = { ArrowDown: 1, ArrowUp: -1 };
// 이 거리(px)를 넘게 움직여야 탭이 아닌 드래그로 본다
const DRAG_THRESHOLD = 6;

type DragState = { startY: number; startProgress: number; moved: boolean };

// 편지지와 프로필이 하나의 progress를 공유해 세로 드래그로 함께 회전한다
type RollingPaperWheelProps = {
  letters: LetterPaperProps[];
  // letters와 같은 순서. 음성이 없는 편지지는 null이라 확대해도 Voice Player가 나오지 않는다
  voices?: (RollingPaperVoice | null)[];
};

// 5개 미만은 순환 없이 양 끝에서 멈추고, 1개는 드래그해도 움직이지 않는다.
// 5개를 넘으면 슬롯 5개를 돌려 쓰며 편지 전체를 순환한다
export default function RollingPaperWheel({ letters, voices = [] }: RollingPaperWheelProps) {
  const itemCount = Math.min(letters.length, WHEEL_ITEM_COUNT);
  const items = Array.from({ length: itemCount }, (_, index) => index);
  const reduceMotion = useReducedMotion() ?? false;
  const progress = useMotionValue(0);
  // 가운데에 있는 편지 번호. 슬롯이 어느 편지를 그릴지 정한다
  const [center, setCenter] = useState(0);
  useMotionValueEvent(progress, "change", value => setCenter(Math.round(value)));
  const [ready, setReady] = useState(reduceMotion);
  // 확대되면 편지지가 커지고 프로필이 숨겨지며 Voice Player가 올라온다
  const [expanded, setExpanded] = useState(false);
  // 확대된 순간 가운데에 있던 편지지 번호. Voice Player가 이 편지지의 음성을 보여준다
  const [activeIndex, setActiveIndex] = useState(0);
  // 닫히는 모션 동안 내용이 비지 않도록 voice는 유지하고, 재생만 확대 중일 때로 한정한다
  const voice = voices[activeIndex] ?? null;
  const showVoicePlayer = expanded && voice !== null;
  const { isPlaying, toggle } = useAudioPlayback(showVoicePlayer ? voice.url : undefined);
  const dragRef = useRef<DragState | null>(null);
  // 터치는 드래그 뒤에도 click이 올 수 있어, 직전 제스처가 드래그였는지 기억해 카드 탭으로 오인하지 않게 한다
  const movedRef = useRef(false);
  const snapRef = useRef<AnimationPlaybackControls | null>(null);

  // 스냅이 진행 중이어도 지금 가운데 편지지로 휠을 확정해, 확대된 뒤 휠이 다른 카드로 계속 도는 일이 없게 한다
  const expand = () => {
    snapRef.current?.stop();
    const center = clampProgress(Math.round(progress.get()), itemCount);
    snapRef.current = animate(progress, center, SNAP_SPRING);
    // 5장 이상은 progress가 순환해 범위를 넘을 수 있어 편지지 번호로 접는다
    setActiveIndex(((center % letters.length) + letters.length) % letters.length);
    setExpanded(true);
  };
  const collapse = () => setExpanded(false);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    movedRef.current = false;
    if (!ready || expanded) return;
    snapRef.current?.stop();
    dragRef.current = { startY: event.clientY, startProgress: progress.get(), moved: false };
  };

  // 손가락을 따라가야 해서 아래로 끌면 progress는 줄어든다
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const distance = event.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.abs(distance) < DRAG_THRESHOLD) return;
      drag.moved = true;
      // 탭의 click이 카드에 닿도록 포인터 캡처는 드래그가 확정된 뒤에 건다
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    progress.set(clampProgress(drag.startProgress - distance / PX_PER_STEP, itemCount));
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    if (!drag) return;
    dragRef.current = null;
    movedRef.current = drag.moved;
    const velocity = progress.getVelocity();
    snapRef.current = animate(
      progress,
      clampProgress(toSnapTarget(progress.get(), velocity), itemCount),
      { ...SNAP_SPRING, velocity },
    );
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      // 재생 버튼에 포커스가 있으면 플레이어가 inert가 되며 포커스가 사라져, 먼저 휠로 옮긴다
      event.currentTarget.focus();
      collapse();
      return;
    }
    if (!ready) return;
    // 재생 버튼 같은 자식에서 올라온 Enter는 버튼의 기본 동작에 맡긴다
    if (event.key === "Enter" && event.target === event.currentTarget) {
      event.preventDefault();
      expand();
      return;
    }
    const step = KEY_STEPS[event.key];
    if (!step || expanded) return;
    event.preventDefault();
    snapRef.current?.stop();
    snapRef.current = animate(
      progress,
      clampProgress(Math.round(progress.get()) + step, itemCount),
      SNAP_SPRING,
    );
  };

  // 가운데 편지지를 탭하면 확대하고, 위·아래 편지지를 탭하면 그 편지지가 가운데로 오게 한다.
  // 확대된 뒤에도 가운데 편지지 탭은 닫히지 않게 전파를 막고, 확대 중 다른 편지지 탭은 전파시켜 닫는다
  const handleCardClick = (event: MouseEvent<HTMLDivElement>, index: number) => {
    if (movedRef.current) return;
    const offset = toWheelOffset(index, progress.get(), itemCount);
    if (Math.abs(offset) < 0.5) {
      event.stopPropagation();
      if (ready) expand();
      return;
    }
    if (expanded || !ready) return;
    event.stopPropagation();
    snapRef.current?.stop();
    snapRef.current = animate(
      progress,
      clampProgress(progress.get() + offset, itemCount),
      SNAP_SPRING,
    );
  };

  return (
    // 휠 전체가 방향키로 편지지를 넘기는 하나의 위젯이라 그룹에 포커스와 키 처리를 둔다
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      data-testid="rolling-paper-wheel"
      role="group"
      aria-label="롤링페이퍼 편지지 목록. 위아래 방향키로 이동"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      className="absolute inset-0 touch-none overflow-hidden select-none"
      onKeyDown={handleKeyDown}
      onClick={() => expanded && collapse()}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}>
      <MotionConfig reducedMotion="user">
        {/* 확대 기준점은 가운데 편지지 중심(휠 중심에서 왼쪽 30px) */}
        <motion.div
          data-testid="wheel-card-layer"
          className="absolute inset-0 origin-[calc(50%_-_30px)_50%]"
          variants={CARD_LAYER_VARIANTS}
          initial={false}
          animate={expanded ? "expanded" : "collapsed"}>
          {items.map(index => (
            <RollingPaperWheelCard
              key={`card-${index}`}
              letter={letters[toLetterIndex(index, center, itemCount, letters.length)]}
              index={index}
              count={itemCount}
              progress={progress}
              entrance={reduceMotion ? null : ARRIVAL_CARD_ENTRANCES[index]}
              onEntered={index === LAST_ENTERING_INDEX ? () => setReady(true) : undefined}
              onClick={event => handleCardClick(event, index)}
            />
          ))}
        </motion.div>
        <motion.div
          data-testid="wheel-profile-layer"
          className="pointer-events-none absolute inset-0"
          variants={PROFILE_LAYER_VARIANTS}
          initial={false}
          animate={expanded ? "hidden" : "visible"}>
          {items.map(index => (
            <RollingPaperWheelProfile
              key={`profile-${index}`}
              index={index}
              count={itemCount}
              progress={progress}
              animated={!reduceMotion}
            />
          ))}
        </motion.div>
        <motion.div
          data-testid="voice-player"
          aria-hidden={!showVoicePlayer}
          // 숨긴 동안 안의 재생 버튼이 Tab으로 잡히지 않게 한다
          inert={!showVoicePlayer}
          className="bg-semantic-fill-default/70 absolute inset-x-[17px] bottom-[86px] flex flex-col gap-5 rounded-[17px] px-4 pt-4 pb-3 shadow-[0px_4px_16px_0px_var(--color-semantic-shadow-weak)]"
          variants={VOICE_PLAYER_VARIANTS}
          initial={false}
          animate={showVoicePlayer ? "shown" : "hidden"}
          onClick={event => event.stopPropagation()}>
          {voice?.transcript && (
            <p className="text-semantic-text-strong [letter-spacing:var(--letter-spacing-default)] opacity-[0.37] [font:var(--semantic-label-small-strong)]">
              {voice.transcript}
            </p>
          )}
          {voice && (
            <div className="flex items-center justify-between">
              <p className="text-semantic-text-strong [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-x-small-weak)]">
                {voice.durationSeconds !== null && `${voice.durationSeconds}초 · `}
                {voice.senderName}님의 녹음
              </p>
              <PlayButton
                color={letters[activeIndex]?.color ?? "orange"}
                isPlaying={isPlaying}
                onClick={toggle}
              />
            </div>
          )}
        </motion.div>
      </MotionConfig>
    </div>
  );
}
