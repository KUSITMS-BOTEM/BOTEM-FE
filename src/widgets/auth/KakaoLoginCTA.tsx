"use client";

import BottomCTA from "@/components/BottomCTA";
import { useKakaoLoginUriMutation } from "@/hooks/mutations/auth/useKakaoLoginUriMutation";
import { handleKakaoLoginClick } from "@/utils/auth/handleKakaoLoginClick";
import { getLoginReturnPath } from "@/utils/auth/loginReturnPathStorage";

export default function KakaoLoginCTA() {
  const { mutate } = useKakaoLoginUriMutation();

  return (
    <BottomCTA
      className="static"
      type="kakao"
      onClick={() => handleKakaoLoginClick(mutate, getLoginReturnPath() ?? undefined)}
      upper={
        <p className="text-semantic-text-tertiary text-center whitespace-pre-line [font:var(--semantic-label-x-small-weak)]">
          {"친구 펀딩에 보태러 왔나요?\n받은 링크로 들어가면 로그인없이 보탤 수 있어요"}
        </p>
      }
    />
  );
}
