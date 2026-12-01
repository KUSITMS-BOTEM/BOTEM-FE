import { clientApi } from "@/apis/client";
import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import type { RecommendedProductResponse } from "@/types/recommended-product/recommendedProduct";

vi.mock("@/apis/client", () => ({
  clientApi: {
    get: vi.fn(),
  },
}));

const mockRecommendedProducts: RecommendedProductResponse[] = [
  {
    id: 1,
    name: "에어팟 프로",
    imageUrl: "https://example.com/airpods.png",
    price: 359000,
    sellerName: "애플",
    productUrl: "https://link.coupang.com/a/example",
    category: "EARPHONE_HEADPHONE",
    status: "ON_SALE",
    wishId: null,
    fundingId: null,
    fundingInProgress: false,
    deadline: null,
  },
];

const mockPage = {
  content: mockRecommendedProducts,
  page: 0,
  size: 10,
  totalElements: 1,
  hasNext: false,
};

describe("recommendedProductService.getRecommendedProducts", () => {
  it("category 없이 호출하면 page와 size=10만 보낸다", async () => {
    vi.mocked(clientApi.get).mockResolvedValue(mockPage);

    await recommendedProductService.getRecommendedProducts(0);

    expect(clientApi.get).toHaveBeenCalledWith("/api/recommended-products", { page: 0, size: 10 });
  });

  it("category를 주면 page·size와 함께 보낸다", async () => {
    vi.mocked(clientApi.get).mockResolvedValue(mockPage);

    await recommendedProductService.getRecommendedProducts(2, "EARPHONE_HEADPHONE");

    expect(clientApi.get).toHaveBeenCalledWith("/api/recommended-products", {
      page: 2,
      size: 10,
      category: "EARPHONE_HEADPHONE",
    });
  });

  it("clientApi.get이 반환한 값을 그대로 반환한다", async () => {
    vi.mocked(clientApi.get).mockResolvedValue(mockPage);

    await expect(recommendedProductService.getRecommendedProducts(0)).resolves.toEqual(mockPage);
  });

  it("clientApi.get이 실패하면 에러를 그대로 전파한다", async () => {
    const error = new Error("추천 상품 조회 실패");
    vi.mocked(clientApi.get).mockRejectedValue(error);

    await expect(recommendedProductService.getRecommendedProducts(0)).rejects.toBe(error);
  });
});
