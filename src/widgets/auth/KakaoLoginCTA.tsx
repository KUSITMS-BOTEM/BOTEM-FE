"use client";

import BottomCTA from "@/components/BottomCTA";
import { useKakaoLogin } from "@/hooks/mutations/auth/useKakaoLogin";
import { getLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";

export default function KakaoLoginCTA() {
  const { login, isLocked } = useKakaoLogin();

  return (
    <BottomCTA
      // safe-area-inset-bottom은 iOS 툴바가 접히면 0→34px로 변해 CTA~푸터 간격이 흔들리므로, 푸터가 아래에 있는 이 CTA는 inset 없이 고정 패딩만 쓴다
      className="static [&>div:last-child]:pb-(--padding-large)"
      type="kakao"
      isLoading={isLocked}
      onClick={() => login(getLoginReturnPath() ?? undefined)}
      upper={
        <p className="text-semantic-text-tertiary text-center whitespace-pre-line [font:var(--semantic-label-x-small-weak)]">
          {"친구 펀딩에 보태러 왔나요?\n받은 링크로 들어가면 로그인없이 보탤 수 있어요"}
        </p>
      }
    />
  );
}
