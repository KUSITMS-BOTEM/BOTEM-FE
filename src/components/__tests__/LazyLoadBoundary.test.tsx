import * as Sentry from "@sentry/nextjs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import LazyLoadBoundary, { withLazyLoadBoundary } from "../LazyLoadBoundary";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

function BrokenSheet(): never {
  throw new Error("ChunkLoadError");
}

describe("LazyLoadBoundary", () => {
  beforeEach(() => {
    // React가 잡은 렌더 에러를 콘솔에 찍어 테스트 출력이 지저분해지는 것을 막는다
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("자식이 정상이면 그대로 보여준다", () => {
    render(
      <LazyLoadBoundary open onClose={() => {}}>
        <p>시트 내용</p>
      </LazyLoadBoundary>,
    );

    expect(screen.getByText("시트 내용")).toBeInTheDocument();
  });

  it("자식이 실패해도 닫혀 있으면 아무것도 띄우지 않고 에러를 보고한다", () => {
    render(
      <LazyLoadBoundary open={false} onClose={() => {}}>
        <BrokenSheet />
      </LazyLoadBoundary>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(Sentry.captureException).toHaveBeenCalled();
  });

  it("실패한 시트를 열면 안내를 띄우고 확인을 누르면 닫는다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(
      <LazyLoadBoundary open={false} onClose={onClose}>
        <BrokenSheet />
      </LazyLoadBoundary>,
    );

    rerender(
      <LazyLoadBoundary open onClose={onClose}>
        <BrokenSheet />
      </LazyLoadBoundary>,
    );

    expect(screen.getByRole("dialog", { name: "화면을 불러오지 못했어요" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "확인" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("withLazyLoadBoundary는 시트의 open·onClose를 경계에 넘긴다", () => {
    const Sheet = withLazyLoadBoundary(
      BrokenSheet as (props: { open: boolean; onClose: () => void }) => never,
    );

    render(<Sheet open onClose={() => {}} />);

    expect(screen.getByRole("dialog", { name: "화면을 불러오지 못했어요" })).toBeInTheDocument();
  });
});
