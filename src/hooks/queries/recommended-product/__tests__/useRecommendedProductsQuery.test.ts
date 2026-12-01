import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import { useRecommendedProductsQuery } from "@/hooks/queries/recommended-product/useRecommendedProductsQuery";
import type { RecommendedProductResponse } from "@/types/recommended-product/recommendedProduct";

vi.mock("@/apis/recommended-product/recommendedProductService", () => ({
  recommendedProductService: {
    getRecommendedProducts: vi.fn(),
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

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

describe("useRecommendedProductsQuery", () => {
  it("category 없이 훅을 호출하면 recommendedProductService.getRecommendedProducts가 undefined로 호출된다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue(
      mockRecommendedProducts,
    );
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledWith(undefined);
  });

  it("category를 지정해 훅을 호출하면 recommendedProductService.getRecommendedProducts가 해당 category로 호출된다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue(
      mockRecommendedProducts,
    );
    const { result } = renderHook(() => useRecommendedProductsQuery("EARPHONE_HEADPHONE"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledWith(
      "EARPHONE_HEADPHONE",
    );
  });

  it("조회 성공 시 data에 응답이 그대로 반영된다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue(
      mockRecommendedProducts,
    );
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockRecommendedProducts);
  });

  it("recommendedProductService.getRecommendedProducts가 실패하면 isError가 true가 되고 error가 반영된다", async () => {
    const error = new Error("추천 상품 조회 실패");
    vi.mocked(recommendedProductService.getRecommendedProducts).mockRejectedValue(error);
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });
});

describe("useRecommendedProductsQuery 마감 재조회", () => {
  // 2026-12-10T12:00:00 서울 시각. 마감 시각은 이 기준 10초 뒤다
  const NOW = new Date("2026-12-10T12:00:00+09:00");
  const DEADLINE = "2026-12-10T12:00:10";

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(NOW);
    focusManager.setFocused(true);
  });

  afterEach(() => {
    focusManager.setFocused(undefined);
    vi.useRealTimers();
  });

  const renderWithProduct = async (fundingInProgress: boolean) => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue([
      { ...mockRecommendedProducts[0]!, fundingId: 7, fundingInProgress, deadline: DEADLINE },
    ]);
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  };

  it("펀딩 중인 상품의 마감 시각이 지나면 다시 조회한다", async () => {
    await renderWithProduct(true);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(2);
  });

  it("펀딩 중이 아니면 deadline이 남아 있어도 다시 조회하지 않는다", async () => {
    await renderWithProduct(false);

    await vi.advanceTimersByTimeAsync(12_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(1);
  });
});
