import type { ReactNode } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { useChooseGiftMutation } from "@/hooks/mutations/funding/useChooseGiftMutation";
import { giftVerificationTargetsQueryKey } from "@/hooks/queries/home/useGiftVerificationTargetsQuery";
import GiftPurchaseCheckDialog from "@/widgets/home/GiftPurchaseCheckDialog";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));
vi.mock("@/hooks/mutations/funding/useChooseGiftMutation", () => ({
  useChooseGiftMutation: vi.fn(),
}));

// jsdom은 HTMLDialogElement의 showModal/close를 구현하지 않아 open 속성만 토글하도록 대체한다
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});

type MutateOptions = { onSuccess?: () => void; onError?: () => void };
const mutate = vi.fn<(variables: undefined, options: MutateOptions) => void>();
let queryClient: QueryClient;

const renderDialog = (onClose = vi.fn(), isSurprise = false) => {
  render(
    <GiftPurchaseCheckDialog
      fundingId={7}
      productName="무선 헤드폰"
      isSurprise={isSurprise}
      onClose={onClose}
    />,
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    },
  );
  return { onClose, dialog: screen.getByRole("dialog", { name: /무선 헤드폰을\s구매했나요\?/ }) };
};

beforeEach(() => {
  vi.clearAllMocks();
  mutate.mockReset();
  queryClient = new QueryClient();
  vi.mocked(useChooseGiftMutation).mockReturnValue({
    mutate,
    isPending: false,
  } as unknown as ReturnType<typeof useChooseGiftMutation>);
});

describe("GiftPurchaseCheckDialog", () => {
  it("상품명으로 구매 여부를 묻는다", () => {
    const { dialog } = renderDialog();

    expect(dialog).toHaveAttribute("open");
    expect(useChooseGiftMutation).toHaveBeenCalledWith(7);
  });

  it("예를 누르면 선물을 정해 인증 대상을 만든 뒤 선물 도착 인증 화면으로 이동한다", async () => {
    mutate.mockImplementation((_, options) => options.onSuccess?.());
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "예" }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(push).toHaveBeenCalledWith("/funding/7/verify");
  });

  it("선물을 정하면 새 인증 대상이 없는 이전 인증 대상 목록을 버린다", async () => {
    queryClient.setQueryData(giftVerificationTargetsQueryKey, { pendingCount: 0, targets: [] });
    mutate.mockImplementation((_, options) => options.onSuccess?.());
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "예" }));

    expect(queryClient.getQueryData(giftVerificationTargetsQueryKey)).toBeUndefined();
  });

  it("요청 중에는 예를 다시 눌러도 한 번만 요청하고 ESC로 닫히지 않는다", async () => {
    const { dialog, onClose } = renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "예" }));
    await userEvent.click(screen.getByRole("button", { name: "예" }));
    fireEvent(dialog, new Event("cancel", { cancelable: true }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("선물 선택에 실패하면 이동하지 않고 다시 누를 수 있다", async () => {
    mutate.mockImplementation((_, options) => options.onError?.());
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "예" }));
    await userEvent.click(screen.getByRole("button", { name: "예" }));

    expect(mutate).toHaveBeenCalledTimes(2);
    expect(push).not.toHaveBeenCalled();
  });

  it("아니오를 누르면 선물을 사러 가는 결과 화면으로 이동한다", async () => {
    renderDialog();

    await userEvent.click(screen.getByRole("button", { name: "아니오" }));

    expect(push).toHaveBeenCalledWith("/funding/7/result");
    expect(mutate).not.toHaveBeenCalled();
  });

  it("서프라이즈에서 아니오를 누르면 받는 사람의 서프라이즈 결과 화면으로 이동한다", async () => {
    renderDialog(vi.fn(), true);

    await userEvent.click(screen.getByRole("button", { name: "아니오" }));

    expect(push).toHaveBeenCalledWith("/surprised/7/result");
    expect(mutate).not.toHaveBeenCalled();
  });

  it("서프라이즈에서 예를 누르면 생일 펀딩과 같은 선물 도착 인증 화면으로 이동한다", async () => {
    mutate.mockImplementation((_, options) => options.onSuccess?.());
    renderDialog(vi.fn(), true);

    await userEvent.click(screen.getByRole("button", { name: "예" }));

    expect(push).toHaveBeenCalledWith("/funding/7/verify");
  });

  it("ESC로 닫으면 이동하지 않고 닫기만 한다", () => {
    const { dialog, onClose } = renderDialog();

    fireEvent(dialog, new Event("cancel", { cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
  });
});
