import { QUERY_CACHE } from "@/constants/queryCache";

describe("QUERY_CACHE", () => {
  it("등급이 높을수록 신선하다고 보는 시간이 길다", () => {
    expect(QUERY_CACHE.DYNAMIC.staleTime).toBeLessThan(QUERY_CACHE.SEMI_STATIC.staleTime);
    expect(QUERY_CACHE.SEMI_STATIC.staleTime).toBeLessThan(QUERY_CACHE.STATIC.staleTime);
  });

  it("gcTime은 staleTime 이상이라 신선한 캐시가 먼저 지워지지 않는다", () => {
    for (const { staleTime, gcTime } of Object.values(QUERY_CACHE)) {
      expect(gcTime).toBeGreaterThanOrEqual(staleTime);
    }
  });
});
