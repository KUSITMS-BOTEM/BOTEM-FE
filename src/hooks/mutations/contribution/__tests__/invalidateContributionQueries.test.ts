import { QueryClient } from "@tanstack/react-query";

import { invalidateContributionQueries } from "@/hooks/mutations/contribution/invalidateContributionQueries";
import { pendingContributionsQueryKey } from "@/hooks/queries/contribution/usePendingContributionsQuery";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { fundingResultQueryKey } from "@/hooks/queries/funding/useFundingResultQuery";
import { surpriseGiftPreparationQueryKey } from "@/hooks/queries/funding/useSurpriseGiftPreparationQuery";
import { homeFundingsQueryKey } from "@/hooks/queries/home/useHomeFundingsQuery";

const fundingKeys = (fundingId: number) => [
  fundingManagementQueryKey(fundingId),
  fundingResultQueryKey(fundingId),
  surpriseGiftPreparationQueryKey(fundingId),
  pendingContributionsQueryKey(fundingId),
];

const invalidateWithCache = (keys: (readonly unknown[])[]) => {
  const queryClient = new QueryClient();
  keys.forEach(key => queryClient.setQueryData(key, {}));

  invalidateContributionQueries(queryClient, 1);

  return keys.map(key => queryClient.getQueryState(key)?.isInvalidated);
};

describe("invalidateContributionQueries", () => {
  it("해당 펀딩의 관련 쿼리 5개를 무효화한다", () => {
    const invalidated = invalidateWithCache([homeFundingsQueryKey, ...fundingKeys(1)]);

    expect(invalidated).toEqual([true, true, true, true, true]);
  });

  it("다른 펀딩의 쿼리는 그대로 둔다", () => {
    const invalidated = invalidateWithCache(fundingKeys(2));

    expect(invalidated).toEqual([false, false, false, false]);
  });
});
