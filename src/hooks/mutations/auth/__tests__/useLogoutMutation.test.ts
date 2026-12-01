import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { authService } from "@/apis/auth/authService";
import { useLogoutMutation } from "@/hooks/mutations/auth/useLogoutMutation";
import { useAuthStore } from "@/store/authStore";
import { consumeWishPromptPending, markWishPromptPending } from "@/utils/wish/wishPromptStorage";

vi.mock("@/apis/auth/authService", () => ({
  authService: {
    postLogout: vi.fn(),
  },
}));

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
};

const replace = vi.fn();

beforeEach(() => {
  replace.mockClear();
  vi.stubGlobal("location", { ...window.location, replace });
});
afterEach(() => vi.unstubAllGlobals());

describe("useLogoutMutation", () => {
  it("로그아웃 성공 시 이전 계정의 캐시가 남지 않게 랜딩을 새로 불러온다", async () => {
    vi.mocked(authService.postLogout).mockResolvedValue(null);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it("응답 전에 화면을 떠나 언마운트돼도 로그아웃 성공 시 랜딩을 새로 불러온다", async () => {
    let resolveLogout: (value: null) => void = () => {};
    vi.mocked(authService.postLogout).mockReturnValue(
      new Promise(resolve => {
        resolveLogout = resolve;
      }),
    );
    const { result, unmount } = renderHook(() => useLogoutMutation(), {
      wrapper: createWrapper(),
    });

    result.current.mutate();
    unmount();
    resolveLogout(null);

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  });

  it("로그아웃 실패 시 랜딩으로 이동하지 않는다", async () => {
    vi.mocked(authService.postLogout).mockRejectedValue(new Error("로그아웃 실패"));
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(replace).not.toHaveBeenCalled();
  });

  it("mutate 호출 시 authService.postLogout이 호출되고 성공 시 isSuccess가 true가 된다", async () => {
    vi.mocked(authService.postLogout).mockResolvedValue(null);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(authService.postLogout).toHaveBeenCalled();
  });

  it("authService.postLogout이 실패하면 mutation이 error 상태가 된다", async () => {
    const error = new Error("로그아웃 실패");
    vi.mocked(authService.postLogout).mockRejectedValue(error);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBe(error);
  });

  it("로그아웃 성공 시 accessToken을 지우고 직접 로그아웃했음을 남긴다", async () => {
    useAuthStore.getState().setAccessToken("access-token");
    vi.mocked(authService.postLogout).mockResolvedValue(null);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(useAuthStore.getState()).toMatchObject({ accessToken: null, signedOut: true });
  });

  it("로그아웃 성공 시 다른 계정의 위시 시트 대기 플래그를 지운다", async () => {
    markWishPromptPending();
    vi.mocked(authService.postLogout).mockResolvedValue(null);
    const { result } = renderHook(() => useLogoutMutation(), { wrapper: createWrapper() });

    result.current.mutate();

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(consumeWishPromptPending()).toBe(false);
  });
});
