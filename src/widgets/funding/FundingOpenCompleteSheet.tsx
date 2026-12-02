"use client";

import { useEffect, useRef, useState } from "react";

import BottomCTA from "@/components/BottomCTA";
import Button from "@/components/Button";
import IconButton from "@/components/IconButton";
import OpenSheet from "@/components/OpenSheet";
import Title from "@/components/Title";
import ToastMessage from "@/components/ToastMessage";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import { usePreparedImageSave } from "@/hooks/usePreparedImageSave";
import type { FundingWish } from "@/types/funding/funding";
import { cn } from "@/utils/cn";
import FundingShareCard from "@/widgets/funding/FundingShareCard";
import IconShare from "@/assets/icons/icon-share.svg?react";

const SAVE_FAIL_TOAST_MS = 2000;
// 시트 이름(aria-label)이 보이는 제목과 달라지지 않게 한 곳에서 쓴다
const OPENED_TITLE = "펀딩이 시작됐어요!";

type FundingOpenCompleteSheetProps = {
  open: boolean;
  wish: FundingWish;
  info: { targetAmount: string; deadline: string };
  shareKey: string;
  onClose: () => void;
  className?: string;
} &
  // 친구 몰래 연 직후 안내
  (
    | { variant: "surprise"; recipientName: string }
    // 일반 펀딩을 연 직후 안내. 카드 제목은 호출부가 만든다
    | { variant: "opened"; cardTitle: string }
    // 펀딩 상세 더보기에서 공유 카드를 다시 받을 때. 카드 제목은 펀딩 제목으로 만든다
    | {
        variant: "funding";
        cardTitle: string;
        /** 카드에 보여줄 달성률(%) */
        progress?: number;
      }
  );

export default function FundingOpenCompleteSheet({
  open,
  wish,
  info,
  onClose,
  className,
  ...props
}: FundingOpenCompleteSheetProps) {
  const { data: profile } = useMyProfileQuery();
  // 열자마자 보여주는 안내(서프라이즈·일반)는 레이아웃이 같고, 다시 받기(funding)만 다르다
  const isStart = props.variant !== "funding";
  const cardTitle =
    props.variant === "surprise" ? `${props.recipientName}의\n생일 펀딩` : props.cardTitle;
  const cardRef = useRef<HTMLDivElement>(null);
  const openerName = profile?.name ?? "내";
  const saveImage = usePreparedImageSave(cardRef, `${cardTitle}-공유-카드.png`, {
    enabled: open,
    // 시트가 열린 채 재조회로 카드 값이 바뀌면 저장 이미지도 다시 만든다
    contentKey: JSON.stringify([
      openerName,
      wish.productImageUrl,
      wish.productName,
      info.targetAmount,
      info.deadline,
      props.variant === "funding" ? props.progress : null,
    ]),
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const failTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => () => clearTimeout(failTimerRef.current), []);

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      await saveImage();
    } catch {
      setSaveFailed(true);
      clearTimeout(failTimerRef.current);
      failTimerRef.current = setTimeout(() => setSaveFailed(false), SAVE_FAIL_TOAST_MS);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <OpenSheet
      open={open}
      title={isStart ? "" : "공유 카드 다시 받기"}
      ariaLabel={props.variant === "opened" ? OPENED_TITLE : "서프라이즈 시작"}
      closeType={isStart ? undefined : "close-left"}
      headerAction={
        !isStart && (
          <IconButton
            size="xlarge"
            icon={<IconShare />}
            aria-label="공유 카드 저장"
            disabled={isSaving}
            onClick={handleSave}
          />
        )
      }
      onClose={onClose}
      className={className}>
      {props.variant === "surprise" && (
        <Title
          title="서프라이즈가 시작됐어요!"
          description={`쉿! ${props.recipientName}님에겐 비밀! 위시 알림도 몰래 켰어요`}
        />
      )}
      {props.variant === "opened" && (
        <Title as="h2" title={OPENED_TITLE} description="친구들에게 공유해 볼까요?" />
      )}
      <div
        className={cn(
          "flex w-full flex-1 justify-center",
          isStart
            ? "items-center pb-[calc(7rem+env(safe-area-inset-bottom))]"
            : "items-start pt-2 pb-[env(safe-area-inset-bottom)]",
        )}>
        {/* 저장되는 이미지는 이 틀 그대로라 카드만 감싼다 */}
        <div ref={cardRef} role="group" aria-label="공유 카드" className="shrink-0">
          <FundingShareCard
            size={isStart ? "medium" : "large"}
            openerName={openerName}
            title={cardTitle}
            productImageUrl={wish.productImageUrl}
            productName={wish.productName}
            targetAmount={Number(info.targetAmount)}
            deadline={info.deadline}
            showBadge={!isStart}
            progress={props.variant === "funding" ? props.progress : undefined}
          />
        </div>
      </div>
      {isStart && (
        <BottomCTA direction="horizontal">
          <Button
            color="brand"
            size="xlarge"
            states={isSaving ? "loading" : "default"}
            onClick={handleSave}>
            공유하기
          </Button>
        </BottomCTA>
      )}
      <ToastMessage show={saveFailed} state={false} text="이미지를 저장하지 못했어요" />
    </OpenSheet>
  );
}
