import { useMutation, useQueryClient } from "@tanstack/react-query";

import { contributionService } from "@/apis/contribution/contributionService";
import { sentThankCardQueryKey } from "@/hooks/queries/contribution/useSentThankCardQuery";
import type { UpdateContributionThankCardRequest } from "@/types/contribution/contribution";

type UpdateThankCardVariables = UpdateContributionThankCardRequest & {
  fundingId: number;
  contributionId: number;
};

export const useUpdateThankCardMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ fundingId, contributionId, ...body }: UpdateThankCardVariables) =>
      contributionService.updateThankCard(fundingId, contributionId, body),
    // 응답이 수정된 카드라 다시 열 때 바로 바뀐 내용을 보여준다
    onSuccess: (data, { fundingId, contributionId }) =>
      queryClient.setQueryData(sentThankCardQueryKey(fundingId, contributionId), data),
  });
};
