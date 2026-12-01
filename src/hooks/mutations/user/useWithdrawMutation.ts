import { useMutation } from "@tanstack/react-query";

import { userService } from "@/apis/user/userService";
import { clearSignedOutSession } from "@/utils/auth/clearSignedOutSession";

export const useWithdrawMutation = () =>
  useMutation({
    mutationFn: userService.withdraw,
    // 호출부의 mutate 콜백은 응답 전에 화면을 떠나면 실행되지 않아, 캐시를 비우는 새로고침까지 훅에서 한다
    onSuccess: () => {
      clearSignedOutSession();
      window.location.replace("/");
    },
  });
