import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import NameEditContainer from "@/widgets/user/NameEditContainer";

const back = vi.fn();
const updateProfile = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ back }) }));
vi.mock("@/hooks/queries/user/useMyProfileQuery");
vi.mock("@/hooks/mutations/user/useUpdateMyProfileMutation", () => ({
  useUpdateMyProfileMutation: () => ({ mutate: updateProfile, isPending: false }),
}));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useMyProfileQuery).mockReturnValue({
    data: { nickname: "지유", name: null, birthday: "10-13" },
  } as unknown as ReturnType<typeof useMyProfileQuery>);
});

describe("NameEditContainer", () => {
  it("현재 이름으로 입력창을 채운다", () => {
    render(<NameEditContainer />);

    expect(screen.getByLabelText("이름")).toHaveValue("지유");
    expect(screen.getByRole("button", { name: "수정 완료" })).toBeEnabled();
  });

  it("이름을 비우거나 공백만 남기면 수정 완료가 비활성이다", async () => {
    render(<NameEditContainer />);
    const input = screen.getByLabelText("이름");
    const submit = screen.getByRole("button", { name: "수정 완료" });

    await userEvent.clear(input);
    expect(submit).toBeDisabled();

    await userEvent.type(input, "   ");
    expect(submit).toBeDisabled();

    await userEvent.type(input, "보탬");
    expect(submit).toBeEnabled();
  });

  it("지우기 버튼을 누르면 이름이 비워지고 수정 완료가 비활성이다", async () => {
    render(<NameEditContainer />);
    const input = screen.getByLabelText("이름");

    await userEvent.click(input);
    await userEvent.click(screen.getByRole("button", { name: "입력 내용 지우기" }));

    expect(input).toHaveValue("");
    expect(screen.getByRole("button", { name: "수정 완료" })).toBeDisabled();
  });

  it("저장에 성공해도 잠금을 유지하고, 시트를 다시 열면 푼다", async () => {
    const { rerender } = render(<NameEditContainer open onClose={vi.fn()} />);
    const submit = screen.getByRole("button", { name: "수정 완료" });

    await userEvent.click(submit);
    await userEvent.click(submit);

    expect(updateProfile).toHaveBeenCalledTimes(1);
    expect(submit).toBeDisabled();

    rerender(<NameEditContainer open={false} onClose={vi.fn()} />);
    rerender(<NameEditContainer open onClose={vi.fn()} />);

    expect(screen.getByRole("button", { name: "수정 완료" })).toBeEnabled();
  });

  it("뒤로 가기는 이전 화면으로 돌아간다", async () => {
    render(<NameEditContainer />);

    await userEvent.click(screen.getByRole("button", { name: "뒤로 가기" }));

    expect(back).toHaveBeenCalled();
  });
});
