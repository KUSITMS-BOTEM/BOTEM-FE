import type { useKakaoLoginUriMutation } from "@/hooks/mutations/auth/useKakaoLoginUriMutation";
import { createKakaoOauthState, setKakaoOauthState } from "@/utils/auth/kakaoOauthState";
import { clearLoginReturnPath, setLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";
import { clearSignupFlow } from "@/utils/auth/signupFlowStorage";
import { isValidUrl } from "@/utils/isValidUrl";

type LoginUriMutate = ReturnType<typeof useKakaoLoginUriMutation>["mutate"];

const KAKAO_AUTH_HOST = "kauth.kakao.com";

// onFail은 카카오로 이동하지 못하고 이 화면에 남는 모든 경우에 부른다
export const handleKakaoLoginClick = (
  mutate: LoginUriMutate,
  returnPath?: string,
  onFail?: () => void,
) => {
  clearSignupFlow();
  if (returnPath) setLoginReturnPath(returnPath);
  else clearLoginReturnPath();

  mutate(`${window.location.origin}/auth/callback`, {
    onError: () => onFail?.(),
    onSuccess: data => {
      // 여기서 던진 예외는 onError로 가지 않아, 파싱 전에 걸러야 버튼 잠금이 풀린다
      if (!data || !isValidUrl(data.loginUri)) return onFail?.();
      const url = new URL(data.loginUri);
      // 같은 origin은 MSW가 돌려주는 mock 콜백 URL이다. 운영에서는 응답이 오염돼도 state 검증이 우회되지 않도록 카카오 host만 허용한다.
      const isMockCallback =
        process.env.NODE_ENV !== "production" &&
        process.env.NEXT_PUBLIC_MSW_ENABLED === "1" &&
        url.origin === window.location.origin;
      if (url.host !== KAKAO_AUTH_HOST && !isMockCallback) return onFail?.();

      // 카카오가 콜백에 그대로 되돌려주는 state를 심어, 공격자가 자기 code를 피해자에게 심는 login CSRF를 막는다.
      const state = createKakaoOauthState(crypto.randomUUID(), returnPath);
      url.searchParams.set("state", state);
      setKakaoOauthState(state);

      window.location.href = url.toString();
    },
  });
};
