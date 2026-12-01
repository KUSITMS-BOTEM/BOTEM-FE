import { useEffect } from "react";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useMotionValue } from "framer-motion";

import RollingPaperWheelCard from "@/widgets/rolling-paper/RollingPaperWheelCard";
import { ARRIVAL_CARD_ENTRANCES } from "@/widgets/rolling-paper/rollingPaperMotion";

const COLORS = ["orange", "pink", "lime", "blue", "orange"] as const;
const NAMES = ["민지", "하린", "도윤", "서준", "지우"];

type WheelCardPreviewProps = {
  count: number;
  progress: number;
  entering: boolean;
};

// MotionValue는 컨트롤로 넘길 수 없어, 숫자 컨트롤 값을 progress에 옮긴다
function WheelCardPreview({ count, progress, entering }: WheelCardPreviewProps) {
  const progressValue = useMotionValue(progress);
  useEffect(() => progressValue.set(progress), [progress, progressValue]);

  return (
    <div className="relative h-[640px] w-[360px] overflow-hidden">
      {NAMES.slice(0, count).map((name, index) => (
        <RollingPaperWheelCard
          key={`${name}-${entering}`}
          letter={{
            color: COLORS[index],
            text: `${index + 1}번째 편지. 생일 축하해!`,
            senderName: name,
            hidePhotoSlot: true,
            hideEmptyIconSlots: true,
          }}
          index={index}
          count={count}
          progress={progressValue}
          entrance={entering ? ARRIVAL_CARD_ENTRANCES[index] : null}
        />
      ))}
    </div>
  );
}

const meta = {
  title: "Widgets/RollingPaper/RollingPaperWheelCard",
  component: WheelCardPreview,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "휠 위에 놓이는 편지지 카드 한 장. 공유 `progress`(가운데에 오는 번호, 실수)와 자기 `index`의 차이로 위치·기울기·크기·투명도·겹침 순서를 정한다. `count`가 5면 순환하고, 5 미만이면 순환하지 않는다. `entrance`가 있으면 그 위치에서 날아오는 등장 모션이 재생된다.\n\n카드 한 장만으로는 휠 위치가 보이지 않아, 스토리는 `count`장을 함께 놓고 `progress`를 컨트롤로 조절한다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    count: {
      control: { type: "range", min: 1, max: 5, step: 1 },
      description: "휠에 놓이는 카드 수",
    },
    progress: {
      control: { type: "range", min: -2.5, max: 4.5, step: 0.1 },
      description: "가운데에 오는 카드 번호",
    },
    entering: { control: "boolean", description: "`entrance`를 넘겨 등장 모션을 재생한다" },
  },
  args: {
    count: 5,
    progress: 0,
    entering: false,
  },
} satisfies Meta<typeof WheelCardPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const BetweenCards: Story = {
  args: { progress: 0.5 },
  parameters: { docs: { description: { story: "두 카드 사이를 지나는 중간 위치." } } },
};

export const ThreeCards: Story = {
  args: { count: 3 },
  parameters: { docs: { description: { story: "5장 미만은 순환하지 않아 위쪽이 비어 있다." } } },
};

export const Entering: Story = {
  args: { entering: true },
  parameters: { docs: { description: { story: "페이지에 들어올 때의 등장 모션." } } },
};
