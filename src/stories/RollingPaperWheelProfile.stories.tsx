import { useEffect } from "react";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useMotionValue } from "framer-motion";

import RollingPaperWheelProfile from "@/widgets/rolling-paper/RollingPaperWheelProfile";

type WheelProfilePreviewProps = {
  count: number;
  progress: number;
  animated: boolean;
};

// MotionValue는 컨트롤로 넘길 수 없어, 숫자 컨트롤 값을 progress에 옮긴다
function WheelProfilePreview({ count, progress, animated }: WheelProfilePreviewProps) {
  const progressValue = useMotionValue(progress);
  useEffect(() => progressValue.set(progress), [progress, progressValue]);

  return (
    <div className="relative h-[480px] w-[360px] overflow-hidden">
      {Array.from({ length: count }, (_, index) => (
        <RollingPaperWheelProfile
          key={`${index}-${animated}`}
          index={index}
          count={count}
          progress={progressValue}
          animated={animated}
        />
      ))}
    </div>
  );
}

const meta = {
  title: "Widgets/RollingPaper/RollingPaperWheelProfile",
  component: WheelProfilePreview,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "휠의 편지지와 함께 도는 프로필 아이콘. 편지지와 같은 `progress`를 쓰되 반지름이 더 작은 원을 따라 움직인다. 프로필 이미지 데이터가 없어 `index` 순서로 주황·분홍·라임 임시 아이콘을 돌려 쓴다. `animated`면 위에서 내려오며 나타난다.\n\n아이콘 한 개만으로는 휠 위치가 보이지 않아, 스토리는 `count`개를 함께 놓고 `progress`를 컨트롤로 조절한다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    count: {
      control: { type: "range", min: 1, max: 5, step: 1 },
      description: "휠에 놓이는 프로필 수",
    },
    progress: {
      control: { type: "range", min: -2.5, max: 4.5, step: 0.1 },
      description: "가운데에 오는 프로필 번호",
    },
    animated: { control: "boolean", description: "등장 모션 재생 여부" },
  },
  args: {
    count: 5,
    progress: 0,
    animated: false,
  },
} satisfies Meta<typeof WheelProfilePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const ThreeProfiles: Story = {
  args: { count: 3 },
  parameters: { docs: { description: { story: "5개 미만은 순환하지 않아 위쪽이 비어 있다." } } },
};

export const Entering: Story = {
  args: { animated: true },
};
