import { createElement, type ReactNode } from "react";

import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { recommendedProductService } from "@/apis/recommended-product/recommendedProductService";
import { ERROR_MESSAGES } from "@/constants/errorMessages";
import { useRecommendedProductQuery } from "@/hooks/queries/recommended-product/useRecommendedProductQuery";
import { getQueryClient } from "@/lib/queryClient";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { ApiError } from "@/types/api";
import type { RecommendedProductResponse } from "@/types/recommended-product/recommendedProduct";

vi.mock("@/apis/recommended-product/recommendedProductService", () => ({
  recommendedProductService: {
    getRecommendedProduct: vi.fn(),
  },
}));

const mockRecommendedProduct: RecommendedProductResponse = {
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
};

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

describe("useRecommendedProductQuery", () => {
  beforeEach(() => {
    vi.mocked(recommendedProductService.getRecommendedProduct).mockClear();
  });

  it("productId로 훅을 호출하면 recommendedProductService.getRecommendedProduct가 해당 productId로 호출된다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProduct).mockResolvedValue(
      mockRecommendedProduct,
    );
    const { result } = renderHook(() => useRecommendedProductQuery("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(recommendedProductService.getRecommendedProduct).toHaveBeenCalledWith("1");
  });

  it("조회 성공 시 data에 응답이 그대로 반영된다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProduct).mockResolvedValue(
      mockRecommendedProduct,
    );
    const { result } = renderHook(() => useRecommendedProductQuery("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockRecommendedProduct);
  });

  it("조회가 실패하면 isError가 true가 되고 error가 반영된다", async () => {
    const error = new ApiError("PRODUCT_001", "상품 없음");
    vi.mocked(recommendedProductService.getRecommendedProduct).mockRejectedValue(error);
    const { result } = renderHook(() => useRecommendedProductQuery("1"), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });
});

describe("useRecommendedProductQuery 마감 재조회", () => {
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
    vi.mocked(recommendedProductService.getRecommendedProduct).mockResolvedValue({
      ...mockRecommendedProduct,
      fundingId: 7,
      fundingInProgress,
      deadline: DEADLINE,
    });
    const { result } = renderHook(() => useRecommendedProductQuery("1"), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  };

  it("펀딩 중인 상품의 마감 시각이 지나면 다시 조회한다", async () => {
    await renderWithProduct(true);

    await vi.advanceTimersByTimeAsync(9_000);
    expect(recommendedProductService.getRecommendedProduct).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(recommendedProductService.getRecommendedProduct).toHaveBeenCalledTimes(2);
  });

  it("펀딩 중이 아니면 deadline이 남아 있어도 다시 조회하지 않는다", async () => {
    await renderWithProduct(false);

    await vi.advanceTimersByTimeAsync(12_000);
    expect(recommendedProductService.getRecommendedProduct).toHaveBeenCalledTimes(1);
  });
});

describe("useRecommendedProductQuery 에러 안내", () => {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: getQueryClient() }, children);

  beforeEach(() => getQueryClient().clear());
  afterEach(() => useErrorDialogStore.setState({ message: null, onClose: null }));

  it("인증이 만료되면 전역 만료 안내를 띄우고 확인 뒤 이동하게 한다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProduct).mockRejectedValue(
      new ApiError("AUTH_EXPIRED"),
    );
    const { result } = renderHook(() => useRecommendedProductQuery("1"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useErrorDialogStore.getState().message).toBe(ERROR_MESSAGES.AUTH_EXPIRED.message);
    expect(useErrorDialogStore.getState().onClose).not.toBeNull();
  });

  it("없는 항목(PRODUCT_001)은 화면이 404로 처리하므로 전역 안내를 띄우지 않는다", async () => {
    vi.mocked(recommendedProductService.getRecommendedProduct).mockRejectedValue(
      new ApiError("PRODUCT_001"),
    );
    const { result } = renderHook(() => useRecommendedProductQuery("1"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useErrorDialogStore.getState().message).toBeNull();
  });
});
