import { useState } from "react";

import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import Button from "@/components/Button";
import PageExitMotion from "@/components/effects/PageExitMotion";
import { usePageExit } from "@/hooks/usePageExit";

type PageExitPreviewProps = {
  slideIn: boolean;
};

// 실제 화면에서는 onComplete에서 이동한다. 여기서는 이동하지 않아 usePageExit의 복구(1.5초)로 화면이 돌아온다
function PageExitPreview({ slideIn }: PageExitPreviewProps) {
  const { pageExit, exitPage } = usePageExit();
  const [mountKey, setMountKey] = useState(0);

  return (
    <div className="flex h-dvh flex-col">
      <PageExitMotion key={`${mountKey}-${slideIn}`} exit={pageExit} slideIn={slideIn}>
        <div className="bg-semantic-fill-neutral-weak flex flex-1 flex-col items-center justify-center gap-3">
          <Button onClick={() => exitPage("slide", () => {})}>밀어내며 나가기</Button>
          <Button onClick={() => exitPage("fade", () => {})}>흐려지며 나가기</Button>
          {slideIn && (
            // 퇴장 중에 다시 마운트하면 새 PageExitMotion이 남은 exit를 받아 들어오지 않는다
            <Button disabled={pageExit !== null} onClick={() => setMountKey(key => key + 1)}>
              다시 들어오기
            </Button>
          )}
        </div>
      </PageExitMotion>
    </div>
  );
}

const meta = {
  title: "Components/Effects/PageExitMotion",
  component: PageExitPreview,
  parameters: {
    layout: "fullscreen",
    docs: {
      // 퇴장 중에는 fixed로 바뀌므로 문서 화면을 덮지 않게 iframe에 그린다
      story: { inline: false, iframeHeight: 360 },
      description: {
        component:
          "페이지 퇴장·진입 모션 래퍼. App Router는 이동 즉시 페이지를 언마운트하므로, `usePageExit`의 `exit`를 받아 애니메이션이 끝난 뒤 `exit.onComplete`로 이동한다. `slide`는 오른쪽으로 밀려나고 `fade`는 흐려진다. `slideIn`이면 처음 그릴 때 오른쪽에서 들어온다. 퇴장 중에는 뷰포트 크기로 고정해 고정 헤더·하단 버튼도 함께 움직인다. 모션 줄이기 설정을 켜면 위치 이동이 생략된다.\n\n스토리에서는 페이지 이동이 없어 퇴장 1.5초 뒤 화면이 다시 나타난다.",
      },
    },
  },
  tags: ["autodocs"],
  argTypes: {
    slideIn: { control: "boolean", description: "진입할 때 오른쪽에서 밀려 들어온다" },
  },
  args: {
    slideIn: false,
  },
} satisfies Meta<typeof PageExitPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const SlideIn: Story = {
  args: { slideIn: true },
};
