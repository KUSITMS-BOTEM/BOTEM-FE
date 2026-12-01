import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import ShimmerBar from "@/components/skeleton/ShimmerBar";

const meta = {
  title: "Components/Skeleton/ShimmerBar",
  component: ShimmerBar,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "로딩 스켈레톤의 공용 막대. 크기·모서리·배경색은 `className`으로 정하고(높이를 주지 않으면 보이지 않는다), 로딩 상태 안내(`aria-busy`·`aria-label`)는 감싸는 스켈레톤이 맡는다.",
      },
    },
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    className: { control: "text" },
  },
  args: {
    className: "h-4 w-full",
  },
} satisfies Meta<typeof ShimmerBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Circle: Story = { args: { className: "size-12 rounded-full" } };

export const Composed: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <ShimmerBar className="size-12 rounded-lg" />
      <div className="flex flex-1 flex-col gap-2">
        <ShimmerBar className="h-4 w-3/5" />
        <ShimmerBar className="h-3 w-2/5" />
      </div>
    </div>
  ),
};
