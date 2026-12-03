"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import Dialog from "@/components/Dialog";
import OpenSheet from "@/components/OpenSheet";
import { useCreateFundingMutation } from "@/hooks/mutations/funding/useCreateFundingMutation";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import type { CreateFundingResponse, FundingWish } from "@/types/funding/funding";
import { cn } from "@/utils/cn";
import { toCreateFundingRequest } from "@/utils/funding/toCreateFundingRequest";
import FundingAccountStep, {
  type FundingAccountValues,
} from "@/widgets/funding/FundingAccountStep";
import FundingAmountStep, { type FundingAmountValues } from "@/widgets/funding/FundingAmountStep";
import FundingConfirmSheet from "@/widgets/funding/FundingConfirmSheet";
import FundingInfoStep, { type FundingInfoValues } from "@/widgets/funding/FundingInfoStep";
import FundingOpenCompleteSheet from "@/widgets/funding/FundingOpenCompleteSheet";
import FundingPreviewSheet from "@/widgets/funding/FundingPreviewSheet";
import FundingWishSelectStep from "@/widgets/funding/FundingWishSelectStep";

type FundingOpenSheetProps = {
  open: boolean;
  onClose: () => void;
  // 있으면 위시 선택 단계를 건너뛰고 이 상품으로 펀딩 정보부터 시작한다 (내 위시 상세에서 열 때)
  initialWish?: FundingWish;
  className?: string;
};

type Step = "amount" | "info" | "account";

const STEP_TITLE: Record<Step, string> = {
  amount: "금액 정보",
  info: "펀딩 정보",
  account: "계좌 정보",
};

export default function FundingOpenSheet({
  open,
  onClose,
  initialWish,
  className,
}: FundingOpenSheetProps) {
  const router = useRouter();
  const { mutateAsync: createFunding, isPending } = useCreateFundingMutation();
  const { data: profile } = useMyProfileQuery();
  const [previewOpen, setPreviewOpen] = useState(false);
  const [selectedWish, setSelectedWish] = useState<FundingWish | null>(initialWish ?? null);
  const [step, setStep] = useState<Step>("amount");
  // 펀딩 정보·계좌 단계는 처음 진입할 때 마운트해 등장 모션(계좌는 대표 계좌 조회도)이 그때 시작되게 한다
  const [infoVisited, setInfoVisited] = useState(false);
  const [accountVisited, setAccountVisited] = useState(false);
  // 각 단계에서 확정(다음·펀딩 열기)한 값. 확인 시트에 보여주고 수정 시트의 초기값이 된다
  const [amount, setAmount] = useState<FundingAmountValues | null>(null);
  const [info, setInfo] = useState<FundingInfoValues | null>(null);
  const [account, setAccount] = useState<FundingAccountValues | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // 개설에 성공하면 응답을 담아 완료 시트를 연다
  const [created, setCreated] = useState<CreateFundingResponse | null>(null);
  // 확인 시트를 연 채로 그 위에 띄우는 수정 시트
  const [editing, setEditing] = useState<Step | null>(null);
  const [leaveOpen, setLeaveOpen] = useState(false);
  // isPending은 비동기로 갱신돼 더블클릭을 못 막으므로 클릭 즉시 잠그는 1차 방어를 따로 둔다
  const [submitting, setSubmitting] = useState(false);
  // 확인 시트에서 수정한 값. 입력 단계(info·account)에는 반영하지 않고, 펀딩 열기 요청에만 쓰며 시트를 닫으면 버린다
  const [draftAmount, setDraftAmount] = useState<FundingAmountValues | null>(null);
  const [draftInfo, setDraftInfo] = useState<FundingInfoValues | null>(null);
  const [draftAccount, setDraftAccount] = useState<FundingAccountValues | null>(null);
  const confirmAmount = draftAmount ?? amount;
  const confirmInfo = draftInfo ?? info;
  const confirmAccount = draftAccount ?? account;

  // 시트를 닫으면 다음에 열 때 위시 선택(initialWish가 있으면 금액 정보)부터 다시 시작한다
  const handleClose = () => {
    setSelectedWish(initialWish ?? null);
    setStep("amount");
    setInfoVisited(false);
    setAccountVisited(false);
    setAmount(null);
    setInfo(null);
    setAccount(null);
    setConfirmOpen(false);
    setPreviewOpen(false);
    setCreated(null);
    setEditing(null);
    setDraftAmount(null);
    setDraftInfo(null);
    setDraftAccount(null);
    // 시트가 항상 마운트돼 있어, 성공 뒤에 풀지 않으면 다시 열었을 때 버튼이 잠긴 채 남는다
    setSubmitting(false);
    onClose();
  };

  const handleConfirmClose = () => {
    // 요청 중에 닫으면 취소한 줄 아는 사용자가 성공 뒤 갑자기 이동하게 된다
    if (submitting) return;
    setConfirmOpen(false);
    setDraftAmount(null);
    setDraftInfo(null);
    setDraftAccount(null);
  };

  // 입력 단계(위시를 골랐거나 initialWish로 시작)에서는 입력한 정보가 사라지므로 확인을 받고, 위시 선택 단계에서는 바로 닫는다
  const handleRequestClose = () => (selectedWish ? setLeaveOpen(true) : handleClose());

  const handleLeave = () => {
    setLeaveOpen(false);
    handleClose();
  };

  const handleAmountNext = (values: FundingAmountValues) => {
    setAmount(values);
    setInfoVisited(true);
    setStep("info");
  };

  const handleInfoNext = (values: FundingInfoValues) => {
    setInfo(values);
    setAccountVisited(true);
    setStep("account");
  };

  const handleConfirm = async () => {
    if (!selectedWish || !confirmAmount || !confirmInfo || !confirmAccount) return;
    setSubmitting(true);
    try {
      setCreated(
        await createFunding(
          toCreateFundingRequest(
            selectedWish.id,
            { ...confirmAmount, ...confirmInfo },
            confirmAccount,
          ),
        ),
      );
    } catch {
      // 에러 안내는 전역 MutationCache onError가 처리하므로 여기서는 재시도할 수 있게 잠금만 푼다
      setSubmitting(false);
    }
  };

  // 시트를 닫지 않고 이동만 한다. 이동이 끝나 이 화면이 언마운트될 때 함께 사라져 뒤 화면이 비치지 않는다
  const handleCompleteClose = () => {
    if (created) router.push(`/funding/${created.fundingId}`);
  };

  const handleAccountSubmit = (values: FundingAccountValues) => {
    setAccount(values);
    setConfirmOpen(true);
  };

  return (
    <>
      <OpenSheet
        open={open}
        title={selectedWish ? STEP_TITLE[step] : "펀딩 열기"}
        onClose={handleRequestClose}
        className={className}>
        {selectedWish ? (
          // 이전으로 돌아왔을 때 입력값·단계가 남도록 언마운트하지 않고 숨기기만 한다
          <>
            <div className={cn("w-full", step !== "amount" && "hidden")}>
              <FundingAmountStep
                basePrice={selectedWish.price}
                defaultValues={amount ?? undefined}
                onNext={handleAmountNext}
              />
            </div>
            {infoVisited && (
              <div className={cn("w-full", step !== "info" && "hidden")}>
                <FundingInfoStep
                  defaultValues={info ?? undefined}
                  onNext={handleInfoNext}
                  onPrev={() => setStep("amount")}
                />
              </div>
            )}
            {accountVisited && (
              <div className={cn("w-full", step !== "account" && "hidden")}>
                <FundingAccountStep
                  defaultValues={account ?? undefined}
                  onSubmit={handleAccountSubmit}
                  onPrev={() => setStep("info")}
                />
              </div>
            )}
          </>
        ) : (
          <FundingWishSelectStep onSelect={setSelectedWish} />
        )}
      </OpenSheet>
      <Dialog
        kind="confirm"
        open={leaveOpen}
        title="펀딩 만들기를 그만둘까요?"
        description="지금까지 입력한 내용은 저장되지 않아요."
        cancelLabel="계속 만들기"
        confirmLabel="그만두기"
        confirmColor="neutral"
        onCancel={() => setLeaveOpen(false)}
        onConfirm={handleLeave}
      />
      {selectedWish && confirmAmount && confirmInfo && confirmAccount && (
        <>
          <FundingConfirmSheet
            open={confirmOpen}
            wish={selectedWish}
            amount={confirmAmount}
            info={confirmInfo}
            account={confirmAccount}
            onClose={handleConfirmClose}
            submitting={submitting || isPending}
            onConfirm={handleConfirm}
            onPreview={() => setPreviewOpen(true)}
            onEditAmount={() => setEditing("amount")}
            onEditInfo={() => setEditing("info")}
            onEditAccount={() => setEditing("account")}
          />
          <FundingPreviewSheet
            open={previewOpen}
            wish={selectedWish}
            info={{ ...confirmAmount, ...confirmInfo }}
            title={profile?.name ? `${profile.name}의 펀딩` : "내 펀딩"}
            onClose={() => setPreviewOpen(false)}
            className={className}
          />
          <OpenSheet
            open={editing !== null}
            title={STEP_TITLE[editing ?? "info"]}
            onClose={() => setEditing(null)}
            className={className}>
            {editing === "amount" && (
              <FundingAmountStep
                basePrice={selectedWish.price}
                initialValues={confirmAmount}
                submitLabel="수정 완료"
                onNext={values => {
                  setDraftAmount(values);
                  setEditing(null);
                }}
              />
            )}
            {editing === "info" && (
              <FundingInfoStep
                initialValues={confirmInfo}
                submitLabel="수정 완료"
                onNext={values => {
                  setDraftInfo(values);
                  setEditing(null);
                }}
              />
            )}
            {editing === "account" && (
              <FundingAccountStep
                initialValues={confirmAccount}
                submitLabel="수정 완료"
                onSubmit={values => {
                  setDraftAccount(values);
                  setEditing(null);
                }}
              />
            )}
          </OpenSheet>
          {created && (
            <FundingOpenCompleteSheet
              open
              variant="opened"
              cardTitle={profile?.name ? `${profile.name}의\n펀딩` : "내 펀딩"}
              wish={selectedWish}
              info={{
                ...confirmAmount,
                ...confirmInfo,
                deadline: created.deadline ?? confirmInfo.deadline,
              }}
              shareKey={created.shareKey}
              onClose={handleCompleteClose}
              className={className}
            />
          )}
        </>
      )}
    </>
  );
}
