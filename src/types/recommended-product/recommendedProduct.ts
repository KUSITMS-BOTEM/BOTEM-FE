export type RecommendedProductCategory =
  | "EARPHONE_HEADPHONE"
  | "SMART_DEVICE_GAME"
  | "HAIR_BEAUTY_DEVICE"
  | "SKINCARE"
  | "PERFUME"
  | "LIVING_APPLIANCE";

export type RecommendedProductStatus = "ON_SALE" | "DISCONTINUED";

export type RecommendedProductResponse = {
  id: number;
  name: string;
  imageUrl: string;
  price: number;
  sellerName: string;
  productUrl: string;
  category: RecommendedProductCategory;
  status: RecommendedProductStatus;
  wishId: number | null;
  fundingId: number | null;
  fundingInProgress: boolean;
  // fundingId 펀딩의 마감 시각. 마감 뒤에도 fundingId가 남아 지난 시각일 수 있다. 마감에 맞춰 다시 조회할 때만 쓴다
  deadline: string | null;
};

export type RecommendedProductPageResponse = {
  content: RecommendedProductResponse[];
  page: number;
  size: number;
  totalElements: number;
  hasNext: boolean;
};
