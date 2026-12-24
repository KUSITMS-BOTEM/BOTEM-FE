import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import HomeMyMenuSheet from "@/widgets/home/HomeMyMenuSheet";

let searchParams = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams,
}));
vi.mock("@/widgets/user/MyMenuSheet", () => ({
  default: ({ open, onClose }: { open: boolean; onClose: () => void }) =>
    open ? (
      <button type="button" onClick={onClose}>
        닫기
      </button>
    ) : null,
}));

describe("HomeMyMenuSheet", () => {
  const replaceState = vi.spyOn(window.history, "replaceState");
  afterAll(() => replaceState.mockRestore());

  beforeEach(() => {
    replaceState.mockClear();
    searchParams = new URLSearchParams();
  });

  it("URL에 menu=open이 있으면 메뉴 시트가 열린다", () => {
    searchParams = new URLSearchParams("menu=open");
    render(<HomeMyMenuSheet />);

    expect(screen.getByRole("button", { name: "닫기" })).toBeInTheDocument();
  });

  it("쿼리가 없으면 메뉴 시트가 닫혀 있다", () => {
    render(<HomeMyMenuSheet />);

    expect(screen.queryByRole("button", { name: "닫기" })).not.toBeInTheDocument();
  });

  it("menu 값이 open이 아니면 메뉴 시트가 닫혀 있다", () => {
    searchParams = new URLSearchParams("menu=closed");
    render(<HomeMyMenuSheet />);

    expect(screen.queryByRole("button", { name: "닫기" })).not.toBeInTheDocument();
  });

  it("시트를 닫으면 서버 이동 없이 URL을 쿼리 없는 /home으로 바꾼다", async () => {
    searchParams = new URLSearchParams("menu=open");
    render(<HomeMyMenuSheet />);

    await userEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(replaceState).toHaveBeenCalledWith(null, "", "/home");
  });

  it("위시 탭에서 시트를 닫으면 tab 쿼리는 유지한다", async () => {
    searchParams = new URLSearchParams("tab=wish&menu=open");
    render(<HomeMyMenuSheet />);

    await userEvent.click(screen.getByRole("button", { name: "닫기" }));

    expect(replaceState).toHaveBeenCalledWith(null, "", "/home?tab=wish");
  });
});
