import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import HeroMotion from "@/components/effects/hero-motion/HeroMotion";

const meta = {
  title: "Components/Effects/HeroMotion",
  component: HeroMotion,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    className: { control: false },
  },
} satisfies Meta<typeof HeroMotion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
