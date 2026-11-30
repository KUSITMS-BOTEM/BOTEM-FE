import { StrictMode } from "react";
import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CallbackContainer from "@/widgets/auth/CallbackContainer";
import { handleKakaoCallback, redirectToLandingAfterFailure } from "@/utils/auth/kakaoCallback";

const router = vi.hoisted(() => ({ prefetch: vi.fn(), replace: vi.fn() }));
const search = vi.hoisted(() => ({ params: new URLSearchParams() }));

vi.mock("next/navigation", () => ({
  useRouter: () => router,
  useSearchParams: () => search.params,
}));
vi.mock("@/hooks/mutations/auth/useKakaoLoginMutation", () => {
  const mutate = vi.fn();
  return { useKakaoLoginMutation: () => ({ mutate }) };
});
vi.mock("@/utils/auth/kakaoCallback", () => ({
  handleKakaoCallback: vi.fn(),
  redirectToLandingAfterFailure: vi.fn(),
}));

describe("CallbackContainer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    search.params = new URLSearchParams("code=c1&state=s1");
  });

  it("code가 있으면 신규 유저 화면만 미리 받고 콜백을 처리한다", () => {
    render(<CallbackContainer />);

    // /home은 로그인 전에 받으면 proxy의 리다이렉트가 캐시돼 로그인 뒤에도 랜딩으로 간다
    expect(router.prefetch.mock.calls).toEqual([["/auth/profile-check"]]);
    expect(handleKakaoCallback).toHaveBeenCalledWith("c1", "s1", expect.any(Function), router);
  });

  it("code가 없으면 미리 받지 않고 실패 처리한다", () => {
    search.params = new URLSearchParams();

    render(<CallbackContainer />);

    expect(router.prefetch).not.toHaveBeenCalled();
    expect(handleKakaoCallback).not.toHaveBeenCalled();
    expect(redirectToLandingAfterFailure).toHaveBeenCalledWith(router);
  });

  it("StrictMode에서 effect가 두 번 실행돼도 콜백은 한 번만 처리한다", () => {
    render(
      <StrictMode>
        <CallbackContainer />
      </StrictMode>,
    );

    expect(handleKakaoCallback).toHaveBeenCalledTimes(1);
  });
});
