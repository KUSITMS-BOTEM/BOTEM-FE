import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { wishService } from "@/apis/wish/wishService";
import { ERROR_MESSAGES } from "@/constants/errorMessages";
import { useWishQuery } from "@/hooks/queries/wish/useWishQuery";
import { getQueryClient } from "@/lib/queryClient";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { ApiError } from "@/types/api";
import type { WishResponse } from "@/types/wish/wish";

vi.mock("@/apis/wish/wishService", () => ({
  wishService: {
    getWish: vi.fn(),
  },
}));

const mockWish: WishResponse = {
  id: 1,
  productName: "에어팟 프로",
  productImageUrl: "https://example.com/airpods.png",
  price: 359000,
  productUrl: "https://example.com/product/1",
  sellerName: "쿠팡 Apple 공식 브랜드관",
  status: "AVAILABLE",
  fundingId: null,
};

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

describe("useWishQuery", () => {
  it("훅 호출 시 wishService.getWish가 전달한 wishId로 호출된다", async () => {
    vi.mocked(wishService.getWish).mockResolvedValue(mockWish);
    const { result } = renderHook(() => useWishQuery("1"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(wishService.getWish).toHaveBeenCalledWith("1");
  });

  it("조회 성공 시 data에 위시 정보가 그대로 반영된다", async () => {
    vi.mocked(wishService.getWish).mockResolvedValue(mockWish);
    const { result } = renderHook(() => useWishQuery("1"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toEqual(mockWish);
  });

  it("wishService.getWish가 실패하면 isError가 true가 되고 error가 반영된다", async () => {
    const error = new Error("위시 조회 실패");
    vi.mocked(wishService.getWish).mockRejectedValue(error);
    const { result } = renderHook(() => useWishQuery("1"), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error).toBe(error);
  });
});

describe("useWishQuery 에러 안내", () => {
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: getQueryClient() }, children);

  beforeEach(() => getQueryClient().clear());
  afterEach(() => useErrorDialogStore.setState({ message: null, onClose: null }));

  it("인증이 만료되면 전역 만료 안내를 띄우고 확인 뒤 이동하게 한다", async () => {
    vi.mocked(wishService.getWish).mockRejectedValue(new ApiError("AUTH_EXPIRED"));
    const { result } = renderHook(() => useWishQuery("1"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useErrorDialogStore.getState().message).toBe(ERROR_MESSAGES.AUTH_EXPIRED.message);
    expect(useErrorDialogStore.getState().onClose).not.toBeNull();
  });

  it("없는 항목(WISH_002)은 화면이 404로 처리하므로 전역 안내를 띄우지 않는다", async () => {
    vi.mocked(wishService.getWish).mockRejectedValue(new ApiError("WISH_002"));
    const { result } = renderHook(() => useWishQuery("1"), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(useErrorDialogStore.getState().message).toBeNull();
  });
});
