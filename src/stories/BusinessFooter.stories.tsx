import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import BusinessFooter from "@/components/BusinessFooter";

const meta = {
  title: "Components/BusinessFooter",
  component: BusinessFooter,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="w-[320px] px-5">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BusinessFooter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
