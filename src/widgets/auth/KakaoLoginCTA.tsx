"use client";

import BottomCTA from "@/components/BottomCTA";
import { useKakaoLogin } from "@/hooks/mutations/auth/useKakaoLogin";
import { getLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";

export default function KakaoLoginCTA() {
  const { login, isLocked } = useKakaoLogin();

  return (
    <BottomCTA
      // safe-area-inset-bottom은 iOS 툴바가 접히면 0→34px로 변해 CTA~푸터 간격이 흔들리므로 inset 대신 고정 패딩을 쓴다.
      // 100svh는 iOS 26 플로팅 툴바 영역까지 포함해(실기기 확인) 버튼이 툴바에 가려지므로 터치 기기(브라우저 종류 무관)에서는 툴바 높이만큼(2.75rem) 위로 띄운다. 툴바가 문서 밖에 있는 브라우저에선 여백이 조금 늘 뿐이다
      className="static [&>div:last-child]:pb-(--padding-large) pointer-coarse:[&>div:last-child]:pb-[calc(var(--padding-large)+2.75rem)]"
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
