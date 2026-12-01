import { useMutation } from "@tanstack/react-query";

import { userService } from "@/apis/user/userService";
import { clearSignedOutSession } from "@/utils/auth/clearSignedOutSession";

export const useWithdrawMutation = () =>
  useMutation({
    mutationFn: userService.withdraw,
    onSuccess: clearSignedOutSession,
  });
