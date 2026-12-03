"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import BottomCTA from "@/components/BottomCTA";
import Button from "@/components/Button";
import Header from "@/components/Header";
import PageExitMotion from "@/components/effects/PageExitMotion";
import type { BankCode } from "@/constants/bank";
import { DEFAULT_ERROR_MESSAGE } from "@/constants/errorMessages";
import { usePageExit } from "@/hooks/usePageExit";
import { useCompleteOnboardingMutation } from "@/hooks/mutations/user/useCompleteOnboardingMutation";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { getSignupFlow } from "@/utils/auth/signupFlowStorage";
import { ACCOUNT_NUMBER_REGEX } from "@/utils/payout-account/parseClipboardAccount";
import PayoutAccountForm from "@/widgets/payout-account/PayoutAccountForm";
import IconLeft from "@/assets/icons/icon-left.svg?react";

export default function PayoutAccountContainer() {
  const router = useRouter();
  const { pageExit, exitPage } = usePageExit();
  const { mutate: completeOnboarding } = useCompleteOnboardingMutation();
  // 요청이 성공해도 홈으로 바뀌기 전까지 잠가 둔다. 실패 때만 푼다
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [accountNumber, setAccountNumber] = useState("");
  const [selectedBank, setSelectedBank] = useState<BankCode | null>(null);

  useEffect(() => {
    if (getSignupFlow()?.step !== "accountEntry") router.replace("/auth/profile-check");
  }, [router]);

  const handleStart = () => {
    const flow = getSignupFlow();
    if (!flow?.nickname) {
      useErrorDialogStore.getState().openErrorDialog(DEFAULT_ERROR_MESSAGE.message);
      router.replace("/");
      return;
    }
    if (!selectedBank) return;

    setIsSubmitting(true);
    completeOnboarding(
      {
        name: flow.nickname,
        birthday: flow.birthday,
        bank: selectedBank,
        accountNumber,
        profileImageUrl: flow.profileImageUrl,
      },
      { onError: () => setIsSubmitting(false) },
    );
  };

  return (
    <PageExitMotion exit={pageExit}>
      <Header
        title="회원가입"
        leftItem={{
          icon: <IconLeft />,
          ariaLabel: "뒤로 가기",
          onClick: () => exitPage("slide", () => router.push("/auth/profile-check")),
          disabled: isSubmitting,
        }}
      />
      <main className="px-5">
        <PayoutAccountForm
          accountNumber={accountNumber}
          bank={selectedBank}
          onAccountNumberChange={setAccountNumber}
          onBankChange={setSelectedBank}
        />
      </main>
      <BottomCTA>
        <Button
          color="neutral"
          variant="weak"
          size="xlarge"
          disabled={isSubmitting}
          onClick={() => router.push("/auth/profile-check")}>
          이전
        </Button>
        <Button
          color="brand"
          size="xlarge"
          disabled={!ACCOUNT_NUMBER_REGEX.test(accountNumber) || !selectedBank}
          states={isSubmitting ? "loading" : "default"}
          onClick={handleStart}>
          시작하기
        </Button>
      </BottomCTA>
    </PageExitMotion>
  );
}
