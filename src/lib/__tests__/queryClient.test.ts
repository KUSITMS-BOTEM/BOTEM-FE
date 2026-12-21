import { captureException } from "@/lib/sentryClient";
import { MutationObserver } from "@tanstack/react-query";

import { getQueryClient } from "../queryClient";
import { useAuthStore } from "@/store/authStore";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { ApiError } from "@/types/api";
import { clearLoggedInCookie } from "@/utils/auth/clearLoggedInCookie";
import { consumeLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";

vi.mock("@/lib/sentryClient", () => ({ captureException: vi.fn() }));
vi.mock("@/utils/auth/clearLoggedInCookie", () => ({ clearLoggedInCookie: vi.fn() }));

const queryClient = getQueryClient();

const failQuery = (error: Error, meta?: { skipGlobalError?: boolean; quietCodes?: string[] }) =>
  queryClient
    .fetchQuery({
      queryKey: [Math.random()],
      queryFn: () => Promise.reject(error),
      retry: false,
      meta,
    })
    .catch(() => undefined);

describe("queryClient 전역 onError", () => {
  afterEach(() => {
    useErrorDialogStore.getState().closeErrorDialog();
  });

  it("action이 dialog인 코드는 테이블 메시지로 Dialog를 띄운다", async () => {
    await failQuery(new ApiError("USER_002", "서버 원문 메시지"));

    expect(useErrorDialogStore.getState().message).toBe(
      "진행 중인 펀딩이 끝난 뒤 탈퇴할 수 있어요.",
    );
  });

  it.each([
    ["FUNDING_026", "이미 마감 처리돼 송금 확인을 할 수 없어요."],
    ["FUNDING_028", "보태기가 마감돼서 메시지만 남았어요."],
  ])("송금 완료 표시 에러 %s는 상황에 맞는 문구를 띄운다", async (code, message) => {
    await failQuery(new ApiError(code));

    expect(useErrorDialogStore.getState().message).toBe(message);
  });

  it("테이블에 없는 코드는 기본 메시지로 Dialog를 띄운다", async () => {
    await failQuery(new ApiError("NOT_IN_TABLE"));

    expect(useErrorDialogStore.getState().message).toBe(
      "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.",
    );
  });

  it("ApiError가 아닌 에러도 기본 메시지로 Dialog를 띄운다", async () => {
    await failQuery(new TypeError("boom"));

    expect(useErrorDialogStore.getState().message).toBe(
      "일시적인 오류가 발생했어요. 잠시 후 다시 시도해주세요.",
    );
  });

  it("action이 dialog가 아닌 코드(none·inline)는 Dialog를 띄우지 않는다", async () => {
    await failQuery(new ApiError("WISH_002"));
    await failQuery(new ApiError("PRODUCT_003"));

    expect(useErrorDialogStore.getState().message).toBeNull();
  });

  it("skipGlobalError meta가 있으면 Dialog를 띄우지 않는다", async () => {
    await failQuery(new ApiError("USER_002"), { skipGlobalError: true });

    expect(useErrorDialogStore.getState().message).toBeNull();
  });

  it("quietCodes에 든 코드만 Dialog를 건너뛰고 다른 에러는 그대로 띄운다", async () => {
    await failQuery(new ApiError("FUNDING_005"), { quietCodes: ["FUNDING_005"] });
    expect(useErrorDialogStore.getState().message).toBeNull();

    await failQuery(new ApiError("UNKNOWN_ERROR"), { quietCodes: ["FUNDING_005"] });
    expect(useErrorDialogStore.getState().message).not.toBeNull();
  });

  it("운영 신호 코드만 Sentry에 보고한다", async () => {
    vi.mocked(captureException).mockClear();

    await failQuery(new ApiError("USER_002"));
    expect(captureException).not.toHaveBeenCalled();

    for (const code of ["AUTH_005", "UNKNOWN_ERROR", "USER_003"]) {
      await failQuery(new ApiError(code));
    }
    expect(captureException).toHaveBeenCalledTimes(3);
  });

  it("COMMON_001은 서버가 알려준 사유와 함께 Sentry에 보고한다", async () => {
    vi.mocked(captureException).mockClear();
    const error = new ApiError("COMMON_001", "입력값이 올바르지 않습니다.", "음성 자막 초과");

    await failQuery(error);

    expect(captureException).toHaveBeenCalledWith(error, {
      extra: { detail: "음성 자막 초과" },
    });
  });

  it("COMMON_001이 아닌 코드의 detail은 Sentry에 싣지 않는다", async () => {
    vi.mocked(captureException).mockClear();
    const error = new ApiError("UNKNOWN_ERROR", "알 수 없는 오류", "서버 내부 문자열");

    await failQuery(error);

    expect(captureException).toHaveBeenCalledWith(error, undefined);
  });
});

describe("queryClient quietRefetch", () => {
  const replace = vi.fn();
  let keySeq = 0;

  // 값이 이미 있는 쿼리를 quietRefetch meta로 다시 받다 실패시킨다
  const failRefetch = (error: Error, { hasData = true } = {}) => {
    const queryKey = ["quiet-refetch", keySeq++];
    if (hasData) queryClient.setQueryData(queryKey, "이미 보여준 값");
    return queryClient
      .fetchQuery({
        queryKey,
        queryFn: () => Promise.reject(error),
        retry: false,
        meta: { quietRefetch: true },
      })
      .catch(() => undefined);
  };

  beforeEach(() => {
    replace.mockClear();
    vi.stubGlobal("location", { ...window.location, replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    useErrorDialogStore.getState().closeErrorDialog();
  });

  it.each(["NETWORK_ERROR", "INVALID_RESPONSE"])(
    "데이터가 있고 %s면 Dialog를 띄우지 않는다",
    async code => {
      await failRefetch(new ApiError(code));

      expect(useErrorDialogStore.getState().message).toBeNull();
    },
  );

  it("데이터가 있어도 AUTH_EXPIRED면 Dialog를 띄우고 확인하면 랜딩으로 이동한다", async () => {
    await failRefetch(new ApiError("AUTH_EXPIRED"));

    expect(useErrorDialogStore.getState().message).toBe(
      "인증이 만료되었습니다. 다시 로그인해주세요.",
    );
    expect(replace).not.toHaveBeenCalled();

    useErrorDialogStore.getState().closeErrorDialog();

    expect(replace).toHaveBeenCalledWith("/");
  });

  it("데이터가 있어도 Dialog 대상 비즈니스 에러면 Dialog를 띄운다", async () => {
    await failRefetch(new ApiError("USER_002"));

    expect(useErrorDialogStore.getState().message).toBe(
      "진행 중인 펀딩이 끝난 뒤 탈퇴할 수 있어요.",
    );
  });

  it("데이터가 없으면 NETWORK_ERROR여도 Dialog를 띄운다", async () => {
    await failRefetch(new ApiError("NETWORK_ERROR"), { hasData: false });

    expect(useErrorDialogStore.getState().message).not.toBeNull();
  });
});

describe("queryClient 인증 에러 처리", () => {
  const replace = vi.fn();

  beforeEach(() => {
    replace.mockClear();
    vi.mocked(clearLoggedInCookie).mockClear();
    vi.stubGlobal("location", { ...window.location, replace });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    useErrorDialogStore.getState().closeErrorDialog();
  });

  it("AUTH_EXPIRED는 Dialog 확인 시 토큰·isLoggedIn을 지우고 '/'로 이동한다", async () => {
    useAuthStore.getState().setAccessToken("token");
    await failQuery(new ApiError("AUTH_EXPIRED"));

    expect(useErrorDialogStore.getState().message).toBe(
      "인증이 만료되었습니다. 다시 로그인해주세요.",
    );
    expect(replace).not.toHaveBeenCalled();

    useErrorDialogStore.getState().closeErrorDialog();

    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(clearLoggedInCookie).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith("/");
  });

  // 화면이 직접 안내하는 조회·변경이어도 "다시 시도"로는 복구되지 않아 랜딩으로 보내야 한다
  it("skipGlobalError 조회여도 AUTH_EXPIRED면 Dialog를 띄우고 확인 시 '/'로 이동한다", async () => {
    await failQuery(new ApiError("AUTH_EXPIRED"), { skipGlobalError: true });

    expect(useErrorDialogStore.getState().message).toBe(
      "인증이 만료되었습니다. 다시 로그인해주세요.",
    );
    useErrorDialogStore.getState().closeErrorDialog();
    expect(replace).toHaveBeenCalledWith("/");
  });

  it("skipGlobalError 변경 요청이어도 AUTH_EXPIRED면 Dialog를 띄운다", async () => {
    await new MutationObserver(queryClient, {
      mutationFn: () => Promise.reject(new ApiError("AUTH_EXPIRED")),
      meta: { skipGlobalError: true },
    })
      .mutate()
      .catch(() => undefined);

    expect(useErrorDialogStore.getState().message).toBe(
      "인증이 만료되었습니다. 다시 로그인해주세요.",
    );
  });

  it("공유 링크에서 AUTH_EXPIRED가 나면 Dialog 확인 시 그 경로를 로그인 복귀 경로로 남긴다", async () => {
    sessionStorage.clear();
    vi.stubGlobal("location", {
      ...window.location,
      pathname: "/share/abc",
      search: "?member=guest",
      replace,
    });
    await failQuery(new ApiError("AUTH_EXPIRED"));
    useErrorDialogStore.getState().closeErrorDialog();

    expect(consumeLoginReturnPath()).toBe("/share/abc?member=guest");
  });

  it("공유 링크가 아니면 복귀 경로를 남기지 않는다", async () => {
    sessionStorage.clear();
    await failQuery(new ApiError("AUTH_EXPIRED"));
    useErrorDialogStore.getState().closeErrorDialog();

    expect(consumeLoginReturnPath()).toBeNull();
  });

  it("AUTH_EXPIRED가 동시에 여러 건 나도 Dialog 확인 시 이동은 1회만 한다", async () => {
    await Promise.all([
      failQuery(new ApiError("AUTH_EXPIRED")),
      failQuery(new ApiError("AUTH_EXPIRED")),
    ]);
    useErrorDialogStore.getState().closeErrorDialog();
    useErrorDialogStore.getState().closeErrorDialog();

    expect(replace).toHaveBeenCalledTimes(1);
  });

  it("REISSUE_UNAVAILABLE는 Dialog만 띄우고 확인해도 이동하지 않는다", async () => {
    await failQuery(new ApiError("REISSUE_UNAVAILABLE"));
    useErrorDialogStore.getState().closeErrorDialog();

    expect(replace).not.toHaveBeenCalled();
    expect(clearLoggedInCookie).not.toHaveBeenCalled();
  });

  it("SIGNED_OUT은 Dialog를 띄우지 않고 이동하지도 않는다", async () => {
    await failQuery(new ApiError("SIGNED_OUT"));

    expect(useErrorDialogStore.getState().message).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("queryClient 기본 retry", () => {
  const countCalls = async (error: Error) => {
    const queryFn = vi.fn().mockRejectedValue(error);
    await queryClient
      .fetchQuery({
        queryKey: [Math.random()],
        queryFn,
        retryDelay: 0,
        meta: { skipGlobalError: true },
      })
      .catch(() => {});
    return queryFn.mock.calls.length;
  };

  it.each(["NETWORK_ERROR", "INVALID_RESPONSE", "COMMON_500"])(
    "일시 장애인 %s는 3번까지 다시 시도한다",
    async code => {
      expect(await countCalls(new ApiError(code))).toBe(4);
    },
  );

  it("timeout처럼 ApiError가 아닌 에러도 3번까지 다시 시도한다", async () => {
    expect(await countCalls(new TypeError("boom"))).toBe(4);
  });

  it.each([
    "WISH_002",
    "FUNDING_005",
    "AUTH_002",
    "AUTH_EXPIRED",
    "REISSUE_UNAVAILABLE",
    "SIGNED_OUT",
  ])("다시 호출해도 결과가 같은 %s는 1회만 호출한다", async code => {
    expect(await countCalls(new ApiError(code))).toBe(1);
  });
});
