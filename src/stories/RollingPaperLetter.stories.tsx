import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import IconSticker from "@/assets/icons/multicolor/letter-tool-sticker.svg?react";
import productImage from "@/assets/images/products/GIFT-1(lime).webp";
import RollingPaperLetter from "@/widgets/rolling-paper/RollingPaperLetter";
import { WHEEL_CARD_HEIGHT, WHEEL_CARD_WIDTH } from "@/widgets/rolling-paper/RollingPaperWheelCard";

const LETTER = {
  style: "vividSolid",
  color: "orange",
  text: "지유야 생일 축하해! 올해도 같이 많이 웃자",
  senderName: "민지",
  hidePhotoSlot: true,
  hideEmptyIconSlots: true,
} as const;

const meta = {
  title: "Widgets/RollingPaper/RollingPaperLetter",
  component: RollingPaperLetter,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "롤링페이퍼에서 쓰는 편지지 틀. 320px 고정 크기인 `LetterPaper`를 `width`에 맞춰 축소해 부모 틀의 가운데에 둔다. 사진·아이콘 슬롯은 `inert`라 누를 수 없고, 본문과 발신자는 접근성 트리에 남는다. 절대 위치로 놓이므로 부모에 `relative`와 크기가 필요하다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    letter: { control: "object", description: "`LetterPaper`에 그대로 넘기는 편지 내용" },
    width: {
      control: { type: "range", min: 120, max: 320, step: 1 },
      description: "편지지를 맞출 틀 너비(px). 320이면 원본 크기다",
    },
  },
  args: {
    letter: LETTER,
    width: WHEEL_CARD_WIDTH,
  },
  decorators: [
    (Story, { args }) => (
      <div
        className="relative"
        style={{
          width: args.width,
          height: (args.width * WHEEL_CARD_HEIGHT) / WHEEL_CARD_WIDTH,
        }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof RollingPaperLetter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  parameters: { docs: { description: { story: "휠 카드 너비(250.768px)로 축소한 모습." } } },
};

export const Small: Story = {
  args: { width: 160 },
};

export const WithPhotoAndStickers: Story = {
  args: {
    letter: {
      ...LETTER,
      style: "dotGrid",
      color: "pink",
      hidePhotoSlot: false,
      hasVoiceMessage: true,
      photoSrc: productImage.src,
      largeIcon: <IconSticker aria-hidden className="size-full" />,
      smallIcon: <IconSticker aria-hidden className="size-full" />,
    },
  },
  parameters: {
    docs: { description: { story: "사진·스티커·음성 배지가 모두 있는 편지지." } },
  },
};
