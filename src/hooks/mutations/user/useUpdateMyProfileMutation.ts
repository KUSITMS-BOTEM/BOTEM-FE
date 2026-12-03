import { useMutation, useQueryClient } from "@tanstack/react-query";

import { userService } from "@/apis/user/userService";
import { myProfileQueryKey } from "@/hooks/queries/user/useMyProfileQuery";

export const useUpdateMyProfileMutation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: userService.updateMyProfile,
    // 응답이 수정된 프로필 전체라 재조회 없이 캐시를 바로 교체한다 (프로필 쿼리는 staleTime: Infinity)
    onSuccess: profile => queryClient.setQueryData(myProfileQueryKey, profile),
  });
};
