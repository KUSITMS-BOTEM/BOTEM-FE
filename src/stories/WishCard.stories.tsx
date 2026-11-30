import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import WishCard from "@/widgets/wish/WishCard";
import SampleProduct from "@/assets/images/samples/sample-product.png";

const meta = {
  title: "Widgets/Wish/WishCard",
  component: WishCard,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "위시 상품의 이미지·이름·가격을 보여주는 카드입니다. `funding`은 이미지 위에 `펀딩 중` 배지를, `button`은 더 큰 카드에 `펀딩 열기` 버튼을 보여줍니다. 첫 화면에 보이는 카드만 `eager`를 켜 이미지를 먼저 받습니다.",
      },
    },
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="bg-semantic-background-lower p-12">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    type: { control: "inline-radio", options: ["funding", "default", "button"] },
    productImageUrl: { control: false },
    onOpenFunding: { control: false },
    className: { control: false },
  },
  args: {
    type: "funding",
    productName: "{상품명}",
    price: 39000,
    productImageUrl: SampleProduct.src,
    onOpenFunding: fn(),
  },
} satisfies Meta<typeof WishCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Funding: Story = {};

export const Default: Story = {
  args: { type: "default" },
};

export const WithButton: Story = {
  args: { type: "button" },
};
