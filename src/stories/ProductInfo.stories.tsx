import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import SampleProduct from "@/assets/images/samples/sample-product.png";
import { addDays } from "@/utils/funding/addDays";
import { getTodayDate } from "@/utils/funding/formatDeadline";
import ProductInfo from "@/widgets/funding/ProductInfo";

const meta = {
  title: "Widgets/Funding/ProductInfo",
  component: ProductInfo,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "상품 썸네일·이름·마감일을 한 줄로 보여준다. 글자색이 흰색 기본이라 색 있는 카드 위에 놓고, 밝은 배경에서는 `className`으로 색을 덮어쓴다. 폭은 부모를 따르고 긴 이름은 말줄임한다.",
      },
    },
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="bg-semantic-fill-brand w-80 rounded-[28px] p-3">
        <Story />
      </div>
    ),
  ],
  argTypes: {
    productImageUrl: { control: false },
    className: { control: false },
    deadline: { description: '"YYYY-MM-DD"' },
    locked: { description: "서프라이즈 펀딩이면 마감일 옆에 자물쇠를 보여준다" },
    caption: { description: "마감일 문구 대신 보여줄 둘째 줄" },
    optimizeImage: {
      control: false,
      description: "next/image 최적화 사용. 이미지로 저장하는 카드에서는 켜지 않는다",
    },
  },
  args: {
    productImageUrl: SampleProduct.src,
    productName: "소니 WH-1000XM5",
    deadline: addDays(getTodayDate(), 7),
  },
} satisfies Meta<typeof ProductInfo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Locked: Story = { args: { locked: true } };

export const Caption: Story = { args: { caption: "11월 1일 ~ 11월 15일" } };

export const LongName: Story = {
  args: { productName: "소니 WH-1000XM5 무선 노이즈 캔슬링 헤드폰 플래티넘 실버" },
};

// 자랑 카드처럼 밝은 배경에 놓을 때의 색 덮어쓰기
export const OnLightBackground: Story = {
  args: {
    className:
      "bg-semantic-fill-default text-semantic-text-strong [&_p:last-child]:text-semantic-text-secondary",
  },
};
