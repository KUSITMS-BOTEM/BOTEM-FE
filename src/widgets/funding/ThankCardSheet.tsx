"use client";

import { useState } from "react";

import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import OpenSheet from "@/components/OpenSheet";
import type { Color } from "@/constants/color";
import { useSendThankCardMutation } from "@/hooks/mutations/contribution/useSendThankCardMutation";
import { useUpdateThankCardMutation } from "@/hooks/mutations/contribution/useUpdateThankCardMutation";
import { useSentThankCardQuery } from "@/hooks/queries/contribution/useSentThankCardQuery";
import { ApiError } from "@/types/api";
import type { ThankCardPaperColor } from "@/types/contribution/contribution";
import ThankCardSentStep from "@/widgets/funding/ThankCardSentStep";
import ThankCardWriteStep from "@/widgets/funding/ThankCardWriteStep";
import ThankCardWriteStepSkeleton from "@/widgets/funding/skeleton/ThankCardWriteStepSkeleton";

type ThankCardSheetProps = {
  open: boolean;
  fundingId: number;
  contributionId: number;
  recipientName: string;
  // 이미 보낸 보탬이면 보낸 카드를 불러와 수정한다
  thankCardSent: boolean;
  onClose: () => void;
  // 입금이 확인되지 않은 보탬이라 카드를 보낼 수 없을 때, 안내 Dialog 확인 뒤 호출된다
  onDepositUnconfirmed: () => void;
};

const DEPOSIT_UNCONFIRMED_CODE = "FUNDING_049";

// 보내기에서 감사 카드를 전송(이미 보냈으면 수정)하고, 성공하면 완료 화면에서 카드 이미지를 공유한다
export default function ThankCardSheet({
  open,
  fundingId,
  contributionId,
  recipientName,
  thankCardSent,
  onClose,
  onDepositUnconfirmed,
}: ThankCardSheetProps) {
  const [color, setColor] = useState<Color>("orange");
  const [message, setMessage] = useState("");
  // 요청 중에도 입력을 바꿀 수 있어, 완료 화면은 보낸 시점의 값을 보여준다
  const [sentCard, setSentCard] = useState<{ color: Color; message: string } | null>(null);
  const [isDepositNoticeOpen, setIsDepositNoticeOpen] = useState(false);
  const send = useSendThankCardMutation();
  const update = useUpdateThankCardMutation();
  const isPending = send.isPending || update.isPending;
  const isSent = sentCard !== null;

  const sentQuery = useSentThankCardQuery(fundingId, contributionId, thankCardSent);
  // 불러온 카드로 입력을 한 번만 채운다. 이후 다시 조회돼도 고치던 내용을 덮지 않는다
  const [isPrefilled, setIsPrefilled] = useState(false);
  if (sentQuery.data && !isPrefilled) {
    setIsPrefilled(true);
    setColor(sentQuery.data.paperColor.toLowerCase() as Color);
    setMessage(sentQuery.data.message);
  }
  const isEditing = thankCardSent;

  // isPending은 다음 렌더에야 반영돼 더블클릭을 못 막으므로 클릭 즉시 잠근다. 실패 때만 푼다
  const [sending, setSending] = useState(false);

  const handleSend = () => {
    if (sending) return;
    setSending(true);
    const card = { color, message: message.trim() };
    const variables = {
      fundingId,
      contributionId,
      message: card.message,
      paperColor: card.color.toUpperCase() as ThankCardPaperColor,
    };
    const callbacks = {
      onSuccess: () => setSentCard(card),
      onError: (error: Error) => {
        setSending(false);
        if (error instanceof ApiError && error.code === DEPOSIT_UNCONFIRMED_CODE) {
          setIsDepositNoticeOpen(true);
        }
      },
    };
    if (isEditing) update.mutate(variables, callbacks);
    else send.mutate(variables, callbacks);
  };

  const renderWriteStep = () => {
    if (!isEditing || isPrefilled)
      return (
        <ThankCardWriteStep
          recipientName={recipientName}
          color={color}
          onColorChange={setColor}
          message={message}
          onMessageChange={setMessage}
          submitLabel={isEditing ? "수정하기" : "보내기"}
          isSending={sending || isPending}
          onSend={handleSend}
        />
      );
    // 재시도 중에도 isError가 유지돼, 다시 불러오는 동안은 스켈레톤으로 반응을 보여준다
    if (sentQuery.isError && !sentQuery.isFetching)
      return (
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">
            보낸 감사 카드를 불러오지 못했어요
          </p>
          <Button onClick={() => sentQuery.refetch()}>다시 시도</Button>
        </div>
      );
    return <ThankCardWriteStepSkeleton />;
  };

  return (
    <>
      <OpenSheet
        open={open}
        title={isSent ? "" : "감사 카드"}
        ariaLabel="감사 카드"
        onClose={onClose}>
        {sentCard ? (
          <ThankCardSentStep
            recipientName={recipientName}
            color={sentCard.color}
            message={sentCard.message}
            edited={isEditing}
          />
        ) : (
          renderWriteStep()
        )}
      </OpenSheet>
      <Dialog
        kind="alert"
        open={isDepositNoticeOpen}
        title="입금을 먼저 확인해주세요"
        onConfirm={() => {
          setIsDepositNoticeOpen(false);
          onDepositUnconfirmed();
        }}
      />
    </>
  );
}
