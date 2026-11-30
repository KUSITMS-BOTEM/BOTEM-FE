import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import LoadingAnimation from "@/components/LoadingAnimation";

const meta = {
  title: "Components/LoadingAnimation",
  component: LoadingAnimation,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    size: { control: "inline-radio", options: ["large", "small"] },
    color: { control: "inline-radio", options: ["black", "white", "brand", "danger"] },
  },
} satisfies Meta<typeof LoadingAnimation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: { size: "small" },
};

export const Brand: Story = {
  args: { color: "brand" },
};

export const Danger: Story = {
  args: { color: "danger" },
};

export const White: Story = {
  args: { color: "white" },
  decorators: [
    Story => (
      <div className="bg-semantic-fill-neutral rounded-xl p-6">
        <Story />
      </div>
    ),
  ],
};
