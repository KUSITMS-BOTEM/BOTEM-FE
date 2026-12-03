import type { FundingType } from "@/types/home/home";

export type FundingProduct = {
  name: string;
  imageUrl: string;
  price: number;
  url: string;
};

export type FundingDisplayStatus =
  "IN_PROGRESS" | "TARGET_REACHED" | "CLOSED" | "GIFT_PREPARING" | "COMPLETED";

export type FundingDetailParticipant = {
  order: number;
  name: string;
  profileImageUrl: string | null;
  // 해당 참여가 처음 생성된 날짜. yyyy-MM-dd 형식이다 (개설자용 응답의 participatedAt과 달리 시각이 없다)
  contributedDate: string;
};

// 선물 인증을 마친(COMPLETED) 펀딩에만 내려온다. BE 응답 타입이 모든 필드를 nullable로 둔다
export type FundingDetailGiftVerification = {
  imageUrl: string | null;
  thankYouMessage: string | null;
  completedAt: string | null;
};

export type FundingDetailResponse = {
  fundingId: number;
  shareKey: string;
  type: FundingType;
  title: string | null;
  // '{이름}의 펀딩' 제목의 주인공. 생일 펀딩은 개설자, 서프라이즈는 받는 사람 (이름이 없으면 닉네임)
  celebrantName: string;
  celebrantProfileImageUrl: string | null;
  targetAmount: number;
  // 개설자가 정한 한 명당 추천 금액. 정하지 않았으면 null
  recommendedAmount: number | null;
  product: FundingProduct;
  productChanged: boolean;
  productChangedAt: string | null;
  story: string | null;
  promise: string | null;
  deadline: string;
  // 서프라이즈의 공개 시각(마감일과 별개로 받는 사람 생일 당일 0시). 생일 펀딩은 null
  revealAt: string | null;
  extended: boolean;
  remainingDays: number | null;
  confirmedPercentage: number;
  pendingPercentage: number;
  // 지금 보탤 수 있는 최대 금액 (목표 금액 - 확정 금액, 확인 대기는 빼지 않음)
  remainingAmount: number;
  participantCount: number;
  participants: FundingDetailParticipant[];
  displayStatus: FundingDisplayStatus;
  canContributeAmount: boolean;
  canParticipate: boolean;
  ownerPreview: boolean;
  giftVerification: FundingDetailGiftVerification | null;
};
