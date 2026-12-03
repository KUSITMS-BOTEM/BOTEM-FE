import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

const BASE_URL = "http://backend.test";
const server = setupServer();

// base64url(JSON) 조립 — 서명은 없어도 되는 순수 exp 클레임 디코딩 테스트용
function makeJwt(exp: number) {
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  return `header.${payload}.signature`;
}

const EXPIRED_TOKEN = makeJwt(Math.floor(Date.now() / 1000) - 60);
const VALID_TOKEN = makeJwt(Math.floor(Date.now() / 1000) + 3600);

let clientApi: (typeof import("../client"))["clientApi"];
let useAuthStore: (typeof import("@/store/authStore"))["useAuthStore"];

beforeAll(async () => {
  // getAuthUrl이 production 분기에서만 절대 URL(BASE_URL)을 쓰므로, 테스트는 운영 경로로 고정해 검증한다.
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", BASE_URL);
  vi.stubEnv("NODE_ENV", "production");
  server.listen({ onUnhandledFrame: "error" });
  ({ clientApi } = await import("../client"));
  ({ useAuthStore } = await import("@/store/authStore"));
});

afterEach(() => {
  server.resetHandlers();
  useAuthStore.setState({ accessToken: null, signedOut: false });
});

afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});

describe("clientApi", () => {
  it("성공 응답이면 data를 반환한다", async () => {
    server.use(
      http.get(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json({ success: true, data: { id: 1 }, error: null }),
      ),
    );

    await expect(clientApi.get("/seed-pools")).resolves.toEqual({ id: 1 });
  });

  it("success:false 응답이면 ApiError를 던진다", async () => {
    server.use(
      http.get(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json({
          success: false,
          data: null,
          error: { code: "NOT_FOUND", message: "없음" },
        }),
      ),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("서버가 알려준 거절 사유(detail)를 ApiError에 담는다", async () => {
    server.use(
      http.post(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json(
          {
            success: false,
            data: null,
            error: { code: "COMMON_001", message: "입력값 오류", detail: "message: 초과" },
          },
          { status: 400 },
        ),
      ),
    );

    await expect(clientApi.post("/seed-pools")).rejects.toMatchObject({
      code: "COMMON_001",
      detail: "message: 초과",
    });
  });

  it("네트워크 에러면 ApiError(NETWORK_ERROR)로 변환한다", async () => {
    server.use(http.get(`${BASE_URL}/seed-pools`, () => HttpResponse.error()));

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "NETWORK_ERROR" });
  });

  it("accessToken이 만료 상태면 요청 전 선제적으로 재발급하고 새 토큰을 헤더에 싣는다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
    let receivedAuth: string | null = null;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () =>
        HttpResponse.json({ success: true, data: { accessToken: VALID_TOKEN }, error: null }),
      ),
      http.get(`${BASE_URL}/seed-pools`, ({ request }) => {
        receivedAuth = request.headers.get("authorization");
        return HttpResponse.json({ success: true, data: null, error: null });
      }),
    );

    await clientApi.get("/seed-pools");

    expect(receivedAuth).toBe(`Bearer ${VALID_TOKEN}`);
    expect(useAuthStore.getState().accessToken).toBe(VALID_TOKEN);
  });

  it("401 응답을 받으면 재발급 후 원요청을 새 토큰으로 재시도한다", async () => {
    useAuthStore.getState().setAccessToken(VALID_TOKEN);
    let callCount = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () =>
        HttpResponse.json({ success: true, data: { accessToken: "refreshed-token" }, error: null }),
      ),
      http.get(`${BASE_URL}/seed-pools`, ({ request }) => {
        callCount += 1;
        if (callCount === 1) return new HttpResponse(null, { status: 401 });

        expect(request.headers.get("authorization")).toBe("Bearer refreshed-token");
        return HttpResponse.json({ success: true, data: { id: 2 }, error: null });
      }),
    );

    await expect(clientApi.get("/seed-pools")).resolves.toEqual({ id: 2 });
    expect(callCount).toBe(2);
  });

  it("401 이후 재발급도 실패하면 AUTH_EXPIRED로 통일되고 accessToken이 지워진다", async () => {
    useAuthStore.getState().setAccessToken(VALID_TOKEN);

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () =>
        HttpResponse.json({
          success: false,
          data: null,
          error: { code: "REISSUE_FAILED", message: "실패" },
        }),
      ),
      http.get(`${BASE_URL}/seed-pools`, () => new HttpResponse(null, { status: 401 })),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("만료된 토큰으로 선제 재발급 자체가 실패해도 AUTH_EXPIRED로 통일되고 accessToken이 지워진다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () =>
        HttpResponse.json({
          success: false,
          data: null,
          error: { code: "REISSUE_FAILED", message: "실패" },
        }),
      ),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
    expect(useAuthStore.getState().accessToken).toBeNull();
  });
});

describe("reissue 실패 유형 구분", () => {
  const rejectedBody = {
    success: false,
    data: null,
    error: { code: "AUTH_001", message: "유효하지 않은 인증 정보입니다." },
  };

  it.each([401, 403])(
    "reissue가 %i이면 인증 거부로 보고 AUTH_EXPIRED + accessToken 삭제",
    async status => {
      useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
      let reissueCalls = 0;

      server.use(
        http.post(`${BASE_URL}/api/auth/reissue`, () => {
          reissueCalls += 1;
          return HttpResponse.json(rejectedBody, { status });
        }),
      );

      await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
      expect(reissueCalls).toBe(1);
      expect(useAuthStore.getState().accessToken).toBeNull();
    },
  );

  it("reissue가 5xx면 1회 재시도 후에도 실패 시 REISSUE_UNAVAILABLE이고 accessToken은 유지한다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
    let reissueCalls = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCalls += 1;
        return HttpResponse.json(
          { success: false, data: null, error: { code: "COMMON_500", message: "서버 오류" } },
          { status: 500 },
        );
      }),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({
      code: "REISSUE_UNAVAILABLE",
    });
    expect(reissueCalls).toBe(2);
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
  });

  it.each([408, 429])("reissue가 %i이면 일시 장애로 보고 accessToken은 유지한다", async status => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);

    server.use(http.post(`${BASE_URL}/api/auth/reissue`, () => new HttpResponse(null, { status })));

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({
      code: "REISSUE_UNAVAILABLE",
    });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
  });

  it("reissue가 HTML 본문의 4xx(게이트웨이)면 일시 장애로 보고 accessToken은 유지한다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);

    server.use(
      http.post(
        `${BASE_URL}/api/auth/reissue`,
        () => new HttpResponse("<html>Not Found</html>", { status: 404 }),
      ),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({
      code: "REISSUE_UNAVAILABLE",
    });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
  });

  it("reissue가 본문 없는 401이면 여전히 인증 거부로 AUTH_EXPIRED 처리한다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => new HttpResponse(null, { status: 401 })),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it("동시 요청이 재시도 경로를 거쳐도 reissue는 요청당 최대 2회(원시도+재시도)만 나간다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
    let reissueCalls = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCalls += 1;
        if (reissueCalls === 1) return new HttpResponse(null, { status: 503 });
        return HttpResponse.json({
          success: true,
          data: { accessToken: VALID_TOKEN },
          error: null,
        });
      }),
      http.get(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json({ success: true, data: { id: 4 }, error: null }),
      ),
    );

    await expect(
      Promise.all([clientApi.get("/seed-pools"), clientApi.get("/seed-pools")]),
    ).resolves.toEqual([{ id: 4 }, { id: 4 }]);
    expect(reissueCalls).toBe(2);
  });

  it("reissue가 네트워크 오류면 REISSUE_UNAVAILABLE이고 accessToken은 유지한다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);

    server.use(http.post(`${BASE_URL}/api/auth/reissue`, () => HttpResponse.error()));

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({
      code: "REISSUE_UNAVAILABLE",
    });
    expect(useAuthStore.getState().accessToken).toBe(EXPIRED_TOKEN);
  });

  it("reissue가 5xx 후 재시도에서 성공하면 요청이 정상 완료된다", async () => {
    useAuthStore.getState().setAccessToken(EXPIRED_TOKEN);
    let reissueCalls = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCalls += 1;
        if (reissueCalls === 1) return new HttpResponse(null, { status: 503 });
        return HttpResponse.json({
          success: true,
          data: { accessToken: VALID_TOKEN },
          error: null,
        });
      }),
      http.get(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json({ success: true, data: { id: 3 }, error: null }),
      ),
    );

    await expect(clientApi.get("/seed-pools")).resolves.toEqual({ id: 3 });
    expect(useAuthStore.getState().accessToken).toBe(VALID_TOKEN);
  });
});

describe("직접 로그아웃·탈퇴한 뒤의 401", () => {
  it("남은 조회가 401을 받아도 재발급하지 않고 인증 만료가 아닌 SIGNED_OUT으로 끝난다", async () => {
    useAuthStore.getState().markSignedOut();
    let reissueCount = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCount += 1;
        return new HttpResponse(null, { status: 401 });
      }),
      http.get(`${BASE_URL}/seed-pools`, () => new HttpResponse(null, { status: 401 })),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "SIGNED_OUT" });
    expect(reissueCount).toBe(0);
  });

  it("다시 로그인해 토큰을 받으면 이후 401은 평소처럼 재발급을 시도한다", async () => {
    useAuthStore.getState().markSignedOut();
    useAuthStore.getState().setAccessToken(VALID_TOKEN);

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => new HttpResponse(null, { status: 401 })),
      http.get(`${BASE_URL}/seed-pools`, () => new HttpResponse(null, { status: 401 })),
    );

    await expect(clientApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
  });
});

describe("새로고침 직후 메모리에 토큰이 없을 때", () => {
  // 세션 표시는 모듈 변수라 다른 테스트에 남지 않도록 모듈을 새로 불러온다
  const loadFreshClient = async () => {
    vi.resetModules();
    const client = await import("../client");
    const { useAuthStore: freshAuthStore } = await import("@/store/authStore");
    return { ...client, freshAuthStore };
  };

  it("로그인 화면이면 첫 요청 전에 재발급을 한 번만 하고 401 없이 새 토큰을 싣는다", async () => {
    const { clientApi: freshApi, markSessionStarted } = await loadFreshClient();
    markSessionStarted();
    let reissueCount = 0;
    const receivedAuth: (string | null)[] = [];

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCount += 1;
        return HttpResponse.json({
          success: true,
          data: { accessToken: VALID_TOKEN },
          error: null,
        });
      }),
      http.get(`${BASE_URL}/seed-pools`, ({ request }) => {
        receivedAuth.push(request.headers.get("authorization"));
        return HttpResponse.json({ success: true, data: null, error: null });
      }),
    );

    await Promise.all([freshApi.get("/seed-pools"), freshApi.get("/seed-pools")]);

    expect(reissueCount).toBe(1);
    expect(receivedAuth).toEqual([`Bearer ${VALID_TOKEN}`, `Bearer ${VALID_TOKEN}`]);
  });

  it("로그인 화면 표시가 없으면(게스트) 재발급 없이 토큰 없이 보낸다", async () => {
    const { clientApi: freshApi } = await loadFreshClient();
    let reissueCount = 0;
    let receivedAuth: string | null = "unset";

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCount += 1;
        return new HttpResponse(null, { status: 401 });
      }),
      http.get(`${BASE_URL}/seed-pools`, ({ request }) => {
        receivedAuth = request.headers.get("authorization");
        return HttpResponse.json({ success: true, data: { id: 1 }, error: null });
      }),
    );

    await expect(freshApi.get("/seed-pools")).resolves.toEqual({ id: 1 });
    expect(reissueCount).toBe(0);
    expect(receivedAuth).toBeNull();
  });

  it("직접 로그아웃한 뒤에는 로그인 화면 표시가 있어도 재발급 없이 보낸다", async () => {
    const { clientApi: freshApi, markSessionStarted, freshAuthStore } = await loadFreshClient();
    markSessionStarted();
    freshAuthStore.getState().markSignedOut();
    let reissueCount = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCount += 1;
        return new HttpResponse(null, { status: 401 });
      }),
      http.get(`${BASE_URL}/seed-pools`, () =>
        HttpResponse.json({ success: true, data: { id: 1 }, error: null }),
      ),
    );

    await expect(freshApi.get("/seed-pools")).resolves.toEqual({ id: 1 });
    expect(reissueCount).toBe(0);
  });

  it("선제 재발급이 거부되면 AUTH_EXPIRED로 끝나고 원요청은 보내지 않는다", async () => {
    const { clientApi: freshApi, markSessionStarted } = await loadFreshClient();
    markSessionStarted();
    let requestCount = 0;

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => new HttpResponse(null, { status: 401 })),
      http.get(`${BASE_URL}/seed-pools`, () => {
        requestCount += 1;
        return HttpResponse.json({ success: true, data: null, error: null });
      }),
    );

    await expect(freshApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
    expect(requestCount).toBe(0);
  });

  it("재발급이 거부된 뒤에는 세션 표시가 다시 켜져도 재발급 없이 토큰 없이 보낸다(게스트 /share 등)", async () => {
    const { clientApi: freshApi, markSessionStarted } = await loadFreshClient();
    markSessionStarted();
    let reissueCount = 0;
    const receivedAuth: (string | null)[] = [];

    server.use(
      http.post(`${BASE_URL}/api/auth/reissue`, () => {
        reissueCount += 1;
        return new HttpResponse(null, { status: 401 });
      }),
      http.get(`${BASE_URL}/seed-pools`, ({ request }) => {
        receivedAuth.push(request.headers.get("authorization"));
        return HttpResponse.json({ success: true, data: { id: 1 }, error: null });
      }),
    );

    await expect(freshApi.get("/seed-pools")).rejects.toMatchObject({ code: "AUTH_EXPIRED" });
    // (afterLogin) 레이아웃이 다시 렌더되면 또 불린다
    markSessionStarted();

    await expect(freshApi.get("/seed-pools")).resolves.toEqual({ id: 1 });
    expect(reissueCount).toBe(1);
    expect(receivedAuth).toEqual([null]);
  });
});
