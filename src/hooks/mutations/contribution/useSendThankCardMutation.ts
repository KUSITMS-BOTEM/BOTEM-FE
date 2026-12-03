import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { fundingManagementQueryKey } from "@/hooks/queries/funding/useFundingManagementQuery";
import { surpriseThankCardFriendsQueryKey } from "@/hooks/queries/funding/useSurpriseThankCardFriendsQuery";
import type { SendContributionThankCardRequest } from "@/types/contribution/contribution";
import type { SurpriseThankCardFriendsResponse } from "@/types/funding/surprise";
import type { OwnerFundingDetailResponse } from "@/types/funding/ownerFundingDetail";

type SendThankCardVariables = SendContributionThankCardRequest & {
  fundingId: number;
  contributionId: number;
};

export const useSendThankCardMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fundingId, contributionId, ...body }: SendThankCardVariables) =>
      contributionService.sendThankCard(fundingId, contributionId, body),
    // 응답 전에는 FUNDING_049 실패가 있어 낙관적 갱신을 하지 않는다. 성공 뒤 캐시를 바로 바꾸고 재조회는 기다리지 않아 완료 화면이 늦지 않는다
    onSuccess: async (_data, { fundingId, contributionId }) => {
      // 전송 전에 시작된 주기 조회가 false 응답으로 방금 쓴 값을 덮지 않게 진행 중 조회를 취소한다. 취소는 네트워크 응답을 기다리지 않는다
      await Promise.all([
        queryClient.cancelQueries({ queryKey: fundingManagementQueryKey(fundingId) }),
        queryClient.cancelQueries({ queryKey: surpriseThankCardFriendsQueryKey(fundingId) }),
      ]);
      queryClient.setQueryData<OwnerFundingDetailResponse>(
        fundingManagementQueryKey(fundingId),
        old =>
          old && {
            ...old,
            participants: old.participants.map(p =>
              p.contributionId === contributionId ? { ...p, thankCardSent: true } : p,
            ),
          },
      );
      queryClient.setQueryData<SurpriseThankCardFriendsResponse>(
        surpriseThankCardFriendsQueryKey(fundingId),
        old =>
          old && {
            ...old,
            friends: old.friends.map(f =>
              f.contributionId === contributionId ? { ...f, thankCardSent: true } : f,
            ),
          },
      );
    },
  });
};
