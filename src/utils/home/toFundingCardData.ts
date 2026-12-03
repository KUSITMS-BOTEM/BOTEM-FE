import type { Color } from "@/constants/color";
import type {
  HomeFundingCardResponse,
  HomeFundingParticipantPreviewResponse,
} from "@/types/home/home";
import { isValidUrl } from "@/utils/isValidUrl";
import { withSubjectParticle } from "@/utils/withSubjectParticle";
import type { FundingCardType } from "@/widgets/home/FundingCard";
import type { FundingCardData } from "@/widgets/home/FundingCardCarousel";
import type { ProfileBoxItem } from "@/components/ProfileBox";

// 미리보기 응답에 참여자 id가 없어 순서로 색을 정한다 (Figma 순서)
export const PARTICIPANT_COLORS: Color[] = ["orange", "lime", "pink", "blue"];

const TARGET_PERCENTAGE = 100;

const isTargetReached = (card: HomeFundingCardResponse) =>
  card.confirmedPercentage >= TARGET_PERCENTAGE;

export const isClosedSurprise = (card: HomeFundingCardResponse) =>
  card.surpriseStage === "GIFT_PREPARING" || card.surpriseStage === "GIFT_PREPARED";

// 서프라이즈는 생일 펀딩의 earlyOpenable·팡 열기를 쓰지 않는다.
// 진행 중 목표를 채우면 지금 선물할지 묻고, 마감 뒤 선물 준비 전이면 칩으로 다음 할 일을 알린다. 준비를 마쳤으면 칩 없이 배지만 둔다
// 서버는 공개 전 서프라이즈를 마감 뒤에도 cardType IN_PROGRESS로 내려주므로 마감 여부는 surpriseStage로 본다
function toSurpriseCardType(card: HomeFundingCardResponse): FundingCardType {
  if (card.surpriseStage === "IN_PROGRESS") {
    return isTargetReached(card) && card.pendingContributionCount === 0
      ? "earlyComplete"
      : "default";
  }
  if (card.surpriseStage === "GIFT_PREPARED") return "default";
  return card.pendingContributionCount > 0 ? "notification" : "complete";
}

// 서프라이즈 선물 준비 전 칩 문구. 마감 전에는 목표를 채우고 확인 대기가 없을 때만 칩이 뜨고, 마감 뒤 목표를 못 채웠으면 '마감됐어요'로 시작한다
function toSurpriseFxLabel(card: HomeFundingCardResponse): string | undefined {
  if (card.surpriseStage === "GIFT_PREPARED") return undefined;
  const pending = card.pendingContributionCount;
  if (card.surpriseStage === "IN_PROGRESS") {
    return isTargetReached(card) && pending === 0 ? "다 모였어요. 선물을 준비할까요?" : undefined;
  }
  if (card.surpriseStage !== "GIFT_PREPARING") return undefined;
  if (isTargetReached(card)) {
    return pending > 0
      ? `확인 대기 ${pending}건을 확인하면 열어볼 수 있어요`
      : "다 모였어요. 선물을 준비할까요?";
  }
  return pending > 0
    ? `마감됐어요. 확인 대기 ${pending}건부터 확인해요`
    : "마감됐어요. 선물을 준비할까요?";
}

function toCardType(card: HomeFundingCardResponse): FundingCardType {
  if (card.cardType === "OPENED_UNVERIFIED") return "verify";
  if (card.fundingType === "SURPRISE") return toSurpriseCardType(card);
  if (card.cardType === "IN_PROGRESS") return card.earlyOpenable ? "earlyComplete" : "default";
  if (card.pendingContributionCount > 0) return "notification";
  return card.participantCount > 0 ? "complete" : "open";
}

function toParticipant(
  preview: HomeFundingParticipantPreviewResponse,
  index: number,
): ProfileBoxItem {
  const { profileImageUrl } = preview;
  return {
    color: PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length],
    imageUrl: profileImageUrl && isValidUrl(profileImageUrl) ? profileImageUrl : undefined,
  };
}

export function toFundingCardData(
  card: HomeFundingCardResponse,
  nickname: string,
): FundingCardData {
  const type = toCardType(card);
  // 서프라이즈 인증 카드는 받는 사람 본인 홈에 뜨므로 서프라이즈 단계 문구 대신 생일 인증 카드와 같게 보인다
  const surpriseFx = card.fundingType === "SURPRISE" && type !== "verify";
  return {
    id: card.fundingId,
    type,
    title:
      surpriseFx && card.recipientName
        ? `${card.recipientName}의 서프라이즈 펀딩`
        : `${nickname}님의 펀딩`,
    productName: card.productName,
    productImageUrl: card.productImageUrl,
    progress: Math.min(100, card.confirmedPercentage),
    // 마감된 서프라이즈도 서버는 공개일까지 남은 일수를 내려주지만 카드에는 마감으로 보인다
    dDay: isClosedSurprise(card) ? null : card.remainingDays,
    targetAmount: card.targetAmount,
    participants: card.participantPreviews.map(toParticipant),
    extraParticipantCount: Math.max(card.participantCount - card.participantPreviews.length, 0),
    pendingCount: card.pendingContributionCount,
    isSurprise: card.fundingType === "SURPRISE",
    // 선물 준비를 마쳤지만 공개 전이라 받는 사람은 아직 선물을 못 받은 상태다 (Figma SUR-PG-007 홈 카드)
    statusLabel:
      surpriseFx && card.surpriseStage === "GIFT_PREPARED" && card.recipientName
        ? `${withSubjectParticle(card.recipientName)} 아직 못받았어요`
        : undefined,
    fxLabelText: surpriseFx ? toSurpriseFxLabel(card) : undefined,
  };
}
