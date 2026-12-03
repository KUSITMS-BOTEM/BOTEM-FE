"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import BottomCTA from "@/components/BottomCTA";
import Button from "@/components/Button";
import Header from "@/components/Header";
import LoadingAnimation from "@/components/LoadingAnimation";
import Title from "@/components/Title";
import PageExitMotion from "@/components/effects/PageExitMotion";
import HeroMotionLazy from "@/components/effects/hero-motion/HeroMotionLazy";
import { useCompleteGiftVerificationMutation } from "@/hooks/mutations/gift-verification/useCompleteGiftVerificationMutation";
import { useGiftVerificationTargetsQuery } from "@/hooks/queries/home/useGiftVerificationTargetsQuery";
import { usePageExit } from "@/hooks/usePageExit";
import FundingGiftVerifyView, {
  type GiftVerifySubmitValues,
} from "@/widgets/funding/FundingGiftVerifyView";
import GiftVerifyShareSheet from "@/widgets/funding/GiftVerifyShareSheet";
import IconClose from "@/assets/icons/icon-close.svg?react";

const HOME_PATH = "/home";

type FundingGiftVerifyContainerProps = {
  surprise?: boolean;
};

export default function FundingGiftVerifyContainer({
  surprise = false,
}: FundingGiftVerifyContainerProps) {
  const router = useRouter();
  const { pageExit, exitPage } = usePageExit();
  const { fundingId } = useParams<{ fundingId: string }>();
  const { data, isLoading, isError, refetch } = useGiftVerificationTargetsQuery();
  const { mutate, isPending, isSuccess } = useCompleteGiftVerificationMutation();
  const [isShared, setIsShared] = useState(false);
  // 인증에 성공해도 공유 시트가 덮기 전까지 잠가 둔다. 실패 때만 푼다
  const [isSubmitted, setIsSubmitted] = useState(false);
  const target = data?.targets.find(item => item.fundingId === Number(fundingId));
  const goHome = () => router.replace(HOME_PATH);

  const handleSubmit = ({ image, thankYouMessage }: GiftVerifySubmitValues) => {
    if (!target) return;
    setIsSubmitted(true);
    mutate(
      {
        giftVerificationId: target.giftVerificationId,
        image,
        thankYouMessage,
        replacementProductName: target.replacementProductName,
      },
      { onError: () => setIsSubmitted(false) },
    );
  };

  const renderContent = () => {
    // 인증을 마친 뒤라 인증 대상 목록에서 빠져 있으므로 목록 상태보다 먼저 본다
    if (isShared) {
      return (
        <>
          <div className="flex flex-1 flex-col gap-2 px-5">
            <Title type="a2z" title={"보태준 친구들에게\n선물 도착 인증을 보냈어요!"} />
            <div className="flex flex-1 items-center justify-center pb-40">
              <HeroMotionLazy />
            </div>
          </div>
          <BottomCTA>
            <Button color="brand" size="xlarge" onClick={() => exitPage("fade", goHome)}>
              완료하기
            </Button>
          </BottomCTA>
        </>
      );
    }
    if (isLoading) {
      return (
        <div role="status" className="flex flex-1 items-center justify-center">
          <LoadingAnimation size="large" />
          <span className="sr-only">인증할 선물을 불러오는 중이에요</span>
        </div>
      );
    }
    // 받아둔 목록이 있으면 백그라운드 재조회 실패로 작성 중인 사진·메시지를 날리지 않는다
    if (isError && !data) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">
            인증할 선물을 불러오지 못했어요
          </p>
          <Button onClick={() => refetch()}>다시 시도</Button>
        </div>
      );
    }
    // 이미 인증을 마쳤거나 인증 대상이 아닌 펀딩으로 들어온 경우
    if (!target) {
      return (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">
            인증할 선물이 없어요
          </p>
          <Button onClick={goHome}>홈으로 가기</Button>
        </div>
      );
    }
    return (
      <FundingGiftVerifyView
        productName={target.productName}
        replacementProductName={target.replacementProductName}
        productImageUrl={target.productImageUrl}
        isSubmitting={isSubmitted || isPending}
        onSubmit={handleSubmit}
      />
    );
  };

  return (
    <PageExitMotion exit={pageExit}>
      <main className="bg-semantic-background-default flex min-h-dvh flex-col">
        <Header
          title="선물 도착 인증"
          rightItems={[
            { icon: <IconClose />, ariaLabel: "닫기", onClick: () => exitPage("fade", goHome) },
          ]}
        />
        {renderContent()}
        {/* 인증은 이미 끝났으므로 시트를 닫으면 작성 화면으로 돌아가지 않고 친구들이 보게 될 인증 결과 화면으로 보낸다 */}
        <GiftVerifyShareSheet
          open={isSuccess && !isShared}
          fundingId={Number(fundingId)}
          surprise={surprise}
          onClose={shareKey => (shareKey ? router.replace(`/share/${shareKey}/gift`) : goHome())}
          onShared={() => setIsShared(true)}
        />
      </main>
    </PageExitMotion>
  );
}
