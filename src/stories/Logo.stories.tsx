import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Logo from "@/components/Logo";

const meta = {
  title: "Components/Logo",
  component: Logo,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    color: { control: "inline-radio", options: ["default", "gray"] },
    size: { control: "inline-radio", options: ["large", "medium"] },
    type: { control: "inline-radio", options: ["full", "symbol"] },
    className: { control: false },
  },
  args: {
    color: "default",
    size: "large",
    type: "full",
  },
} satisfies Meta<typeof Logo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Logo size="large" />
      <Logo size="medium" />
    </div>
  ),
};

export const Types: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-4">
      <Logo type="full" />
      <Logo type="symbol" />
    </div>
  ),
};

export const Gray: Story = {
  args: { color: "gray" },
};
