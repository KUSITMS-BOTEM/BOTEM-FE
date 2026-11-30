import { act, render, screen } from "@testing-library/react";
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

    expect(handleKakaoLoginClick).toHaveBeenCalledWith(mutateMock, "/wish/1", expect.any(Function));
  });

  it("한 번 누르면 잠겨 다시 눌러도 로그인을 한 번만 시작한다", async () => {
    vi.mocked(handleKakaoLoginClick).mockClear();
    render(<KakaoLoginCTA />);
    const button = screen.getByRole("button", { name: "카카오로 이용하기" });

    await userEvent.click(button);
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(handleKakaoLoginClick).toHaveBeenCalledTimes(1);
  });

  it("로그인 시작에 실패하면 잠금을 풀어 다시 누를 수 있다", async () => {
    vi.mocked(handleKakaoLoginClick).mockImplementationOnce((_mutate, _path, onFail) => onFail?.());
    render(<KakaoLoginCTA />);

    await userEvent.click(screen.getByRole("button"));

    expect(screen.getByRole("button")).toBeEnabled();
  });

  it("카카오에서 뒤로 와 화면이 그대로 복원되면 잠금을 푼다", async () => {
    render(<KakaoLoginCTA />);
    await userEvent.click(screen.getByRole("button"));

    act(() => {
      window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted: true }));
    });

    expect(screen.getByRole("button")).toBeEnabled();
  });

  it("복귀 경로가 없으면 undefined를 넘긴다", async () => {
    vi.mocked(getLoginReturnPath).mockReturnValue(null);
    render(<KakaoLoginCTA />);

    await userEvent.click(screen.getByRole("button"));

    expect(handleKakaoLoginClick).toHaveBeenCalledWith(mutateMock, undefined, expect.any(Function));
  });
});
