import { queryOptions, useQuery } from "@tanstack/react-query";

import { fundingService } from "@/apis/funding/fundingService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const fundingResultQueryKey = (fundingId: number) =>
  ["fundings", fundingId, "result"] as const;

export const fundingResultQueryOptions = (fundingId: number) =>
  queryOptions({
    queryKey: fundingResultQueryKey(fundingId),
    queryFn: () => fundingService.getResult(fundingId),
    // 홈에서 이동 직전에 받아 둔 결과를 공개 화면 진입 때 다시 요청하지 않도록 한다 (진입 직전 1분 안에 받은 결과만 재사용하므로 짧게만 믿는다)
    ...QUERY_CACHE.DYNAMIC,
  });

// quietCodes: 화면이 직접 처리하는 에러 코드. 이 코드만 전역 안내를 건너뛰고, 재시도는 끈다
export const useFundingResultQuery = (fundingId: number, enabled = true, quietCodes?: string[]) =>
  useQuery({
    ...fundingResultQueryOptions(fundingId),
    enabled,
    ...(quietCodes && { meta: { quietCodes }, retry: false }),
  });
