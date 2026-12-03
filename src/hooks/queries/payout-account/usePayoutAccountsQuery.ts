import { useQuery } from "@tanstack/react-query";

import { payoutAccountService } from "@/apis/payout-account/payoutAccountService";
import { QUERY_CACHE } from "@/constants/queryCache";

export const payoutAccountsQueryKey = ["users", "me", "payout-accounts"] as const;

export const usePayoutAccountsQuery = (enabled = true) =>
  useQuery({
    queryKey: payoutAccountsQueryKey,
    queryFn: payoutAccountService.getPayoutAccounts,
    // 본인이 계좌를 바꿀 때만 변하고 그때 mutation이 캐시를 갱신한다
    ...QUERY_CACHE.SEMI_STATIC,
    enabled,
    // 대표 계좌 채우기는 부가 기능이라 실패해도 전역 에러 다이얼로그를 띄우지 않고 버튼만 비활성으로 둔다
    meta: { skipGlobalError: true },
  });
