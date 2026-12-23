import { setupServer } from "msw/node";
import { toMockShareKey } from "@/mocks/mockShareKey";

import {
  fundingHandlers,
  MOCK_CANCELLED_FUNDING_ID,
  MOCK_GIFT_VERIFIED_FUNDING_ID,
  MOCK_SERVER_ERROR_FUNDING_ID,
  MOCK_SURPRISE_ACHIEVED_ID,
} from "@/apis/funding/fundingService.msw";
import { MOCK_FAILURE_COOKIE } from "@/mocks/mockFailure";

const server = setupServer(...fundingHandlers);

beforeAll(() => server.listen());
afterAll(() => server.close());

const getResult = async (fundingId: number | string) => {
  const response = await fetch(`http://localhost/api/fundings/${fundingId}/result`);
  return response.json();
};

describe("fundingHandlers POST /close", () => {
  it.each([
    [14, "CANCELLED"],
    [12, "CLOSED"],
  ])("펀딩 %i의 마감 요청은 %s 상태를 반환한다", async (fundingId, status) => {
    const response = await fetch(`http://localhost/api/fundings/${fundingId}/close`, {
      method: "POST",
    });

    expect((await response.json()).data.status).toBe(status);
  });
});

describe("fundingHandlers GET /result", () => {
  it("펀딩 12는 5명이 보탠 목표 미달성(100% 미만) 결과를 반환한다", async () => {
    const body = await getResult(12);

    expect(body.data.participantCount).toBe(5);
    expect(body.data.contributions).toHaveLength(5);
    expect(body.data.confirmedAmount).toBe(215000);
    expect(body.data.achievementPercentage).toBeLessThan(100);
    expect(body.data.resultOpenedAt).toBeNull();
  });

  it("펀딩 13은 8명이 보탠 목표 달성(100% 이상) 결과를 반환한다", async () => {
    const body = await getResult(13);

    expect(body.data.participantCount).toBe(8);
    expect(body.data.confirmedAmount).toBe(429000);
    expect(body.data.achievementPercentage).toBeGreaterThanOrEqual(100);
    expect(body.data.targetReached).toBe(true);
  });

  it("목록에 없는 펀딩 id는 참여자 0명의 빈 결과를 반환한다", async () => {
    const body = await getResult(999);

    expect(body.data.fundingId).toBe(999);
    expect(body.data.participantCount).toBe(0);
    expect(body.data.messageCount).toBe(0);
    expect(body.data.contributions).toEqual([]);
  });

  it("응답이 success true, error null인 ApiResponse 형태다", async () => {
    const body = await getResult(12);

    expect(body.success).toBe(true);
    expect(body.error).toBeNull();
  });
});

describe("fundingHandlers POST /result/open", () => {
  it("조회와 같은 결과에 열람 시각을 채워 반환한다", async () => {
    const response = await fetch("http://localhost/api/fundings/13/result/open", {
      method: "POST",
    });
    const body = await response.json();

    expect(body.success).toBe(true);
    expect(body.data.fundingId).toBe(13);
    expect(body.data.participantCount).toBe(8);
    expect(body.data.resultOpenedAt).not.toBeNull();
  });
});

describe("fundingHandlers GET /management", () => {
  const getManagement = async (fundingId: number) => {
    const response = await fetch(`http://localhost/api/fundings/${fundingId}/management`);
    return response.json();
  };

  it("상품 정보와 구매 링크, 마감 일시를 반환한다", async () => {
    const management = await getManagement(13);

    expect(management.success).toBe(true);
    expect(management.data.product.name).toEqual(expect.any(String));
    expect(management.data.product.url).toMatch(/^https:\/\//);
    expect(management.data.deadline).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("목표에 못 미친 펀딩만 연장할 수 있다", async () => {
    const [underTarget, reached] = await Promise.all([getManagement(12), getManagement(13)]);

    expect(underTarget.data.actions.canExtend).toBe(true);
    expect(reached.data.actions.canExtend).toBe(false);
  });
});

describe("fundingHandlers POST /api/fundings", () => {
  it("ApiResponse 형태로 개설된 펀딩의 fundingId·type·status·shareUrl을 반환한다", async () => {
    const response = await fetch("http://localhost/api/fundings", { method: "POST", body: "{}" });
    const body = await response.json();

    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      fundingId: expect.any(Number),
      shareKey: expect.any(String),
      type: "BIRTHDAY",
      status: "FUNDING",
      shareUrl: expect.any(String),
    });
  });
});

describe("fundingHandlers 상품 변경·기간 연장", () => {
  const send = (method: "PATCH" | "POST", path: string, body: unknown) =>
    fetch(`http://localhost${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  const getManagementOf = (fundingId: number) =>
    fetch(`http://localhost/api/fundings/${fundingId}/management`).then(response =>
      response.json(),
    );

  it("상품을 바꾸면 관리 상세의 상품과 변경 여부에 반영된다", async () => {
    const changed = await (await send("PATCH", "/api/fundings/16/product", { wishId: 1 })).json();
    const management = await getManagementOf(16);

    expect(changed.data.product.name).toBe("에어팟 프로 3");
    expect(management.data.product.name).toBe("에어팟 프로 3");
    expect(management.data.productChanged).toBe(true);
  });

  it("없는 위시로 바꾸면 404(WISH_002)를 돌려준다", async () => {
    const response = await send("PATCH", "/api/fundings/17/product", { wishId: 999 });
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("WISH_002");
  });

  it("연장하면 새 마감일이 반영되고 다시 연장할 수 없다", async () => {
    await send("POST", "/api/fundings/12/extension", { newDeadline: "2026-11-30" });
    const management = await getManagementOf(12);

    expect(management.data.deadline.startsWith("2026-11-30")).toBe(true);
    expect(management.data.extended).toBe(true);
    expect(management.data.actions.canExtend).toBe(false);
  });
});

describe("fundingHandlers POST /api/fundings/surprise", () => {
  it("ApiResponse 형태로 SURPRISE 타입의 fundingId·status·shareUrl을 반환한다", async () => {
    const response = await fetch("http://localhost/api/fundings/surprise", {
      method: "POST",
      body: "{}",
    });
    const body = await response.json();

    expect(body.success).toBe(true);
    expect(body.data).toEqual({
      fundingId: expect.any(Number),
      shareKey: expect.any(String),
      type: "SURPRISE",
      status: "FUNDING",
      shareUrl: expect.any(String),
      deadline: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T23:59:59/),
      revealAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T00:00:00$/),
    });
  });

  describe("펀딩 상세 조회", () => {
    const getDetail = async (fundingId: number, headers?: HeadersInit) => {
      const response = await fetch(
        `http://localhost/api/fundings/share/${toMockShareKey(fundingId)}`,
        { headers },
      );
      return response.json();
    };

    it("요청한 펀딩 id를 돌려주고 토큰이 없으면 ownerPreview는 false다", async () => {
      const body = await getDetail(99);

      expect(body.data.fundingId).toBe(99);
      expect(body.data.ownerPreview).toBe(false);
    });

    it("토큰을 붙인 id 99 조회만 ownerPreview가 true다", async () => {
      const headers = { Authorization: "Bearer token" };

      expect((await getDetail(99, headers)).data.ownerPreview).toBe(true);
      expect((await getDetail(15, headers)).data.ownerPreview).toBe(true);
      expect((await getDetail(12, headers)).data.ownerPreview).toBe(false);
    });

    it("서프라이즈 id 98은 토큰이 없으면 200, 받는 사람(토큰)이면 403 FUNDING_046이다", async () => {
      const guest = await getDetail(98);
      expect(guest.data).toMatchObject({ type: "SURPRISE", revealAt: "2026-12-25T00:00:00" });

      const response = await fetch(`http://localhost/api/fundings/share/${toMockShareKey(98)}`, {
        headers: { Authorization: "Bearer token" },
      });
      expect(response.status).toBe(403);
      expect((await response.json()).error.code).toBe("FUNDING_046");
    });

    it("숫자만 있는 공유 키도 펀딩 id로 읽는다", async () => {
      const response = await fetch("http://localhost/api/fundings/share/97");

      expect((await response.json()).data).toMatchObject({ type: "SURPRISE", fundingId: 97 });
    });

    it("서프라이즈 id 97은 토큰이 있어도 참여자라 200이다", async () => {
      const body = await getDetail(97, { Authorization: "Bearer token" });

      expect(body.data).toMatchObject({ type: "SURPRISE", fundingId: 97 });
    });

    it.each([
      ["펀딩 id로 읽을 수 없는 키", "unknown-key"],
      ["취소된 펀딩의 키", toMockShareKey(MOCK_CANCELLED_FUNDING_ID)],
    ])("%s는 404 FUNDING_002다", async (_, shareKey) => {
      const response = await fetch(`http://localhost/api/fundings/share/${shareKey}`);

      expect(response.status).toBe(404);
      expect((await response.json()).error.code).toBe("FUNDING_002");
    });

    it("인증 완료 id는 저장된 기록 없이도 선물 인증이 채워지고, 다른 펀딩은 비어 있다", async () => {
      const verified = await getDetail(MOCK_GIFT_VERIFIED_FUNDING_ID);

      expect(verified.data.giftVerification).toEqual({
        imageUrl: expect.stringMatching(/^https?:\/\/[^/]+\/\S+\.webp$/),
        thankYouMessage: expect.any(String),
        completedAt: expect.any(String),
      });
      expect((await getDetail(12)).data.giftVerification).toBeNull();
    });

    it("서버 오류용 id는 500으로 응답한다", async () => {
      const response = await fetch(
        `http://localhost/api/fundings/share/${toMockShareKey(MOCK_SERVER_ERROR_FUNDING_ID)}`,
      );

      expect(response.status).toBe(500);
    });
  });
});

describe("GET management 실패 쿠키", () => {
  afterEach(() => {
    document.cookie = `${MOCK_FAILURE_COOKIE}=; path=/; max-age=0`;
  });

  it("funding-management 실패 쿠키가 있으면 500으로 응답한다", async () => {
    document.cookie = `${MOCK_FAILURE_COOKIE}=funding-management; path=/`;

    const response = await fetch("http://localhost/api/fundings/16/management");

    expect(response.status).toBe(500);
  });
});

describe("GET management 핸들러", () => {
  const getManagement = async (fundingId: number) => {
    const response = await fetch(`http://localhost/api/fundings/${fundingId}/management`);
    return { status: response.status, body: await response.json() };
  };

  it.each([
    [18, "TARGET_REACHED", 100, 2],
    [17, "IN_PROGRESS", 30, 2],
    [13, "CLOSED", 100, 0],
    [16, "IN_PROGRESS", 10, 0],
    [14, "NO_PARTICIPANTS", 0, 0],
  ])(
    "펀딩 %i는 %s 상태, 확정 %i%%, 확인 대기 %i건으로 응답한다",
    async (fundingId, state, confirmed, pending) => {
      const { body } = await getManagement(fundingId);

      expect(body.data).toMatchObject({
        fundingId,
        managementState: state,
        confirmedPercentage: confirmed,
        pendingContributionCount: pending,
      });
    },
  );

  it("목업에 없는 펀딩은 404 FUNDING_002를 반환한다", async () => {
    const { status, body } = await getManagement(999);

    expect(status).toBe(404);
    expect(body.error.code).toBe("FUNDING_002");
  });

  it("서프라이즈는 개설자에게만 응답하고, 선물을 고른 받는 사람에게는 403 FUNDING_003을 반환한다", async () => {
    expect((await getManagement(22)).status).toBe(200);

    await fetch("http://localhost/api/fundings/22/gift-choice", { method: "POST" });
    const { status, body } = await getManagement(22);

    expect(status).toBe(403);
    expect(body.error.code).toBe("FUNDING_003");
  });
});

describe("fundingHandlers GET /surprise", () => {
  const getSurprise = async (fundingId: number) => {
    const response = await fetch(`http://localhost/api/fundings/${fundingId}/surprise`);
    return (await response.json()).data;
  };

  it("목표 달성 서프라이즈 id는 목표 금액을 모두 모은 100%로 응답한다", async () => {
    const data = await getSurprise(MOCK_SURPRISE_ACHIEVED_ID);

    expect(data).toMatchObject({ confirmedAmount: 459000, confirmedPercentage: 100 });
  });

  it("그 밖의 서프라이즈는 목표에 못 미친 91%로 응답한다", async () => {
    const data = await getSurprise(22);

    expect(data).toMatchObject({ confirmedAmount: 420000, confirmedPercentage: 91 });
  });
});
