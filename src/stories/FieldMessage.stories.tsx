import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import FieldMessage from "@/components/FieldMessage";

const meta = {
  title: "Components/FieldMessage",
  component: FieldMessage,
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
    state: { control: "inline-radio", options: ["default", "error", "success"] },
    children: { control: "text" },
  },
  args: {
    children: "Help Text",
  },
} satisfies Meta<typeof FieldMessage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Error: Story = {
  args: { state: "error", children: "입력값을 확인해주세요" },
};

export const Success: Story = {
  args: { state: "success", children: "사용할 수 있어요" },
};

export const LongText: Story = {
  args: {
    children: "안내 문구가 아주 길어지면 아이콘은 위에 고정된 채 글자만 다음 줄로 넘어갑니다.",
  },
};
