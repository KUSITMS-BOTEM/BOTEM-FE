import type { FundingProduct } from "@/types/funding/fundingDetail";
import type { FundingType } from "@/types/home/home";

export type CloseFundingResponse = {
  fundingId: number;
  type: FundingType;
  status: string;
  deadline: string;
  revealAt: string | null;
  // 참여자 0명 종료(status CANCELLED)면 null이다
  earlyClosedAt: string | null;
};

export type ExtendFundingRequest = {
  // "YYYY-MM-DD"
  newDeadline: string;
};

export type ExtendFundingResponse = {
  fundingId: number;
  status: string;
  deadline: string;
  extensionCount: number;
  extendedAt: string;
};

export type ChangeFundingProductRequest = {
  wishId: number;
};

export type ChangeFundingProductResponse = {
  fundingId: number;
  product: FundingProduct;
  productChangedAt: string;
};

export type GiftChoiceResponse = {
  fundingId: number;
  // 선물 인증이 생기기 전에 완료된 서프라이즈만 null
  giftVerificationId: number | null;
  productName: string;
  productImageUrl: string;
  productUrl: string;
};
