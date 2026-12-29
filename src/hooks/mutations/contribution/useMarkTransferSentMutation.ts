import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { fundingDetailQueryKey } from "@/hooks/queries/funding/useFundingDetailQuery";
import { myContributionsQueryKey } from "@/hooks/queries/contribution/useMyContributionsQuery";

export const useMarkTransferSentMutation = (shareKey: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ contributionId }: { contributionId: number }) =>
      contributionService.markTransferSent(shareKey, contributionId),
    // 송금 확인 대기분이 달성률에 잡히므로 펀딩 상세도 함께 다시 조회한다. 실패도 마감 등 서버 상태가 바뀐 결과일 수 있다
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: myContributionsQueryKey(shareKey) }),
        queryClient.invalidateQueries({ queryKey: fundingDetailQueryKey(shareKey), exact: true }),
      ]),
  });
};
