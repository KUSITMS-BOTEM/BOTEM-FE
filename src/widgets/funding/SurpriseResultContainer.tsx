"use client";

import { useReducedMotion } from "framer-motion";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";

import ErrorView from "@/components/ErrorView";
import { useChooseGiftMutation } from "@/hooks/mutations/funding/useChooseGiftMutation";
import {
  SURPRISE_UNAVAILABLE_CODES,
  useSurpriseRevealQuery,
} from "@/hooks/queries/funding/useSurpriseRevealQuery";
import { useGiftChangeStore } from "@/store/giftChangeStore";
import { ApiError } from "@/types/api";
import { openPendingTab } from "@/utils/openPendingTab";
import FundingLockedView from "@/widgets/funding/FundingLockedView";
import SurpriseResultView from "@/widgets/funding/SurpriseResultView";
import SurpriseResultViewSkeleton from "@/widgets/funding/skeleton/SurpriseResultViewSkeleton";

// 공개 전에는 존재 여부를 숨기려고 서버가 404로 주는 코드
const SURPRISE_LOCKED = "FUNDING_016";

type SurpriseResultContainerProps = {
  fundingId: string;
};

export default function SurpriseResultContainer({ fundingId }: SurpriseResultContainerProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion() ?? false;
  const { data, error, isError, isSuccess, refetch } = useSurpriseRevealQuery(Number(fundingId));
  const chooseGiftMutation = useChooseGiftMutation(Number(fundingId));
  // isPending은 다음 렌더에야 반영돼 연타를 못 막으므로 클릭 즉시 잠근다. 새 탭으로 사고 돌아와 다시 누를 수 있게 요청이 끝나면 푼다
  const [isBuying, setIsBuying] = useState(false);
  // 선물 확인을 떠나면 다른 선물 고르기에서 기억해 둔 기존 선물도 더는 필요 없다
  const goHome = () => {
    useGiftChangeStore.getState().clear();
    router.replace("/home");
  };
  // 쿠팡으로 가는 순간 선물을 정해야 선물 인증 대기로 바뀐다.
  // 응답 전에 화면을 떠나도 열어 둔 탭이 빈 채로 남지 않게 mutateAsync로 처리한다
  const handleBuy = async () => {
    setIsBuying(true);
    const tab = openPendingTab();
    try {
      const choice = await chooseGiftMutation.mutateAsync();
      tab.navigate(choice?.productUrl);
    } catch {
      tab.close();
    }
    setIsBuying(false);
  };

  if (data)
    return (
      <SurpriseResultView
        surprise={data}
        reduceMotion={reduceMotion}
        onClose={goHome}
        onBuy={handleBuy}
        buyPending={isBuying || chooseGiftMutation.isPending}
        onChangeGift={() => router.push(`/surprised/${fundingId}/change-gift`)}
      />
    );
  if (isError && error instanceof ApiError && error.code === SURPRISE_LOCKED) {
    return <FundingLockedView />;
  }
  if (error instanceof ApiError && SURPRISE_UNAVAILABLE_CODES.includes(error.code)) notFound();
  if (isError || isSuccess) return <ErrorView onRetry={() => void refetch()} onClose={goHome} />;
  return <SurpriseResultViewSkeleton />;
}
