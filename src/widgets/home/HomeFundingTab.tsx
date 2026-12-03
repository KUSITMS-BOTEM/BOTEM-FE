import { useEffect, useRef, useState } from "react";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { fundingResultQueryOptions } from "@/hooks/queries/funding/useFundingResultQuery";
import { useHomeFundingsQuery } from "@/hooks/queries/home/useHomeFundingsQuery";
import { useHomeNoFundingQuery } from "@/hooks/queries/home/useHomeNoFundingQuery";
import { useHomeSurpriseRevealsQuery } from "@/hooks/queries/home/useHomeSurpriseRevealsQuery";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import { useImagesReady } from "@/hooks/useImagesReady";
import type { BottomSheetEnterTransition } from "@/components/BottomSheet";
import Title from "@/components/Title";
import { isClosedSurprise, toFundingCardData } from "@/utils/home/toFundingCardData";
import { toSurpriseRevealCardData } from "@/utils/home/toSurpriseRevealCardData";
import { isValidUrl } from "@/utils/isValidUrl";
import { getDisplayName } from "@/utils/user/getDisplayName";
import HomeEmptyView from "@/widgets/home/HomeEmptyView";
import FundingCard from "@/widgets/home/FundingCard";
import FundingCardCarousel from "@/widgets/home/FundingCardCarousel";
import HomeLoadError from "@/widgets/home/HomeLoadError";
import HomeWishRecommendation from "@/widgets/home/HomeWishRecommendation";
import HomeFundingTabSkeleton from "@/widgets/home/skeleton/HomeFundingTabSkeleton";
import type { HomeWishCardResponse } from "@/types/home/home";

// 카드를 눌러야 열리는 시트·다이얼로그는 초기 번들에서 빼서, 홈 API·첫 카드 사진 요청이 JS 실행에 덜 밀리게 한다
const DepositConfirmSheet = dynamic(() => import("@/widgets/funding/DepositConfirmSheet"), {
  ssr: false,
});
const SurpriseSendNowDialog = dynamic(() => import("@/widgets/home/SurpriseSendNowDialog"), {
  ssr: false,
});
const GiftPurchaseCheckDialog = dynamic(() => import("@/widgets/home/GiftPurchaseCheckDialog"), {
  ssr: false,
});

const REVEAL_PREFETCH_TIMEOUT_MS = 1500;
const IMAGE_WAIT_TIMEOUT_MS = 3000;
// Pending 카드 탭 전환 스펙: 카드 눌림(0–0.32s)이 먼저 보이도록 딤(0.25–0.6s)·시트(0.28–0.85s, 오버슈트 없음) 진입을 늦춘다
const PENDING_SHEET_ENTER: BottomSheetEnterTransition = {
  dim: { delay: 0.25, duration: 0.35, ease: [0.4, 0, 0.2, 1] },
  sheet: { delay: 0.28, duration: 0.57, ease: [0.32, 0.72, 0, 1] },
};

type HomeFundingTabProps = {
  onAddWish: () => void;
  onOpenFunding?: (wish: HomeWishCardResponse) => void;
};

type PurchaseCheck = { fundingId: number; productName: string; isSurprise: boolean };

export default function HomeFundingTab({ onAddWish, onOpenFunding }: HomeFundingTabProps) {
  const profileQuery = useMyProfileQuery();
  const profile = profileQuery.data;
  const fundingsQuery = useHomeFundingsQuery();
  const fundingCards = fundingsQuery.data?.fundingCards;
  // 공개 카드는 실패해도 홈을 막지 않고 카드만 생략한다 (훅에서 전역 에러 다이얼로그도 끈다)
  // 받는 사람에게 공개된 서프라이즈가 여러 개면 공개 시각이 오래된 것(서버 순서상 첫 번째)부터 알린다
  const surpriseRevealsQuery = useHomeSurpriseRevealsQuery();
  const surpriseReveal = surpriseRevealsQuery.data?.cards[0];
  // 늦게 도착한 공개 카드가 캐러셀 맨 앞에 끼어들어 보던 카드가 바뀌지 않도록 응답(성공·실패)까지 스켈레톤을 유지한다
  const surpriseRevealsPending = surpriseRevealsQuery.isPending;
  const hasNoFunding = fundingCards?.length === 0;
  const noFundingQuery = useHomeNoFundingQuery();
  const { refetch: refetchFundings } = fundingsQuery;
  const { refetch: refetchNoFunding } = noFundingQuery;
  // 두 조회를 동시에 보내 그 사이 펀딩이 생기거나 사라지면 답이 어긋난다. 한 번 다시 받아도 어긋나면 실패로 본다
  const fundingStateMismatch = hasNoFunding && noFundingQuery.data?.state === "HAS_FUNDING";
  const [mismatchRefetched, setMismatchRefetched] = useState(false);
  // 어긋남이 풀리면 다음에 다시 어긋날 때도 한 번은 다시 받아 본다
  if (!fundingStateMismatch && mismatchRefetched) setMismatchRefetched(false);
  const mismatchFailed = fundingStateMismatch && mismatchRefetched;
  useEffect(() => {
    if (!fundingStateMismatch || mismatchRefetched) return;
    // 마운트 재조회가 이미 날아가는 중이면 취소하고 다시 보내지 않고 그 응답을 기다린다
    const options = { cancelRefetch: false };
    void Promise.all([refetchFundings(options), refetchNoFunding(options)]).finally(() =>
      setMismatchRefetched(true),
    );
  }, [fundingStateMismatch, mismatchRefetched, refetchFundings, refetchNoFunding]);
  const fundingsFailed = fundingsQuery.isError && !fundingCards;
  const noFundingFailed = hasNoFunding && noFundingQuery.isError && !noFundingQuery.data;
  const profileFailed = !!fundingCards?.length && profileQuery.isError && !profile;
  // 공개 카드가 있으면 그 카드가 첫 화면 맨 앞이라 그 사진을 기다린다
  const leadImageUrl =
    surpriseReveal?.productImageUrl ??
    fundingCards?.[0]?.productImageUrl ??
    noFundingQuery.data?.wishes.content[0]?.productImageUrl;
  const imagesReady = useImagesReady(
    leadImageUrl && isValidUrl(leadImageUrl) ? [leadImageUrl] : [],
    IMAGE_WAIT_TIMEOUT_MS,
  );
  const router = useRouter();
  const queryClient = useQueryClient();
  const [sheetFundingId, setSheetFundingId] = useState<number | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sendNowFundingId, setSendNowFundingId] = useState<number | null>(null);
  const [purchaseCheck, setPurchaseCheck] = useState<PurchaseCheck | null>(null);
  const revealLockRef = useRef(false);
  // 프리페치를 기다리는 동안 다른 화면으로 떠났으면 늦게 끝난 공개 화면 이동을 버린다
  const isUnmountedRef = useRef(false);
  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
    };
  }, []);

  if (fundingsFailed || noFundingFailed || profileFailed) {
    const failedQuery = fundingsFailed
      ? fundingsQuery
      : noFundingFailed
        ? noFundingQuery
        : profileQuery;
    return (
      <HomeLoadError
        message="홈 정보를 불러오지 못했어요"
        onRetry={() => failedQuery.refetch()}
        isRetrying={failedQuery.isFetching}
      />
    );
  }

  if (mismatchFailed) {
    return (
      <HomeLoadError
        message="홈 정보를 불러오지 못했어요"
        onRetry={() => Promise.all([refetchFundings(), refetchNoFunding()])}
        isRetrying={fundingsQuery.isFetching || noFundingQuery.isFetching}
      />
    );
  }

  // 결과 화면에 로딩 상태가 끼지 않도록 데이터를 받아 둔 뒤 이동한다 (실패 시 결과 화면의 재시도 UI에 맡긴다)
  // 모션 줄이기 설정에서는 탭 즉시 호출돼 받는 동안의 연타를 막아야 한다 — 이동하면 언마운트되므로 풀지 않는다
  const openReveal = async (fundingId: number) => {
    if (revealLockRef.current) return;
    revealLockRef.current = true;
    // 응답이 늦거나 오프라인이면 프리페치가 끝나지 않아 이동이 막히므로 제한 시간이 지나면 그대로 이동한다
    await Promise.race([
      queryClient.prefetchQuery(fundingResultQueryOptions(fundingId)),
      new Promise(resolve => setTimeout(resolve, REVEAL_PREFETCH_TIMEOUT_MS)),
    ]);
    if (isUnmountedRef.current) return;
    router.push(`/funding/${fundingId}/reveal`);
  };

  const surpriseRevealCard = surpriseReveal && {
    ...toSurpriseRevealCardData(surpriseReveal),
    onClick: () => router.push(`/surprised/${surpriseReveal.fundingId}/reveal`),
  };

  if (fundingCards && fundingCards.length > 0) {
    if (!profile || !imagesReady || surpriseRevealsPending) return <HomeFundingTabSkeleton />;
    // 마감된 카드 응답엔 마감일이 없어 정렬은 서버에 맡기고 받은 순서 그대로 보여준다
    const cards = fundingCards.map(card => {
      const data = toFundingCardData(card, getDisplayName(profile));
      // 받는 사람의 서프라이즈 인증 카드에 surpriseStage가 함께 와도 주최자용 선물 준비 화면으로 가지 않게 먼저 본다
      if (data.type === "verify") {
        const check = {
          fundingId: card.fundingId,
          productName: card.productName,
          isSurprise: card.fundingType === "SURPRISE",
        };
        return { ...data, onClick: () => setPurchaseCheck(check) };
      }
      // 서프라이즈는 팡 열기(결과 화면) 대신 선물 준비 화면으로 간다. 확인 대기가 남았으면 아래 입금 확인 시트를 먼저 연다
      if (isClosedSurprise(card) && data.type !== "notification") {
        return { ...data, onClick: () => router.push(`/funding/${card.fundingId}/surprise-gift`) };
      }
      if (card.fundingType === "SURPRISE" && data.type === "earlyComplete") {
        return { ...data, onClick: () => setSendNowFundingId(card.fundingId) };
      }
      if (data.type === "default") {
        return { ...data, onClick: () => router.push(`/funding/${card.fundingId}`) };
      }
      if (data.type === "open" || data.type === "complete" || data.type === "earlyComplete") {
        return { ...data, onClick: () => openReveal(card.fundingId) };
      }
      const openCardSheet = () => {
        setSheetFundingId(card.fundingId);
        setIsSheetOpen(true);
      };
      const fxPaused = isSheetOpen && sheetFundingId === card.fundingId;
      return { ...data, fxPaused, onClick: openCardSheet };
    });
    // 서버 계약상 공개 카드는 다른 홈 카드보다 먼저 보여준다
    if (surpriseRevealCard) cards.unshift(surpriseRevealCard);
    const isSheetSurprise = fundingCards.some(
      card => card.fundingId === sheetFundingId && card.fundingType === "SURPRISE",
    );
    return (
      <>
        <section className="flex w-full flex-col items-center gap-1">
          <Title type="a2z" title={"작은 보탬들이\n차곡차곡 쌓이고 있어요"} />
          <FundingCardCarousel cards={cards} />
        </section>
        {/* 카드를 처음 눌러 펀딩이 정해질 때 마운트한다. 이후엔 닫힘 애니메이션을 위해 계속 둔다 */}
        {sheetFundingId !== null && (
          <DepositConfirmSheet
            variant="preReveal"
            revealLabel={isSheetSurprise ? "선물 준비하기" : undefined}
            open={isSheetOpen}
            fundingId={sheetFundingId}
            enterTransition={PENDING_SHEET_ENTER}
            onClose={() => setIsSheetOpen(false)}
            onReveal={() => {
              // 서프라이즈는 팡 열기 대신 선물 준비 화면으로 간다
              if (isSheetSurprise) router.push(`/funding/${sheetFundingId}/surprise-gift`);
              else openReveal(sheetFundingId);
            }}
          />
        )}
        <SurpriseSendNowDialog
          fundingId={sendNowFundingId}
          onClose={() => setSendNowFundingId(null)}
        />
        {purchaseCheck && (
          <GiftPurchaseCheckDialog
            fundingId={purchaseCheck.fundingId}
            productName={purchaseCheck.productName}
            isSurprise={purchaseCheck.isSurprise}
            onClose={() => setPurchaseCheck(null)}
          />
        )}
      </>
    );
  }

  const noFunding = noFundingQuery.data;
  if (!noFunding || !imagesReady || surpriseRevealsPending || noFunding.state === "HAS_FUNDING") {
    return <HomeFundingTabSkeleton />;
  }
  const surpriseCard = surpriseRevealCard && (
    <FundingCard {...surpriseRevealCard} className="mx-auto mb-8" />
  );
  if (noFunding.state === "EMPTY") {
    return <HomeEmptyView onAddWish={onAddWish} surpriseCard={surpriseCard} />;
  }
  return (
    <HomeWishRecommendation
      nickname={noFunding.nickname}
      wishes={noFunding.wishes.content}
      onOpenFunding={onOpenFunding}
      surpriseCard={surpriseCard}
    />
  );
}
