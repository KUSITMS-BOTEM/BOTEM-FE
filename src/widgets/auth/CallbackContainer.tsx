"use client";

import { Suspense, useEffect, useRef } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import LoadingAnimation from "@/components/LoadingAnimation";
import { useKakaoLoginMutation } from "@/hooks/mutations/auth/useKakaoLoginMutation";

import { handleKakaoCallback, redirectToLandingAfterFailure } from "@/utils/auth/kakaoCallback";

const loadingView = (
  <div
    role="status"
    aria-live="polite"
    className="bg-semantic-background-dim fixed inset-0 flex items-center justify-center">
    <LoadingAnimation size="large" color="white" />
    <span className="sr-only">로그인 처리 중입니다</span>
  </div>
);

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { mutate } = useKakaoLoginMutation();
  const hasRequested = useRef(false);

  useEffect(() => {
    // 카카오 인가 code는 1회용이라, StrictMode의 effect 이중 실행으로 같은 code가 두 번 교환되는 것을 막는다.
    if (hasRequested.current) return;
    hasRequested.current = true;

    const code = searchParams.get("code");
    if (!code) {
      redirectToLandingAfterFailure(router);
      return;
    }

    // 로그인 응답을 기다리는 동안 신규 유저 화면을 미리 받는다. /home은 로그인 전에 받으면 proxy의 리다이렉트가 캐시될 수 있어 제외한다
    router.prefetch("/auth/profile-check");
    handleKakaoCallback(code, searchParams.get("state"), mutate, router);
  }, [searchParams, mutate, router]);

  return loadingView;
}

export default function CallbackContainer() {
  return (
    <Suspense fallback={loadingView}>
      <CallbackContent />
    </Suspense>
  );
}
