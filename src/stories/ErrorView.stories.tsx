import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import ErrorView from "@/components/ErrorView";

const meta = {
  title: "Components/ErrorView",
  component: ErrorView,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    controls: { disable: true },
    docs: {
      description: {
        component: "조회에 실패한 화면. 다시 시도와 닫기 두 가지 행동을 안내한다.",
      },
      story: { inline: false, height: "720px" },
    },
  },
  args: {
    onRetry: () => {},
    onClose: () => {},
  },
  decorators: [
    Story => (
      <div className="flex min-h-dvh flex-col">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ErrorView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
