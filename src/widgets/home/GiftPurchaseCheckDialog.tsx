"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import Dialog from "@/components/Dialog";
import { useChooseGiftMutation } from "@/hooks/mutations/funding/useChooseGiftMutation";
import { giftVerificationTargetsQueryKey } from "@/hooks/queries/home/useGiftVerificationTargetsQuery";
import { withObjectParticle } from "@/utils/withSubjectParticle";

type GiftPurchaseCheckDialogProps = {
  fundingId: number;
  productName: string;
  // 서프라이즈는 개설자가 아닌 받는 사람이 인증해, 결과·인증 화면 경로가 생일 펀딩과 다르다
  isSurprise?: boolean;
  onClose: () => void;
};

// 공개 후 선물 인증 전 카드에서 연다. 열려 있는 동안만 마운트해 해당 펀딩으로 선물 선택을 요청한다
export default function GiftPurchaseCheckDialog({
  fundingId,
  productName,
  isSurprise = false,
  onClose,
}: GiftPurchaseCheckDialogProps) {
  const router = useRouter();
  const basePath = isSurprise ? `/surprised/${fundingId}` : `/funding/${fundingId}`;
  const queryClient = useQueryClient();
  const { mutate: chooseGift, isPending } = useChooseGiftMutation(fundingId);
  // isPending은 다음 렌더에야 반영돼 연타를 못 막으므로 클릭 즉시 잠근다. 실패 때만 푼다
  const [submitting, setSubmitting] = useState(false);

  // 인증 대상은 선물 선택(쿠팡 이동)에서 생기므로, 결과 화면을 거치지 않고 왔다면 여기서 먼저 만든다
  const handleConfirm = () => {
    if (submitting) return;
    setSubmitting(true);
    chooseGift(undefined, {
      onSuccess: () => {
        // 이전에 받아 둔 목록엔 새 인증 대상이 없어, 남겨 두면 인증 화면이 '인증할 선물이 없어요'를 잠깐 보여준다
        queryClient.removeQueries({ queryKey: giftVerificationTargetsQueryKey, exact: true });
        router.push(`${basePath}/verify`);
      },
      onError: () => setSubmitting(false),
    });
  };

  const handleDismiss = () => {
    // 요청 중에 닫으면 취소한 줄 아는 사용자가 성공 뒤 갑자기 이동하게 된다
    if (submitting) return;
    onClose();
  };

  return (
    <Dialog
      kind="confirm"
      open
      title={`${withObjectParticle(productName)}\n구매했나요?`}
      confirmColor="neutral"
      isPending={isPending || submitting}
      onConfirm={handleConfirm}
      onCancel={() => router.push(`${basePath}/result`)}
      onDismiss={handleDismiss}
    />
  );
}
