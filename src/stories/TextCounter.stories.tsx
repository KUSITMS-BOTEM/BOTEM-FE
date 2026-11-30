import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import TextCounter from "@/components/TextCounter";

const meta = {
  title: "Components/TextCounter",
  component: TextCounter,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  args: {
    length: 3,
    maxLength: 10,
  },
} satisfies Meta<typeof TextCounter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Full: Story = {
  args: { length: 10 },
};

export const Error: Story = {
  args: { length: 11, error: true },
};
