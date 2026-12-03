import { useEffect, useState } from "react";

import { useKakaoLoginUriMutation } from "@/hooks/mutations/auth/useKakaoLoginUriMutation";
import { handleKakaoLoginClick } from "@/utils/auth/handleKakaoLoginClick";

export const useKakaoLogin = () => {
  const { mutate } = useKakaoLoginUriMutation();
  // 요청이 성공해도 카카오 화면으로 바뀌기 전까지 잠가 둔다. 실패 때만 푼다
  const [isLocked, setIsLocked] = useState(false);

  // 카카오에서 뒤로 오면 브라우저가 화면을 그대로 복원해(bfcache) 잠금이 남는다
  useEffect(() => {
    const unlock = (event: PageTransitionEvent) => {
      if (event.persisted) setIsLocked(false);
    };
    window.addEventListener("pageshow", unlock);
    return () => window.removeEventListener("pageshow", unlock);
  }, []);

  const login = (returnPath?: string) => {
    setIsLocked(true);
    handleKakaoLoginClick(mutate, returnPath, () => setIsLocked(false));
  };

  return { login, isLocked };
};
