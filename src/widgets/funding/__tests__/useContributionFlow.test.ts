import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";

import { contributionService } from "@/apis/contribution/contributionService";
import { useFundingContributionStore } from "@/store/fundingContributionStore";
import { useGuestBotemStore } from "@/store/guestBotemStore";
import { ApiError } from "@/types/api";
import type { LetterWriteValues } from "@/widgets/letter-paper/LetterWriteSheet";
import { useContributionFlow } from "@/widgets/funding/useContributionFlow";

const replace = vi.fn();
const prefetch = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, prefetch }) }));
vi.mock("@/apis/contribution/contributionService", () => ({
  contributionService: {
    createMessageContribution: vi.fn(),
    createContribution: vi.fn(),
    markTransferSent: vi.fn(),
  },
}));

let queryClient: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

const letter = {
  text: "축하해",
  name: "민지",
  color: "orange",
  paperStyle: "vividSolid",
} as LetterWriteValues;

const render = (isMember = false) =>
  renderHook(() => useContributionFlow({ shareKey: "share-key-5", isMember }), { wrapper });

beforeEach(() => {
  vi.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  useFundingContributionStore.getState().reset();
  useGuestBotemStore.getState().reset();
});

// 시작하면 입력값이 초기화되므로 편지는 시작한 뒤 작성한 것처럼 넣는다
const writeLetter = () => useFundingContributionStore.getState().setLetter(letter);

describe("useContributionFlow", () => {
  it("메시지 보태기를 제출하면 본인 확인 정보를 저장하고 완료 화면으로 이동한다", async () => {
    vi.mocked(contributionService.createMessageContribution).mockResolvedValue({} as never);
    const { result } = render();

    act(() => result.current.startMessage());
    writeLetter();
    act(() => result.current.submitContribution("1234"));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/share/share-key-5/complete"));
    expect(contributionService.createMessageContribution).toHaveBeenCalledWith(
      "share-key-5",
      expect.objectContaining({ guestPassword: "1234", message: "축하해" }),
    );
    expect(useGuestBotemStore.getState()).toMatchObject({
      shareKey: "share-key-5",
      name: "민지",
      password: "1234",
    });
    expect(result.current.isLetterOpen).toBe(true);
  });

  it("비회원은 비밀번호 시트가 열릴 때 완료 화면을 전부 미리 받는다", () => {
    const { result } = render();

    act(() => result.current.startMessage());
    expect(prefetch).not.toHaveBeenCalled();
    act(() => result.current.setIsPasswordOpen(true));

    expect(prefetch).toHaveBeenCalledWith("/share/share-key-5/complete", { kind: "full" });
  });

  it("회원은 비밀번호가 없어 편지 시트가 열릴 때 완료 화면을 미리 받는다", () => {
    const { result } = render(true);

    act(() => result.current.startContribute());
    expect(prefetch).not.toHaveBeenCalled();
    act(() => result.current.setIsLetterOpen(true));

    expect(prefetch).toHaveBeenCalledWith("/share/share-key-5/complete", { kind: "full" });
  });

  it("금액 보태기를 제출하면 응답 계좌로 송금 안내를 연다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: null },
    } as never);
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.submitContribution("1234"));

    await waitFor(() => expect(result.current.isMemberGuideOpen).toBe(true));
    expect(result.current.isContributeOpen).toBe(true);
    expect(result.current.submitted).toEqual({
      contributionId: 98,
      account: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "" },
    });
    expect(replace).not.toHaveBeenCalled();
  });

  it("제출에 성공해도 잠금을 유지하고, 종료는 할 수 있으며, 종료하면 잠금이 풀린다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: null },
    } as never);
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.submitContribution("1234"));
    await waitFor(() => expect(result.current.isMemberGuideOpen).toBe(true));
    expect(result.current.isSubmitting).toBe(true);

    act(() => result.current.requestExit());
    expect(result.current.isExitOpen).toBe(true);

    act(() => result.current.handleExitConfirm());
    expect(result.current.isSubmitting).toBe(false);
  });

  it("제출에 실패하면 잠금을 푼다", async () => {
    vi.mocked(contributionService.createMessageContribution).mockRejectedValue(new Error("실패"));
    const { result } = render();

    act(() => result.current.startMessage());
    writeLetter();
    act(() => result.current.submitContribution("1234"));
    expect(result.current.isSubmitting).toBe(true);

    await waitFor(() => expect(result.current.isSubmitting).toBe(false));
    expect(replace).not.toHaveBeenCalled();
  });

  it("응답에 계좌가 없으면 송금 안내를 열지 않는다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue(null as never);
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.submitContribution("1234"));

    await waitFor(() => expect(contributionService.createContribution).toHaveBeenCalled());
    await waitFor(() => expect(result.current.isSubmitting).toBe(false));
    expect(result.current.isMemberGuideOpen).toBe(false);
    expect(result.current.submitted).toBeNull();
  });

  it("편지가 없으면 제출하지 않는다", () => {
    useFundingContributionStore.getState().reset();
    const { result } = render();

    act(() => result.current.startMessage());
    act(() => result.current.submitContribution("1234"));

    expect(contributionService.createMessageContribution).not.toHaveBeenCalled();
  });

  it("이름이 겹쳐 실패(FUNDING_032)하면 비밀번호 시트만 닫는다", async () => {
    vi.mocked(contributionService.createMessageContribution).mockRejectedValue(
      new ApiError("FUNDING_032"),
    );
    const { result } = render();

    act(() => result.current.startMessage());
    writeLetter();
    act(() => result.current.setIsPasswordOpen(true));
    act(() => result.current.submitContribution("1234"));

    await waitFor(() => expect(result.current.isPasswordOpen).toBe(false));
    expect(result.current.isLetterOpen).toBe(true);
    expect(replace).not.toHaveBeenCalled();
  });

  it("비회원은 저장된 비밀번호로 송금 확인을 하고 완료 화면으로 이동한다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "김민재" },
    } as never);
    vi.mocked(contributionService.markTransferSent).mockResolvedValue({} as never);
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.setPassword("1234"));
    act(() => result.current.submitContribution("1234"));
    await waitFor(() => expect(result.current.submitted).not.toBeNull());
    await act(() => result.current.completeTransfer());

    expect(contributionService.markTransferSent).toHaveBeenCalledWith("share-key-5", 98, {
      guestPassword: "1234",
    });
    expect(replace).toHaveBeenCalledWith("/share/share-key-5/complete");
  });

  it("회원은 비밀번호 없이 송금 확인을 한다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "김민재" },
    } as never);
    vi.mocked(contributionService.markTransferSent).mockResolvedValue({} as never);
    const { result } = render(true);

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.submitContribution());
    await waitFor(() => expect(result.current.submitted).not.toBeNull());
    await act(() => result.current.completeTransfer());

    expect(contributionService.markTransferSent).toHaveBeenCalledWith("share-key-5", 98, {
      guestPassword: null,
    });
  });

  it("송금 확인 요청 중에는 종료 확인을 열지 않아 입력한 이름으로 본인 확인을 저장한다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "김민재" },
    } as never);
    let resolveTransfer: (value: never) => void = () => {};
    vi.mocked(contributionService.markTransferSent).mockReturnValue(
      new Promise(resolve => (resolveTransfer = resolve)),
    );
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.setPassword("1234"));
    act(() => result.current.submitContribution("1234"));
    await waitFor(() => expect(result.current.submitted).not.toBeNull());
    let transfer: Promise<void> = Promise.resolve();
    act(() => {
      transfer = result.current.completeTransfer();
    });
    await waitFor(() => expect(result.current.markTransferSent.isPending).toBe(true));

    act(() => result.current.requestExit());
    expect(result.current.isExitOpen).toBe(false);

    await act(async () => {
      resolveTransfer({} as never);
      await transfer;
    });
    expect(useGuestBotemStore.getState()).toMatchObject({ name: "민지", password: "1234" });
  });

  it("다른 보태기를 시작하면 먼저 연 시트를 닫아 두 흐름이 섞이지 않는다", () => {
    const { result } = render();

    act(() => result.current.startContribute());
    act(() => result.current.startMessage());
    expect(result.current).toMatchObject({ isContributeOpen: false, isLetterOpen: true });

    act(() => result.current.startContribute());
    expect(result.current).toMatchObject({ isContributeOpen: true, isLetterOpen: false });
  });

  it("편지 시트를 받는 동안 금액 시트에서 종료하면 대기 중인 편지 시트를 취소한다", () => {
    const { result } = render();
    act(() => result.current.startContribute());
    act(() => result.current.requestAmountConfirm(10000));
    act(() => result.current.confirmAmount());

    act(() => result.current.requestAmountExit());

    expect(result.current).toMatchObject({
      isExitOpen: true,
      isLetterOpen: false,
      isContributeOpen: true,
    });
  });

  it("편지 시트를 받는 동안 다음을 다시 누르면 대기 중인 편지 시트를 취소하고 금액을 다시 확인한다", () => {
    const { result } = render();
    act(() => result.current.startContribute());
    act(() => result.current.requestAmountConfirm(10000));
    act(() => result.current.confirmAmount());

    act(() => result.current.requestAmountConfirm(20000));

    expect(result.current).toMatchObject({ isAmountConfirmOpen: true, isLetterOpen: false });
  });

  it("송금 확인이 FUNDING_028이면 본인 확인을 남기고 이동 없이 흐름을 끝낸다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "김민재" },
    } as never);
    vi.mocked(contributionService.markTransferSent).mockRejectedValue(new ApiError("FUNDING_028"));
    const { result } = render();

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.setPassword("1234"));
    act(() => result.current.submitContribution("1234"));
    await waitFor(() => expect(result.current.submitted).not.toBeNull());
    await act(() => result.current.completeTransfer());

    expect(result.current).toMatchObject({ isMemberGuideOpen: false, isContributeOpen: false });
    expect(useGuestBotemStore.getState()).toMatchObject({ name: "민지", password: "1234" });
    expect(replace).not.toHaveBeenCalled();
  });

  it("송금 확인이 다른 이유로 실패하면 reject하고 송금 안내를 유지한다", async () => {
    vi.mocked(contributionService.createContribution).mockResolvedValue({
      contributionId: 98,
      payoutAccount: { bankName: "토스뱅크", accountNumber: "1000", accountHolder: "김민재" },
    } as never);
    vi.mocked(contributionService.markTransferSent).mockRejectedValue(new ApiError("FUNDING_026"));
    const { result } = render(true);

    act(() => result.current.startContribute());
    writeLetter();
    act(() => result.current.submitContribution());
    await waitFor(() => expect(result.current.submitted).not.toBeNull());
    await act(() => expect(result.current.completeTransfer()).rejects.toThrow());

    expect(result.current.isMemberGuideOpen).toBe(true);
    expect(replace).not.toHaveBeenCalled();
  });

  it("금액 확정 다이얼로그에서 예를 누르면 금액을 저장하고 편지 시트를 연다", () => {
    const { result } = render();
    act(() => result.current.startContribute());

    act(() => result.current.requestAmountConfirm(10000));
    expect(result.current.isAmountConfirmOpen).toBe(true);
    expect(result.current.isLetterOpen).toBe(false);

    act(() => result.current.confirmAmount());

    expect(result.current.isAmountConfirmOpen).toBe(false);
    expect(result.current.isLetterOpen).toBe(true);
    expect(useFundingContributionStore.getState().amount).toBe(10000);
  });

  it("금액 확정 다이얼로그에서 아니오를 누르면 금액을 저장하지 않고 금액 시트에 남는다", () => {
    const { result } = render();
    act(() => result.current.startContribute());
    act(() => result.current.requestAmountConfirm(10000));

    act(() => result.current.cancelAmountConfirm());

    expect(result.current.isAmountConfirmOpen).toBe(false);
    expect(result.current.isLetterOpen).toBe(false);
    expect(result.current.isContributeOpen).toBe(true);
    expect(useFundingContributionStore.getState().amount).not.toBe(10000);
  });

  it("같은 금액을 다시 확정하면 같은 요청 키로, 다른 금액이면 새 요청 키로 제출한다", async () => {
    vi.mocked(contributionService.createContribution).mockRejectedValue(new Error("fail"));
    const { result } = render(true);
    const submitWith = async (amount: number) => {
      act(() => result.current.requestAmountConfirm(amount));
      act(() => result.current.confirmAmount());
      writeLetter();
      act(() => result.current.submitContribution());
      await waitFor(() => expect(result.current.isSubmitting).toBe(false));
    };
    const requestKeyAt = (call: number) =>
      vi.mocked(contributionService.createContribution).mock.calls[call][1].requestKey;
    act(() => result.current.startContribute());

    await submitWith(10000);
    await submitWith(10000);
    await submitWith(20000);

    expect(requestKeyAt(1)).toBe(requestKeyAt(0));
    expect(requestKeyAt(2)).not.toBe(requestKeyAt(0));
  });

  it("보태기를 그만두면 열린 시트를 모두 닫고 입력값을 비우며 flowKey를 올린다", () => {
    const { result } = render();
    act(() => result.current.startContribute());
    act(() => result.current.setIsLetterOpen(true));
    act(() => result.current.setIsPasswordOpen(true));
    act(() => result.current.requestExit());
    expect(result.current.isExitOpen).toBe(true);
    const before = result.current.flowKey;

    act(() => result.current.handleExitConfirm());

    expect(result.current).toMatchObject({
      isExitOpen: false,
      isContributeOpen: false,
      isLetterOpen: false,
      isPasswordOpen: false,
      isMemberGuideOpen: false,
      flowKey: before + 1,
    });
    expect(useFundingContributionStore.getState().letter).toBeNull();
  });
});
