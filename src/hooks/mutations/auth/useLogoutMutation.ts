import { useMutation } from "@tanstack/react-query";

import { authService } from "@/apis/auth/authService";
import { clearSignedOutSession } from "@/utils/auth/clearSignedOutSession";

export const useLogoutMutation = () =>
  useMutation({
    mutationFn: authService.postLogout,
    onSuccess: clearSignedOutSession,
  });
