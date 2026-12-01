import { useAuthStore } from "@/store/authStore";
import { useGiftChangeStore } from "@/store/giftChangeStore";
import { clearSignedOutSession } from "@/utils/auth/clearSignedOutSession";
import { getSignupFlow, setSignupFlow } from "@/utils/auth/signupFlowStorage";
import { consumeWishPromptPending, markWishPromptPending } from "@/utils/wish/wishPromptStorage";

describe("clearSignedOutSession", () => {
  beforeEach(() => sessionStorage.clear());

  it("accessToken을 지우고 사용자가 직접 세션을 끝냈음을 남긴다", () => {
    useAuthStore.getState().setAccessToken("access-token");

    clearSignedOutSession();

    expect(useAuthStore.getState()).toMatchObject({ accessToken: null, signedOut: true });
  });

  it("새로고침에도 탭에 남는 선물 바꾸기·위시 안내·회원가입 흐름을 지운다", () => {
    useGiftChangeStore.getState().start(7, null);
    markWishPromptPending();
    setSignupFlow({ step: "profile", nickname: "지유" });

    clearSignedOutSession();

    expect(sessionStorage.getItem("botem-gift-change")).toBeNull();
    expect(consumeWishPromptPending()).toBe(false);
    expect(getSignupFlow()).toBeNull();
  });
});
