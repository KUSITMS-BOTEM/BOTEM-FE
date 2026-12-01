import type { SurpriseRevealCardResponse } from "@/types/home/home";
import { PARTICIPANT_COLORS } from "@/utils/home/toFundingCardData";
import type { FundingCardData } from "@/widgets/home/FundingCardCarousel";

// 주최자도 보탬 한 건으로 세므로, 함께한 친구 수는 주최자를 뺀 인원이다
const toPreparedByTitle = (organizerName: string, participantCount: number) => {
  const others = participantCount - 1;
  return others > 0
    ? `${organizerName}외 ${others}명이 준비한 선물`
    : `${organizerName}님이 준비한 선물`;
};

// 다른 홈 카드의 참여자 미리보기 개수와 맞춘다
const PROFILE_PREVIEW_COUNT = 3;

// 공개 카드 응답엔 참여자 프로필이 없어 인원수만큼 기본 아이콘으로 채운다
const toDefaultParticipants = (participantCount: number) =>
  Array.from({ length: Math.min(participantCount, PROFILE_PREVIEW_COUNT) }, (_, index) => ({
    color: PARTICIPANT_COLORS[index % PARTICIPANT_COLORS.length],
  }));

// 공개 카드 응답엔 목표 금액·달성률이 없어, 공개까지 끝난 펀딩이므로 진행바는 가득 채우고 목표 금액은 생략한다
export function toSurpriseRevealCardData(
  card: SurpriseRevealCardResponse,
): Omit<FundingCardData, "onClick"> {
  return {
    id: `surprise-reveal-${card.fundingId}`,
    type: "surpriseReveal",
    title: toPreparedByTitle(card.organizerName, card.participantCount),
    productName: card.productName,
    productImageUrl: card.productImageUrl,
    progress: 100,
    dDay: null,
    participants: toDefaultParticipants(card.participantCount),
    extraParticipantCount: Math.max(card.participantCount - PROFILE_PREVIEW_COUNT, 0),
  };
}
