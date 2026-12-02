import { useQuery } from "@tanstack/react-query";

import { userService } from "@/apis/user/userService";
import { QUERY_CACHE } from "@/constants/queryCache";

// 온보딩 완료 시 `users/me` 하위 캐시를 접두사로 한 번에 무효화·삭제한다
export const userMeQueryKey = ["users", "me"] as const;

export const myProfileQueryKey = [...userMeQueryKey, "profile"] as const;

// enabled=false는 비회원 화면처럼 로그인 여부가 불확실한 곳에서 401 요청을 막을 때 쓴다
export const useMyProfileQuery = (enabled = true) =>
  useQuery({
    enabled,
    queryKey: myProfileQueryKey,
    queryFn: userService.getMyProfile,
    // 프로필은 온보딩 완료·탈퇴 등 명시적 액션으로만 바뀌므로 자동 재검증 대신 수동 invalidate로 갱신한다
    ...QUERY_CACHE.STATIC,
  });
