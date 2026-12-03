const captureException = vi.fn();
const captureRouterTransitionStart = vi.fn();
const initSdk = vi.fn();

const mockSdk = () =>
  vi.doMock("@/lib/sentryClientInit", () => {
    initSdk();
    return { captureException, captureRouterTransitionStart };
  });

// SDK를 받았는지가 모듈 변수에 남으므로 테스트마다 모듈을 새로 불러온다
const importClient = () => import("../sentryClient");

const createRejectionEvent = (reason: unknown) =>
  Object.assign(new Event("unhandledrejection"), { reason });

describe("sentryClient", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mockSdk();
  });

  it("SDK를 받기 전에 보고한 에러도 SDK를 받은 뒤 인자 그대로 보고한다", async () => {
    const client = await importClient();
    const error = new Error("boom");

    client.captureException(error, { extra: { detail: "사유" } });

    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(error, { extra: { detail: "사유" } }),
    );
  });

  it("여러 번 불러도 SDK는 한 번만 초기화한다", async () => {
    const client = await importClient();

    await Promise.all([client.loadSentry(), client.loadSentry()]);
    await client.loadSentry();

    expect(initSdk).toHaveBeenCalledTimes(1);
  });

  it("SDK를 받기 전의 전역 에러를 처리되지 않은 에러로 보고한다", async () => {
    const client = await importClient();
    const error = new Error("early");
    client.listenEarlyErrors();

    window.dispatchEvent(new ErrorEvent("error", { error }));

    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(error, {
        mechanism: { handled: false, type: "onerror" },
      }),
    );
  });

  it("전역 에러 이벤트에 error 객체가 없으면 message를 보고한다", async () => {
    const client = await importClient();
    client.listenEarlyErrors();

    window.dispatchEvent(new ErrorEvent("error", { message: "Script error." }));

    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith("Script error.", expect.anything()),
    );
  });

  it("SDK를 받기 전에 처리되지 않은 Promise 거부를 보고한다", async () => {
    const client = await importClient();
    const reason = new Error("rejected");
    client.listenEarlyErrors();

    window.dispatchEvent(createRejectionEvent(reason));

    await vi.waitFor(() =>
      expect(captureException).toHaveBeenCalledWith(reason, {
        mechanism: { handled: false, type: "onunhandledrejection" },
      }),
    );
  });

  it("SDK를 받은 뒤의 전역 에러는 임시 리스너가 다시 보고하지 않는다", async () => {
    const client = await importClient();
    client.listenEarlyErrors();
    await client.loadSentry();

    window.dispatchEvent(new ErrorEvent("error", { message: "late" }));
    window.dispatchEvent(createRejectionEvent("late"));
    // 잘못 보고했다면 이 호출보다 먼저 기록된다
    client.captureException("마지막");

    await vi.waitFor(() => expect(captureException).toHaveBeenCalledWith("마지막"));
    expect(captureException).toHaveBeenCalledTimes(1);
  });

  it("화면 전환은 SDK를 받기 전에는 로드를 시작하지 않고 받은 뒤에는 전달한다", async () => {
    const client = await importClient();

    client.captureRouterTransitionStart("/friends", "push");
    await new Promise(resolve => setTimeout(resolve));
    expect(initSdk).not.toHaveBeenCalled();

    await client.loadSentry();
    client.captureRouterTransitionStart("/my", "push");

    await vi.waitFor(() =>
      expect(captureRouterTransitionStart).toHaveBeenCalledExactlyOnceWith("/my", "push"),
    );
  });

  it("SDK를 받지 못해도 예외를 던지지 않고 다음 호출에서 다시 받는다", async () => {
    // 여기서 doMock을 또 부르면 beforeEach의 mock과 등록 순서가 뒤바뀔 수 있어 첫 로드만 실패시킨다
    initSdk.mockImplementationOnce(() => {
      throw new Error("ChunkLoadError");
    });
    const client = await importClient();

    expect(() => client.captureException(new Error("첫 번째"))).not.toThrow();
    await expect(client.loadSentry()).rejects.toThrow();
    expect(captureException).not.toHaveBeenCalled();

    const error = new Error("두 번째");
    client.captureException(error);

    await vi.waitFor(() => expect(captureException).toHaveBeenCalledExactlyOnceWith(error));
  });
});
