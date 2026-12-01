import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import SampleProduct from "@/assets/images/samples/sample-product.png";
import Badge from "@/components/Badge";
import { addDays } from "@/utils/funding/addDays";
import { formatDeadlineShort, getTodayDate } from "@/utils/funding/formatDeadline";
import FundingBragCard from "@/widgets/funding/FundingBragCard";

const startDate = getTodayDate();
const deadline = addDays(startDate, 7);

const meta = {
  title: "Widgets/Funding/FundingBragCard",
  component: FundingBragCard,
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "보탠 내용을 자랑하는 카드. 펀딩 보태기 완료 화면과 서프라이즈 준비 완료 시트에서 쓰고, 화면에서 이미지로 저장한다. 기본은 `giverName`·`recipientName`으로 문구를 만들고, 다른 화면은 `title`·`ariaLabel`로 직접 정한다. 부모를 가득 채우므로 크기·흰 배경·둥근 모서리는 감싸는 쪽이 정한다.",
      },
    },
  },
  tags: ["autodocs"],
  decorators: [
    Story => (
      <div className="bg-semantic-background-lower p-8">
        <div className="bg-semantic-fill-default aspect-320/401 w-80 overflow-clip rounded-[32px]">
          <Story />
        </div>
      </div>
    ),
  ],
  argTypes: {
    productImageUrl: { control: false },
    badge: { control: false },
    deadline: { description: '"YYYY-MM-DD". D-day 배지와 마감일 문구에 쓴다' },
    reduceMotion: { description: "켜면 등장·반복 모션 없이 완성된 모습으로 그린다" },
  },
  args: {
    giverName: "민준",
    recipientName: "지유",
    productImageUrl: SampleProduct.src,
    productName: "소니 WH-1000XM5",
    deadline,
    reduceMotion: false,
  },
} satisfies Meta<typeof FundingBragCard>;

export default meta;
// props가 union이라 typeof meta로 추론하면 args가 never가 된다
type Story = StoryObj<typeof FundingBragCard>;

export const Default: Story = {};

export const ReducedMotion: Story = { args: { reduceMotion: true } };

// 서프라이즈 준비 완료 시트의 구성: 문구·배지·상품 둘째 줄을 바꾸고 프로필을 숨긴다
export const CustomCopy: Story = {
  args: {
    giverName: undefined,
    recipientName: undefined,
    title: "쉿!\n지유 선물 준비 완료!",
    ariaLabel: "지유님을 위한 선물 준비 완료",
    badge: <Badge color="brand" size="medium" label="92% 달성" className="rounded-full" />,
    productCaption: `${formatDeadlineShort(startDate)} ~ ${formatDeadlineShort(deadline)}`,
    showProfile: false,
  },
};
