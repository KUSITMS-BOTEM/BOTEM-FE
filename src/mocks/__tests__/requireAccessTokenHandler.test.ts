import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";

import { requireAccessTokenHandler } from "../requireAccessTokenHandler";

const server = setupServer(
  requireAccessTokenHandler,
  http.all("*/api/*", () => new HttpResponse(null, { status: 200 })),
);

beforeAll(() => server.listen());
afterAll(() => server.close());

const getStatus = async (path: string, init?: RequestInit) =>
  (await fetch(`http://localhost${path}`, init)).status;

describe("requireAccessTokenHandler", () => {
  it("토큰 없는 요청은 401로 응답한다", async () => {
    expect(await getStatus("/api/users/me")).toBe(401);
  });

  it("토큰이 있으면 다음 핸들러로 넘긴다", async () => {
    expect(await getStatus("/api/users/me", { headers: { Authorization: "Bearer token" } })).toBe(
      200,
    );
  });

  it("인증 API와 공개 위시 프로필 조회는 토큰 없이도 넘긴다", async () => {
    expect(await getStatus("/api/auth/reissue", { method: "POST" })).toBe(200);
    expect(await getStatus("/api/wish-profiles/2")).toBe(200);
  });

  it("위시 프로필 경로라도 조회가 아니면 401로 응답한다", async () => {
    expect(await getStatus("/api/wish-profiles/2", { method: "POST" })).toBe(401);
  });
});
