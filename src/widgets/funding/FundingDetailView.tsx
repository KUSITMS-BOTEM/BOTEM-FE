"use client";

import { useEffect, useState } from "react";

import dynamic from "next/dynamic";

import BottomCTA from "@/components/BottomCTA";
import Button from "@/components/Button";
import Dialog from "@/components/Dialog";
import Header from "@/components/Header";
import { withLazyLoadBoundary } from "@/components/LazyLoadBoundary";
import MountOnOpen from "@/components/MountOnOpen";
import PageExitMotion from "@/components/effects/PageExitMotion";
import ProfileBox from "@/components/ProfileBox";
import ToastMessage from "@/components/ToastMessage";
import Tooltip from "@/components/Tooltip";
import { usePendingToast } from "@/hooks/usePendingToast";
import { useFundingExtendToastStore } from "@/store/fundingExtendToastStore";
import { useShareLink } from "@/hooks/useShareLink";
import { usePageExit } from "@/hooks/usePageExit";
import { useKakaoLogin } from "@/hooks/mutations/auth/useKakaoLogin";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import { useGuestBotemStore } from "@/store/guestBotemStore";
import { getShareReturnPath, type ShareMemberIntent } from "@/utils/funding/shareMemberIntent";
import { cn } from "@/utils/cn";
import { retryImport } from "@/utils/retryImport";
import type { FundingDetailResponse } from "@/types/funding/fundingDetail";
import type { OwnerFundingDetailResponse } from "@/types/funding/ownerFundingDetail";
import { getClosedLabel } from "@/utils/funding/fundingProgress";
import { formatSurpriseTitle, toOwnerFundingView } from "@/utils/funding/toOwnerFundingView";
import type { BotemPopupFriend } from "@/widgets/funding/BotemPopup";
import { useContributionFlow } from "@/widgets/funding/useContributionFlow";
import { useMyBotem } from "@/widgets/funding/useMyBotem";
import FundingMessage from "@/widgets/funding/FundingMessage";
import FundingPasswordSheet from "@/widgets/funding/FundingPasswordSheet";
import FundingProgressCard from "@/widgets/funding/FundingProgressCard";
import FundingTransferGuideSheet from "@/widgets/funding/FundingTransferGuideSheet";
import IconShare from "@/assets/icons/icon-share.svg?react";
import IconDotVertical from "@/assets/icons/icon-dotvertical.svg?react";
import IconLeft from "@/assets/icons/icon-left.svg?react";
import ProfilePink from "@/assets/icons/multicolor/profile-pink.svg?react";

// 첫 화면에서 닫혀 있는 시트는 초기 번들에서 뺀다. 송금 안내·비밀번호 시트는 코드를 받지 못하면
// 작성한 편지나 접수한 보탬의 계좌 안내를 잃을 수 있어 함께 싣는다
// 지연 로딩한 시트는 코드를 받지 못하면 재시도하고, 그래도 실패하면 그 시트만 비우고 안내한다
const BotemEditFlow = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/BotemEditFlow")), { ssr: false }),
);
const BotemEditSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/BotemEditSheet")), { ssr: false }),
);
const BotemPopup = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/BotemPopup")), { ssr: false }),
);
const MyBotemSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/MyBotemSheet")), { ssr: false }),
);
const DepositConfirmSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/DepositConfirmSheet")), { ssr: false }),
);
const FundingContributeSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/FundingContributeSheet")), {
    ssr: false,
  }),
);
const FundingMoreFlow = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/FundingMoreFlow")), { ssr: false }),
);
const ThankCardSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/funding/ThankCardSheet")), { ssr: false }),
);
const LetterWriteSheet = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/letter-paper/LetterWriteSheet")), {
    ssr: false,
  }),
);
const RollingPaperContainer = withLazyLoadBoundary(
  dynamic(() => retryImport(() => import("@/widgets/rolling-paper/RollingPaperContainer")), {
    ssr: false,
  }),
);

type FundingDetailViewBaseProps = {
  fundingId: string;
  // guest: 비회원 공유 링크 / surprise: 친구 몰래 연 개설자 화면 / owner: 내 펀딩을 연 주인 화면
  variant?: "guest" | "surprise" | "owner";
  // 있으면 헤더 왼쪽에 뒤로가기 버튼을 보여준다
  onBack?: () => void;
  // 공유 화면에서 로그인해 돌아온 회원이 어느 버튼에서 출발했는지
  memberIntent?: ShareMemberIntent;
  // 서버가 쿠키로 확인한 로그인 여부. 새로고침해 복귀 쿼리가 사라져도 회원임을 유지한다
  isLoggedIn?: boolean;
  // 마감된 내 펀딩(생일·서프라이즈)의 '롤링페이퍼 보기'를 누를 수 있는지 (롤링페이퍼 공개 여부)
  rollingPaperOpened?: boolean;
  // 공개 여부를 아직 모르는 동안은 안내 문구 대신 기본 버튼 문구를 보여준다
  rollingPaperLoading?: boolean;
};

// 공유 화면(guest)은 공개 상세 detail, 개설자 화면(owner·surprise)은 관리 상세 ownerDetail로 그린다
type FundingDetailViewProps = FundingDetailViewBaseProps &
  (
    | { detail: FundingDetailResponse; ownerDetail?: undefined }
    | { detail?: undefined; ownerDetail: OwnerFundingDetailResponse }
  );

// 프로필 묶음에 보여줄 최대 인원. 나머지는 +N으로 묶는다
const MAX_PROFILES = 3;
const PROFILE_COLORS = ["orange", "blue", "pink", "lime"] as const;

// 공유용 상세 응답에는 금액이 없고 달성률만 있어, 화면이 쓰는 모양으로 옮겨 담는다
const toShareFundingView = (detail: FundingDetailResponse) => ({
  hostName: detail.celebrantName,
  title:
    detail.title ??
    (detail.type === "SURPRISE"
      ? formatSurpriseTitle(detail.celebrantName)
      : `${detail.celebrantName}의 펀딩`),
  story: detail.story ?? undefined,
  pledge: detail.promise ?? undefined,
  // 목표 달성·조기 마감이면 금액 보태기가 닫힌다. 조기 마감은 달성률·마감일로 알 수 없어 서버 값을 쓴다
  closed: !detail.canContributeAmount,
  canContributeAmount: detail.canContributeAmount,
  canParticipate: detail.canParticipate,
  productName: detail.product.name,
  productImageUrl: detail.product.imageUrl,
  // 응답은 "YYYY-MM-DDTHH:mm:ss"라 날짜만 쓴다
  deadline: detail.deadline.slice(0, 10),
  progress: detail.confirmedPercentage,
  pendingPercentage: detail.pendingPercentage,
  remainingAmount: detail.remainingAmount,
  targetAmount: detail.targetAmount,
  recommendedAmount: detail.recommendedAmount ?? undefined,
  participantCount: detail.participantCount,
  profiles: detail.participants.slice(0, MAX_PROFILES).map((participant, index) => ({
    color: PROFILE_COLORS[index % PROFILE_COLORS.length],
    imageUrl: participant.profileImageUrl ?? undefined,
  })),
  extraParticipantCount: Math.max(0, detail.participantCount - MAX_PROFILES),
  // 아래는 개설자 화면에서만 쓰는 값이라 공유용 응답에는 없다
  currentAmount: undefined,
  extended: false,
  actions: { canCloseEarly: false, canReissueShareCard: false },
  pendingContributionCount: 0,
  messageCount: 0,
  friends: [],
});

const toHostFundingView = (ownerDetail: OwnerFundingDetailResponse) => {
  const view = toOwnerFundingView(ownerDetail);
  return {
    ...view,
    hostName: ownerDetail.celebrantName,
    canContributeAmount: false,
    canParticipate: true,
    recommendedAmount: undefined,
    pendingPercentage: ownerDetail.pendingPercentage,
    participantCount: ownerDetail.participantCount,
    // 개설자 응답엔 남은 금액이 없어 목표 금액에서 확정·확인 대기 달성률을 뺀 값으로 근사한다 (서버가 최종 검증)
    remainingAmount: Math.max(
      0,
      Math.round((view.targetAmount * (100 - view.progress - ownerDetail.pendingPercentage)) / 100),
    ),
  };
};

const noop = () => {};

export default function FundingDetailView({
  fundingId,
  variant = "guest",
  onBack,
  memberIntent,
  isLoggedIn = false,
  rollingPaperOpened = false,
  rollingPaperLoading = false,
  ...source
}: FundingDetailViewProps) {
  const { pageExit, exitPage } = usePageExit();
  const { toast, copyLink } = useShareLink();
  const { profiles, ...funding } = source.ownerDetail
    ? toHostFundingView(source.ownerDetail)
    : toShareFundingView(source.detail);
  // 참여자용 API와 공유 링크는 shareKey로, 개설자용 API는 fundingId로 호출한다
  const { shareKey } = source.ownerDetail ?? source.detail;
  const unconfirmedCount = funding.pendingContributionCount;
  const isSurprise = variant === "surprise";
  const isOwner = variant === "owner";
  const isGuest = variant === "guest";
  const showRollingPaperCta = (isOwner || isSurprise) && funding.closed;
  // 하단 CTA 버튼을 누르면 회원/비회원 구분 Dialog를 띄운다. 값은 어느 버튼에서 왔는지
  // 어느 버튼에서 왔는지에 따라 '예'(로그인 후 복귀 경로)·'아니오'(비회원 플로우)가 갈린다
  const [memberCheckFrom, setMemberCheckFrom] = useState<ShareMemberIntent | null>(null);
  const { login, isLocked: isLoginLocked } = useKakaoLogin();
  // 로그인을 요청한 버튼에만 로딩을 표시하고 다른 버튼은 비활성으로 둔다
  const [loginFrom, setLoginFrom] = useState<ShareMemberIntent | null>(null);
  const [isGuestFindOpen, setIsGuestFindOpen] = useState(false);
  // 확인에 성공해도 시트가 닫히기 전까지 잠가 둔다. 실패하거나 다시 열 때 푼다
  const [isGuestFinding, setIsGuestFinding] = useState(false);
  // 서프라이즈 개설자 화면은 로그인한 개설자만 열 수 있다
  const isMember = memberIntent !== undefined || isLoggedIn || isSurprise;
  // 비회원이 '보태러가기'에서 확인을 마치거나 회원이 보태러가기로 돌아오면 하단이 '메시지 보태기'/'보태기'로 바뀐다
  const [isContributeReady, setIsContributeReady] = useState(memberIntent === "contribute");
  const {
    accessGuest,
    guestFindError,
    myContributions,
    memberHasNoBotem,
    isCheckingMember,
    isCheckingMyBotem,
    hasConfirmedMyBotem,
    myUnconfirmedCount,
    myBotemFriends,
    showNoBotemNotice,
    closeNoBotemNotice,
  } = useMyBotem({
    shareKey,
    isGuest,
    isMember,
    memberIntent,
    participants: source.detail?.participants ?? [],
  });
  // 비회원 화면에서는 401 요청이 나가지 않도록 로그인 복귀한 회원일 때만 조회한다
  const { data: profile } = useMyProfileQuery(isMember);
  const memberName = profile?.name ?? undefined;
  // 받은 입금을 확인해야 하는 쪽(서프라이즈 개설자·펀딩 주인)
  const confirmsDeposits = isSurprise || isOwner;
  const hasParticipants = profiles.length + funding.extraParticipantCount > 0;
  const showParticipantTooltip = confirmsDeposits ? unconfirmedCount > 0 : funding.canParticipate;
  // 회원이 '내 보탬 확인'으로 로그인해 돌아오면 팝업을 바로 연다. 보태러가기로 돌아오면 자동으로 열지 않는다
  const [isPopupOpen, setIsPopupOpen] = useState(memberIntent === "myBotem");
  // 시트를 자동으로 여는 신호는 한 번만 쓴다. 쿼리가 남으면 새로고침 때마다 시트가 다시 열린다 (보태러가기 쿼리는 새로고침해도 모드가 유지되도록 둔다)
  useEffect(() => {
    if (memberIntent === "myBotem") window.history.replaceState(null, "", window.location.pathname);
  }, [memberIntent]);
  const showExtendedToast = usePendingToast(useFundingExtendToastStore);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isRollingPaperOpen, setIsRollingPaperOpen] = useState(false);
  const [thankCardFriend, setThankCardFriend] = useState<BotemPopupFriend | null>(null);
  const closePopup = () => setIsPopupOpen(false);
  const {
    isMemberGuideOpen,
    isContributeOpen,
    setIsContributeOpen,
    isLetterOpen,
    setIsLetterOpen,
    isPasswordOpen,
    setIsPasswordOpen,
    isExitOpen,
    isMessageOnly,
    setIsExitOpen,
    flowKey,
    contributeAmount,
    isAmountConfirmOpen,
    requestAmountConfirm,
    cancelAmountConfirm,
    confirmAmount,
    setLetter,
    setPassword,
    isSubmitting,
    markTransferSent,
    submitted,
    requestExit,
    requestAmountExit,
    startMessage,
    startContribute,
    submitContribution,
    completeTransfer,
    handleExitConfirm,
  } = useContributionFlow({ shareKey, isMember });
  // 금액 달성(마감)·기간 마감·서버가 알려준 조기 마감 모두 닫힌 펀딩이다
  const closedLabel = getClosedLabel({ percent: funding.progress, deadline: funding.deadline });
  const isClosed = funding.closed || closedLabel !== null;
  // 메시지 보태기까지 닫히면(마감 후) 보태기 버튼을 모두 숨긴다. 이전에 보탠 사람의 '내 보탬 확인'은 남긴다
  const isContributeMode = !hasConfirmedMyBotem && (isContributeReady || memberHasNoBotem);
  const showBottomCta =
    isGuest && !isCheckingMember && (!isContributeMode || funding.canParticipate);

  return (
    <PageExitMotion exit={pageExit}>
      <main className="flex min-h-dvh flex-col">
        <Header
          title=""
          leftItem={
            onBack && {
              icon: <IconLeft />,
              ariaLabel: "뒤로가기",
              onClick: () => exitPage("slide", onBack),
            }
          }
          rightItems={[
            {
              icon: <IconShare />,
              ariaLabel: "공유",
              onClick: () => copyLink(`${window.location.origin}/share/${shareKey}`),
            },
            // 참여자용 공유 화면(guest)에는 더보기가 없다. 개설자 화면의 더보기는 공유 카드 다시 받기·조기 마감이다
            ...(isGuest
              ? []
              : [
                  {
                    icon: <IconDotVertical />,
                    ariaLabel: "더보기",
                    onClick: () => setIsMoreOpen(true),
                  },
                ]),
          ]}
        />
        <div
          className={cn(
            "flex flex-col gap-4 px-5 pb-[calc(var(--padding-large)+env(safe-area-inset-bottom))]",
            isGuest && "pb-[calc(8rem+env(safe-area-inset-bottom))]",
          )}>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2.5 py-1">
              <ProfilePink aria-hidden className="size-6 shrink-0" />
              <h1 className="text-semantic-text-strong min-w-0 [letter-spacing:var(--letter-spacing-default)] whitespace-pre-line [font:var(--semantic-title-a2-z-large)]">
                {funding.title}
              </h1>
            </div>
            <FundingMessage story={funding.story} pledge={funding.pledge} />
          </div>
          <div className="relative">
            <FundingProgressCard
              fundingId={fundingId}
              productImageUrl={funding.productImageUrl}
              productName={funding.productName}
              deadline={funding.deadline}
              percent={funding.progress}
              targetAmount={funding.targetAmount}
              currentAmount={funding.currentAmount}
              closed={!isGuest && funding.closed}
              locked={isSurprise}
            />
            <ToastMessage
              show={showExtendedToast}
              state
              text="기간이 연장됐어요"
              className="pointer-events-none absolute inset-x-0 top-full z-20 w-full max-w-none"
            />
          </div>
          {!isGuest &&
            (!showRollingPaperCta || unconfirmedCount > 0) &&
            (hasParticipants || showParticipantTooltip) && (
              <button
                type="button"
                onClick={() => setIsPopupOpen(true)}
                className="flex cursor-pointer items-center gap-2 self-end">
                {/* 입금 확인 주체(개설자)는 확인 대기 안내, 그 외 참여자는 마감 상태별 참여 안내 */}
                {confirmsDeposits
                  ? showParticipantTooltip && (
                      <Tooltip tone="dark">{`확인 대기 ${unconfirmedCount}건이 있어요`}</Tooltip>
                    )
                  : showParticipantTooltip && (
                      <Tooltip>
                        {closedLabel === "기간 마감"
                          ? "축하 메시지만 보낼 수 있어요!"
                          : isClosed
                            ? "마감일까지 메시지로 보탤까요?"
                            : `나도 ${funding.hostName}님께 보태볼까요?`}
                      </Tooltip>
                    )}
                <ProfileBox
                  profiles={profiles}
                  extraCount={funding.extraParticipantCount}
                  notification={confirmsDeposits && unconfirmedCount > 0}
                  className="bg-semantic-fill-default min-w-[58px] shadow-[0_4px_8px_0_var(--color-semantic-shadow-weak)]"
                />
              </button>
            )}
        </div>
        {showRollingPaperCta && (
          <BottomCTA>
            <Button
              size="xlarge"
              variant="fill"
              disabled={!rollingPaperOpened}
              onClick={() => setIsRollingPaperOpen(true)}>
              {/* 서프라이즈는 받는 사람이 여는 거라 개설자에게 펑 안내를 하지 않는다 */}
              {isSurprise || rollingPaperOpened || rollingPaperLoading
                ? "롤링페이퍼 보기"
                : "홈에서 펑! 터뜨려 주세요"}
            </Button>
          </BottomCTA>
        )}
        {showRollingPaperCta && (
          <MountOnOpen open={isRollingPaperOpen}>
            <RollingPaperContainer
              fundingId={Number(fundingId)}
              open={isRollingPaperOpen}
              showGiftCta={false}
              onClose={() => setIsRollingPaperOpen(false)}
            />
          </MountOnOpen>
        )}
        {showBottomCta && (
          <BottomCTA>
            {hasConfirmedMyBotem ? (
              <Button size="xlarge" variant="fill" onClick={() => setIsPopupOpen(true)}>
                내 보탬 확인
              </Button>
            ) : isContributeMode ? (
              <>
                <Button size="xlarge" variant="weak" onClick={startMessage}>
                  메시지 보태기
                </Button>
                {funding.canContributeAmount && (
                  <Button size="xlarge" variant="fill" onClick={startContribute}>
                    보태기
                  </Button>
                )}
              </>
            ) : (
              <>
                <Button
                  size="xlarge"
                  variant="weak"
                  disabled={isLoginLocked && loginFrom !== "myBotem"}
                  states={isLoginLocked && loginFrom === "myBotem" ? "loading" : "default"}
                  onClick={() => setMemberCheckFrom("myBotem")}>
                  내 보탬 확인
                </Button>
                {funding.canParticipate && (
                  <Button
                    size="xlarge"
                    variant="fill"
                    disabled={isLoginLocked && loginFrom !== "contribute"}
                    states={isLoginLocked && loginFrom === "contribute" ? "loading" : "default"}
                    onClick={() => setMemberCheckFrom("contribute")}>
                    보태러 가기
                  </Button>
                )}
              </>
            )}
          </BottomCTA>
        )}
        {/* 일치하는 보탬이 있을 때만 확인 완료로 본다. 없으면 시트를 닫지 않고 안내해 재입력하게 한다 */}
        <MountOnOpen open={isGuestFindOpen}>
          <BotemEditSheet
            open={isGuestFindOpen}
            isPending={isGuestFinding || accessGuest.isPending}
            errorMessage={guestFindError}
            onClose={() => {
              accessGuest.reset();
              setIsGuestFindOpen(false);
            }}
            onSubmit={(name, password) => {
              setIsGuestFinding(true);
              accessGuest.mutate(
                { participantName: name, guestPassword: password },
                {
                  onSuccess: () => {
                    useGuestBotemStore.getState().setIdentity(shareKey, name, password);
                    setIsGuestFindOpen(false);
                    setIsPopupOpen(true);
                  },
                  onError: () => setIsGuestFinding(false),
                },
              );
            }}
          />
        </MountOnOpen>
        {/* 확인 시트 밖(수정 진입)에서 본인 확인이 실패했을 때 안내한다 */}
        {!isGuestFindOpen && guestFindError && (
          <Dialog kind="alert" open title={guestFindError} onConfirm={accessGuest.reset} />
        )}
        <Dialog
          kind="alert"
          open={showNoBotemNotice}
          title="이 펀딩에 보탠 내역이 없어요"
          onConfirm={() => closeNoBotemNotice()}
        />
        <Dialog
          kind="confirm"
          open={memberCheckFrom !== null}
          title="이미 보탬 회원이신가요?"
          description="비회원이여도 보태러갈 수 있어요"
          confirmColor="neutral"
          onCancel={() => {
            if (memberCheckFrom === "myBotem") {
              setIsGuestFinding(false);
              setIsGuestFindOpen(true);
            } else setIsContributeReady(true);
            setMemberCheckFrom(null);
          }}
          onConfirm={() => {
            if (memberCheckFrom) {
              setLoginFrom(memberCheckFrom);
              login(getShareReturnPath(shareKey, memberCheckFrom));
            }
            setMemberCheckFrom(null);
          }}
        />
        {isGuest ? (
          <MountOnOpen open={isPopupOpen && hasConfirmedMyBotem}>
            <MyBotemSheet
              open={isPopupOpen && hasConfirmedMyBotem}
              unconfirmedCount={myUnconfirmedCount}
              friends={myBotemFriends}
              ownerName={funding.hostName}
              isClosed={isClosed}
              onClose={closePopup}
              onEditClick={() => {
                closePopup();
                if (isMember) {
                  setIsEditOpen(true);
                  return;
                }
                // 비회원은 수정 전에 이름·비밀번호로 내 보탬(과 접근 토큰)을 먼저 받아 온다
                const { name, password } = useGuestBotemStore.getState();
                accessGuest.mutate(
                  { participantName: name ?? "", guestPassword: password ?? "" },
                  { onSuccess: () => setIsEditOpen(true) },
                );
              }}
            />
          </MountOnOpen>
        ) : (
          <MountOnOpen open={isPopupOpen}>
            <BotemPopup
              open={isPopupOpen}
              hasMyBotem={hasConfirmedMyBotem}
              isCheckingMyBotem={isCheckingMyBotem}
              unconfirmedCount={unconfirmedCount}
              friends={funding.friends}
              ownerName={funding.hostName}
              isClosed={isClosed}
              isHost={isSurprise}
              isOwner={isOwner}
              messageCount={funding.messageCount}
              onClose={closePopup}
              // 팝업은 닫지 않는다 — 나중에 showModal된 다이얼로그가 top layer에서 위에 쌓인다
              onUnconfirmedClick={confirmsDeposits ? () => setIsDepositOpen(true) : noop}
              onEditClick={() => {
                closePopup();
                setIsEditOpen(true);
              }}
              onMessageClick={() => {
                closePopup();
                startMessage();
              }}
              onContributeClick={() => {
                closePopup();
                startContribute();
              }}
              onThankCardClick={friend => {
                closePopup();
                setThankCardFriend(friend);
              }}
            />
          </MountOnOpen>
        )}
        {/* 닫으면 언마운트돼 다음 친구에게는 빈 카드로 다시 시작한다 */}
        {isOwner && thankCardFriend?.thankCardContributionId !== undefined && (
          <ThankCardSheet
            open
            fundingId={Number(fundingId)}
            contributionId={thankCardFriend.thankCardContributionId}
            recipientName={thankCardFriend.name}
            thankCardSent={thankCardFriend.thankCardSent ?? false}
            onClose={() => setThankCardFriend(null)}
            onDepositUnconfirmed={() => {
              setThankCardFriend(null);
              setIsPopupOpen(true);
            }}
          />
        )}
        {/* 처리 뒤 관리 상세가 다시 조회돼 owner의 확인 대기 건수·알림 점이 함께 갱신된다 */}
        <MountOnOpen open={isDepositOpen}>
          <DepositConfirmSheet
            open={isDepositOpen}
            fundingId={Number(fundingId)}
            onClose={() => setIsDepositOpen(false)}
          />
        </MountOnOpen>
        {confirmsDeposits && (
          <MountOnOpen open={isMoreOpen}>
            <FundingMoreFlow
              open={isMoreOpen}
              fundingId={Number(fundingId)}
              shareKey={shareKey}
              extended={funding.extended}
              actions={funding.actions}
              shareCard={{
                cardTitle: funding.title,
                wish: {
                  id: 0,
                  productName: funding.productName,
                  productImageUrl: funding.productImageUrl,
                  price: funding.targetAmount,
                },
                info: { targetAmount: String(funding.targetAmount), deadline: funding.deadline },
                progress: funding.progress,
              }}
              onClose={() => setIsMoreOpen(false)}
            />
          </MountOnOpen>
        )}
        <MountOnOpen open={isEditOpen}>
          <BotemEditFlow
            open={isEditOpen}
            recipientName={funding.hostName}
            shareKey={shareKey}
            contribution={
              (isMember ? myContributions.data?.contributions[0] : accessGuest.data) ?? undefined
            }
            skipIdentity={hasConfirmedMyBotem}
            isLoggedIn={isMember}
            memberName={memberName}
            onClose={() => setIsEditOpen(false)}
          />
        </MountOnOpen>
        {/* 앞 단계 시트는 열어 둔 채 위에 다음 시트를 띄워(금액 → 편지 → 비밀번호), 이전을 누르면 직전 시트로 돌아온다 */}
        <MountOnOpen open={isContributeOpen}>
          <FundingContributeSheet
            key={`contribute-${flowKey}`}
            open={isContributeOpen}
            hostName={funding.hostName}
            maxAmount={funding.remainingAmount}
            recommendedAmount={funding.recommendedAmount}
            onClose={() => setIsContributeOpen(false)}
            onExit={requestAmountExit}
            onNext={requestAmountConfirm}
          />
        </MountOnOpen>
        <Dialog
          kind="confirm"
          open={isAmountConfirmOpen}
          title="이 금액으로 확정할까요?"
          description="확정된 금액은 변경하기 어려워요"
          confirmColor="neutral"
          onCancel={cancelAmountConfirm}
          onConfirm={confirmAmount}
        />
        <MountOnOpen open={isLetterOpen}>
          <LetterWriteSheet
            key={`letter-${flowKey}`}
            open={isLetterOpen}
            recipientName={funding.hostName}
            isLoggedIn={isMember}
            memberName={memberName}
            onClose={() => setIsLetterOpen(false)}
            onExit={requestExit}
            isNextPending={isSubmitting}
            onNext={values => {
              setLetter(values);
              // 회원은 비밀번호를 정하지 않으므로 바로 제출한다
              if (!isMember) setIsPasswordOpen(true);
              else submitContribution();
            }}
          />
        </MountOnOpen>
        {/* replace라 완료 뒤 뒤로가기로 보태기 플로우에 돌아오지 않는다 */}
        {/* 참여가 이미 서버에 저장돼 이전 시트로 돌아가 금액을 바꾸면 중복 참여로 막히므로, 이전은 종료 확인으로만 받는다 */}
        {submitted && (
          <FundingTransferGuideSheet
            open={isMemberGuideOpen}
            hostName={funding.hostName}
            amount={contributeAmount}
            account={submitted.account}
            onClose={requestExit}
            isPending={markTransferSent.isPending}
            onComplete={completeTransfer}
          />
        )}
        <FundingPasswordSheet
          open={isPasswordOpen}
          hostName={funding.hostName}
          messageOnly={isMessageOnly}
          isPending={isSubmitting}
          onClose={requestExit}
          onPrev={() => setIsPasswordOpen(false)}
          onComplete={password => {
            setPassword(password);
            submitContribution(password);
          }}
        />
        <Dialog
          kind="confirm"
          open={isExitOpen}
          title={`${funding.hostName}에게\n보태기를 그만둘까요?`}
          confirmColor="neutral"
          onCancel={() => setIsExitOpen(false)}
          onConfirm={handleExitConfirm}
        />
        <div
          className={cn(
            "pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-20 mx-auto flex w-full justify-center",
            "max-w-app",
          )}>
          <ToastMessage
            show={toast !== null}
            state={toast === "success"}
            text={toast === "fail" ? "링크를 복사하지 못했어요" : "링크를 복사했어요"}
          />
        </div>
      </main>
    </PageExitMotion>
  );
}
