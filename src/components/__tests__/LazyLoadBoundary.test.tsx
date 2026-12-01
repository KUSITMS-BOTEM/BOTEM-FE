import * as Sentry from "@sentry/nextjs";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { LazyLoadError } from "@/utils/retryImport";

import LazyLoadBoundary, { withLazyLoadBoundary } from "../LazyLoadBoundary";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

function BrokenSheet(): never {
  throw new LazyLoadError(new Error("ChunkLoadError"));
}

function BuggySheet(): never {
  throw new Error("시트 코드 버그");
}

describe("LazyLoadBoundary", () => {
  beforeEach(() => {
    // React가 잡은 렌더 에러를 콘솔에 찍어 테스트 출력이 지저분해지는 것을 막는다
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(Sentry.captureException).mockClear();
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

  it("코드를 받은 뒤의 렌더 에러는 안내로 삼키지 않고 상위로 던진다", () => {
    expect(() =>
      render(
        <LazyLoadBoundary open onClose={() => {}}>
          <BuggySheet />
        </LazyLoadBoundary>,
      ),
    ).toThrow("시트 코드 버그");
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it("onLoadErrorClose가 있으면 실패 안내의 확인에 onClose 대신 쓴다", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onLoadErrorClose = vi.fn();
    const Sheet = withLazyLoadBoundary(
      BrokenSheet as (props: { open: boolean; onClose: () => void }) => never,
    );

    render(<Sheet open onClose={onClose} onLoadErrorClose={onLoadErrorClose} />);
    await user.click(screen.getByRole("button", { name: "확인" }));

    expect(onLoadErrorClose).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });
});
