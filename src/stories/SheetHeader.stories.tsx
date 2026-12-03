import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import SheetHeader from "@/components/SheetHeader";
import TextButton from "@/components/TextButton";

const meta = {
  title: "Components/SheetHeader",
  component: SheetHeader,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="w-[373px]">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    type: { control: "inline-radio", options: ["title", "handle"] },
    closeType: { control: "inline-radio", options: ["close", "back", "close-left"] },
    rightAction: { control: false },
  },
  args: {
    title: "타이틀 최대 한줄",
    onClose: () => {},
  },
} satisfies Meta<typeof SheetHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Back: Story = {
  args: { closeType: "back" },
};

export const CloseLeft: Story = {
  args: { closeType: "close-left" },
};

export const WithRightAction: Story = {
  args: { rightAction: <TextButton label="완료" rightIcon={false} /> },
};

export const WithoutHandle: Story = {
  args: { showHandle: false },
};

export const LongTitle: Story = {
  args: { title: "아주 긴 타이틀은 한 줄에서 말줄임 처리되는지 확인합니다" },
};

export const HandleOnly: Story = {
  args: { type: "handle" },
};

export const HandleWithClose: Story = {
  args: { type: "handle", showHandleClose: true },
};
