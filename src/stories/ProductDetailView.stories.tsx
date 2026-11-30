import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";

import FundingLimitNotice from "@/components/FundingLimitNotice";
import ProductDetailView from "@/components/ProductDetailView";
import TextButton from "@/components/TextButton";
import { APP_MAX_WIDTH_CLASS } from "@/constants/layout";
import { cn } from "@/utils/cn";
import SampleProduct from "@/assets/images/samples/sample-product.png";
import IconDelete from "@/assets/icons/icon-delete.svg?react";

const meta = {
  title: "Components/ProductDetailView",
  component: ProductDetailView,
  parameters: {
    layout: "fullscreen",
  },
  tags: ["autodocs"],
  decorators: [
    // transform으로 containing block을 만들어 fixed 헤더·CTA가 뷰포트 대신 이 박스에 붙게 한다(autodocs 겹침 방지)
    Story => (
      <div className={cn("mx-auto w-full [transform:translateZ(0)]", APP_MAX_WIDTH_CLASS)}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    ctaColor: { control: "inline-radio", options: ["brand", "neutral"] },
    rightItems: { control: false },
    ctaUpper: { control: false },
    ctaLower: { control: false },
  },
  args: {
    productImageUrl: SampleProduct.src,
    productName: "{상품명}",
    price: 39000,
    sellerName: "{판매처}",
    ctaLabel: "위시에 담기",
    ctaColor: "neutral",
    onBack: fn(),
    onSellerClick: fn(),
    onCtaClick: fn(),
  },
} satisfies Meta<typeof ProductDetailView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const CtaPending: Story = {
  args: { ctaPending: true },
};

export const SellerDisabled: Story = {
  args: { sellerDisabled: true },
};

export const WithoutSeller: Story = {
  args: { sellerName: null },
};

export const WithoutImage: Story = {
  args: { productImageUrl: undefined },
};

export const LongProductName: Story = {
  args: {
    productName: "아주 긴 상품 이름이 들어가서 한 줄을 넘어가면 어떻게 보이는지 확인하는 상품",
    price: 1234567890,
  },
};

export const DeletableWish: Story = {
  args: {
    ctaLabel: "이 상품으로 펀딩 열기",
    ctaColor: "brand",
    rightItems: [{ icon: <IconDelete />, ariaLabel: "삭제", onClick: fn() }],
  },
};

export const FundingInProgress: Story = {
  args: {
    statusBadge: "펀딩 중",
    ctaLabel: "해당 상품 펀딩 보러가기",
    ctaColor: "brand",
    ctaHelperText: "펀딩 진행중인 위시 상품은 삭제할 수 없어요",
  },
};

export const FundingLimitReached: Story = {
  args: {
    ctaLabel: "이 상품으로 펀딩 열기",
    ctaColor: "brand",
    ctaDisabled: true,
    ctaUpper: <FundingLimitNotice />,
  },
};

export const CtaUpperAndLower: Story = {
  args: {
    ctaLabel: "쿠팡에서 선물 사러 가기",
    ctaColor: "brand",
    ctaUpper: (
      <p className="text-semantic-text-tertiary text-center [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-x-small-weak)]">
        24시간 안에 구매 후 인증해 주세요
      </p>
    ),
    ctaLower: <TextButton size="medium" label="기존 선물 보기" rightIcon onClick={fn()} />,
  },
};
