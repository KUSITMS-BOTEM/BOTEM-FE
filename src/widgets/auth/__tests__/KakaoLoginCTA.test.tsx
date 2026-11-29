import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { handleKakaoLoginClick } from "@/utils/auth/handleKakaoLoginClick";
import { getLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";
import KakaoLoginCTA from "@/widgets/auth/KakaoLoginCTA";

const mutateMock = vi.fn();
vi.mock("@/hooks/mutations/auth/useKakaoLoginUriMutation", () => ({
  useKakaoLoginUriMutation: () => ({ mutate: mutateMock }),
}));
vi.mock("@/utils/auth/handleKakaoLoginClick", () => ({ handleKakaoLoginClick: vi.fn() }));
vi.mock("@/utils/auth/loginReturnPathStorage", () => ({ getLoginReturnPath: vi.fn() }));

describe("KakaoLoginCTA", () => {
  it("버튼을 누르면 저장된 복귀 경로와 함께 카카오 로그인을 시작한다", async () => {
    vi.mocked(getLoginReturnPath).mockReturnValue("/wish/1");
    render(<KakaoLoginCTA />);

    await userEvent.click(screen.getByRole("button"));

    expect(handleKakaoLoginClick).toHaveBeenCalledWith(mutateMock, "/wish/1");
  });

  it("복귀 경로가 없으면 undefined를 넘긴다", async () => {
    vi.mocked(getLoginReturnPath).mockReturnValue(null);
    render(<KakaoLoginCTA />);

    await userEvent.click(screen.getByRole("button"));

    expect(handleKakaoLoginClick).toHaveBeenCalledWith(mutateMock, undefined);
  });
});
