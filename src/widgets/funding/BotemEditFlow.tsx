"use client";

import { useState } from "react";

import Dialog from "@/components/Dialog";
import { useUpdateMyContributionMutation } from "@/hooks/mutations/contribution/useUpdateMyContributionMutation";
import type { MyContributionResponse } from "@/types/contribution/contribution";
import { toLetterValues } from "@/utils/contribution/toLetterValues";
import { toMessageContributionRequest } from "@/utils/contribution/toMessageContributionRequest";
import type { LetterWriteValues } from "@/types/contribution/letter";
import LetterWriteSheet from "@/widgets/letter-paper/LetterWriteSheet";

// 내 보탬 수정 플로우: 편지 수정 시트 → 수정 완료 안내 Dialog를 순서대로 연결한다
type BotemEditFlowProps = {
  open: boolean;
  recipientName: string;
  shareKey: string;
  // 수정할 내 보탬. 없으면 편지 시트를 열 수 없다
  contribution?: MyContributionResponse;
  memberName?: string;
  onClose: () => void;
};

export default function BotemEditFlow({
  open,
  recipientName,
  shareKey,
  contribution,
  memberName,
  onClose,
}: BotemEditFlowProps) {
  const [isSavedOpen, setIsSavedOpen] = useState(false);
  // 저장한 값을 다음 수정 세션의 기준으로 삼고, 확인 때 key를 올려 시트를 그 값으로 다시 마운트한다
  // 다른 보탬으로 바뀌면 이전 보탬의 편지를 쓰지 않도록 contributionId와 함께 기억한다
  const [saved, setSaved] = useState<{ contributionId: number; values: LetterWriteValues } | null>(
    null,
  );
  const [letterKey, setLetterKey] = useState(0);
  const updateMy = useUpdateMyContributionMutation(shareKey);
  // 저장에 성공해도 완료 안내를 확인하기 전까지 잠가 둔다. 실패하거나 안내를 닫을 때 푼다
  const [isSaving, setIsSaving] = useState(false);
  const savedLetter = saved?.contributionId === contribution?.contributionId ? saved?.values : null;
  const initialLetter = savedLetter ?? (contribution && toLetterValues(contribution));

  const save = (values: LetterWriteValues) => {
    if (!contribution) return;
    setIsSaving(true);
    const onError = () => setIsSaving(false);
    const onSuccess = () => {
      setSaved({ contributionId: contribution.contributionId, values });
      setIsSavedOpen(true);
    };
    // 수정 API는 이름·메시지·편지지만 받는다. 스티커·사진·음성은 보내지 않는다
    const { message, paperTemplateCode } = toMessageContributionRequest(values, { requestKey: "" });
    updateMy.mutate(
      {
        contributionId: contribution.contributionId,
        body: {
          participantName: contribution.participantName,
          message: message ?? "",
          paperTemplateCode,
        },
      },
      { onSuccess, onError },
    );
  };

  return (
    <>
      {initialLetter && (
        <LetterWriteSheet
          key={`${letterKey}-${contribution?.contributionId}`}
          open={open}
          recipientName={recipientName}
          memberName={memberName}
          initialValues={initialLetter}
          isSavePending={isSaving}
          onClose={onClose}
          onSave={save}
        />
      )}
      <Dialog
        kind="alert"
        open={isSavedOpen}
        title="보탬을 수정했어요"
        onConfirm={() => {
          setIsSavedOpen(false);
          setIsSaving(false);
          setLetterKey(key => key + 1);
          onClose();
        }}
      />
    </>
  );
}
