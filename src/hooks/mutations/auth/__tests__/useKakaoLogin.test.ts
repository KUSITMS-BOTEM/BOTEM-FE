import { act, renderHook } from "@testing-library/react";

import { useKakaoLogin } from "@/hooks/mutations/auth/useKakaoLogin";
import { handleKakaoLoginClick } from "@/utils/auth/handleKakaoLoginClick";

vi.mock("@/hooks/mutations/auth/useKakaoLoginUriMutation", () => ({
  useKakaoLoginUriMutation: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/utils/auth/handleKakaoLoginClick", () => ({ handleKakaoLoginClick: vi.fn() }));

const showPage = (persisted: boolean) =>
  act(() => {
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
  });

describe("useKakaoLogin", () => {
  it("login을 부르면 돌아올 경로를 넘기고 잠근다", () => {
    const { result } = renderHook(() => useKakaoLogin());

    act(() => result.current.login("/share/abc"));

    expect(handleKakaoLoginClick).toHaveBeenCalledWith(
      expect.any(Function),
      "/share/abc",
      expect.any(Function),
    );
    expect(result.current.isLocked).toBe(true);
  });

  it("새로 불러온 화면의 pageshow로는 잠금을 풀지 않고, 복원된 화면이면 푼다", () => {
    const { result } = renderHook(() => useKakaoLogin());
    act(() => result.current.login());

    showPage(false);
    expect(result.current.isLocked).toBe(true);

    showPage(true);
    expect(result.current.isLocked).toBe(false);
  });
});
