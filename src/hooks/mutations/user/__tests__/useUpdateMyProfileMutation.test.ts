import { createElement, type ReactNode } from "react";

import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { userService } from "@/apis/user/userService";
import { myProfileQueryKey } from "@/hooks/queries/user/useMyProfileQuery";
import { useUpdateMyProfileMutation } from "@/hooks/mutations/user/useUpdateMyProfileMutation";
import { queryClient as appQueryClient } from "@/lib/queryClient";
import type { MyProfile } from "@/types/user/profile";

vi.mock("@/apis/user/userService", () => ({
  userService: {
    updateMyProfile: vi.fn(),
  },
}));

// 훅이 앱 전역 queryClient에 직접 쓰므로 같은 인스턴스를 Provider로 넘긴다
const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: appQueryClient }, children);

const before = { nickname: "지유", name: "홍길동" } as MyProfile;
const after = { nickname: "지유", name: "김철수" } as MyProfile;

describe("useUpdateMyProfileMutation", () => {
  beforeEach(() => {
    appQueryClient.clear();
  });

  it("성공하면 응답 프로필로 내 프로필 캐시를 바로 교체한다", async () => {
    vi.mocked(userService.updateMyProfile).mockResolvedValue(after);
    appQueryClient.setQueryData(myProfileQueryKey, before);
    const { result } = renderHook(() => useUpdateMyProfileMutation(), { wrapper });

    result.current.mutate({ name: "김철수" } as Parameters<typeof userService.updateMyProfile>[0]);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(appQueryClient.getQueryData(myProfileQueryKey)).toEqual(after);
  });

  it("실패하면 기존 프로필 캐시를 그대로 둔다", async () => {
    vi.mocked(userService.updateMyProfile).mockRejectedValue(new Error("fail"));
    appQueryClient.setQueryData(myProfileQueryKey, before);
    const { result } = renderHook(() => useUpdateMyProfileMutation(), { wrapper });

    result.current.mutate({ name: "김철수" } as Parameters<typeof userService.updateMyProfile>[0]);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(appQueryClient.getQueryData(myProfileQueryKey)).toEqual(before);
  });
});
