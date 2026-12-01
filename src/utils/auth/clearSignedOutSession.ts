import { useAuthStore } from "@/store/authStore";
import { useGiftChangeStore } from "@/store/giftChangeStore";
import { clearSignupFlow } from "@/utils/auth/signupFlowStorage";
import { clearWishPromptPending } from "@/utils/wish/wishPromptStorage";

// 로그아웃·탈퇴 뒤 호출부가 전체 새로고침으로 이동해 쿼리 캐시·메모리 store는 함께 비워진다.
// 새로고침에도 탭에 남는 sessionStorage만 직접 지워, 같은 탭에서 다음 계정에 이전 계정의 흐름이 이어지지 않게 한다
export function clearSignedOutSession() {
  // 새로고침 전에 끝나는 요청의 401을 인증 만료로 안내하지 않는다
  useAuthStore.getState().markSignedOut();
  useGiftChangeStore.persist.clearStorage();
  clearWishPromptPending();
  clearSignupFlow();
}
