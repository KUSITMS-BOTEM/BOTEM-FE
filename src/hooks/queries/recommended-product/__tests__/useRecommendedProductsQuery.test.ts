import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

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

const createPage = (content: RecommendedProductResponse[], page = 0, hasNext = false) => ({
  content,
  page,
  size: 10,
  totalElements: content.length,
  hasNext,
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

describe("useRecommendedProductsQuery", () => {
  it("category 없이 호출하면 첫 페이지(0)를 조회한다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue(
      createPage(mockRecommendedProducts),
    );
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledWith(0, undefined);
    expect(result.current.data?.pages).toEqual([createPage(mockRecommendedProducts)]);
  });

  it("hasNext면 같은 category의 다음 페이지를 이어 받고, 마지막 페이지 뒤에는 다음이 없다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockImplementation(async page =>
      createPage(mockRecommendedProducts, page, page === 0),
    );
    const { result } = renderHook(() => useRecommendedProductsQuery("EARPHONE_HEADPHONE"), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.hasNextPage).toBe(true));

    await act(async () => {
      await result.current.fetchNextPage();
    });

    expect(recommendedProductService.getRecommendedProducts).toHaveBeenLastCalledWith(
      1,
      "EARPHONE_HEADPHONE",
    );
    await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
    expect(result.current.hasNextPage).toBe(false);
  });

  it("받은 지 60초 안에 다시 마운트하면 재요청하지 않는다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts)
      .mockClear()
      .mockResolvedValue(createPage(mockRecommendedProducts));
    const wrapper = createWrapper();
    const first = renderHook(() => useRecommendedProductsQuery(), { wrapper });
    await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    first.unmount();

    const second = renderHook(() => useRecommendedProductsQuery(), { wrapper });

    expect(second.result.current.isFetching).toBe(false);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(1);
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
    vi.mocked(recommendedProductService.getRecommendedProducts).mockResolvedValue(
      createPage([
        { ...mockRecommendedProducts[0]!, fundingId: 7, fundingInProgress, deadline: DEADLINE },
      ]),
    );
    const wrapper = createWrapper();
    const view = renderHook(() => useRecommendedProductsQuery(), { wrapper });
    await waitFor(() => expect(view.result.current.isSuccess).toBe(true));
    return { ...view, wrapper };
  };

  it("화면을 벗어난 사이 마감이 지나면 60초 안에 다시 마운트해도 다시 조회한다", async () => {
    const { unmount, wrapper } = await renderWithProduct(true);
    unmount();
    await vi.advanceTimersByTimeAsync(12_000);

    renderHook(() => useRecommendedProductsQuery(), { wrapper });

    await waitFor(() =>
      expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(2),
    );
  });

  it("펀딩 중인 상품의 마감 시각이 지나면 다시 조회한다", async () => {
    await renderWithProduct(true);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(2);
  });

  it("두 번째 페이지 상품의 마감 시각에도 받은 페이지를 다시 조회한다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProducts).mockImplementation(async page =>
      createPage(
        page === 0
          ? mockRecommendedProducts
          : [
              {
                ...mockRecommendedProducts[0]!,
                id: 2,
                fundingId: 7,
                fundingInProgress: true,
                deadline: DEADLINE,
              },
            ],
        page,
        page === 0,
      ),
    );
    const { result } = renderHook(() => useRecommendedProductsQuery(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.hasNextPage).toBe(true));
    await act(async () => {
      await result.current.fetchNextPage();
    });

    await vi.advanceTimersByTimeAsync(12_000);

    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(4);
  });

  it("펀딩 중이 아니면 deadline이 남아 있어도 다시 조회하지 않는다", async () => {
    await renderWithProduct(false);

    await vi.advanceTimersByTimeAsync(12_000);
    expect(recommendedProductService.getRecommendedProducts).toHaveBeenCalledTimes(1);
  });
});
