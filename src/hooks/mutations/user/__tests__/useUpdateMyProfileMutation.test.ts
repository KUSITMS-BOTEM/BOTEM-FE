import { createElement, type ReactNode } from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";

import { userService } from "@/apis/user/userService";
import { myProfileQueryKey } from "@/hooks/queries/user/useMyProfileQuery";
import { useUpdateMyProfileMutation } from "@/hooks/mutations/user/useUpdateMyProfileMutation";
import type { MyProfile } from "@/types/user/profile";

vi.mock("@/apis/user/userService", () => ({
  userService: {
    updateMyProfile: vi.fn(),
  },
}));

const queryClient = new QueryClient();

const wrapper = ({ children }: { children: ReactNode }) =>
  createElement(QueryClientProvider, { client: queryClient }, children);

const before = { nickname: "지유", name: "홍길동" } as MyProfile;
const after = { nickname: "지유", name: "김철수" } as MyProfile;

describe("useUpdateMyProfileMutation", () => {
  beforeEach(() => {
    queryClient.clear();
  });

  it("성공하면 응답 프로필로 내 프로필 캐시를 바로 교체한다", async () => {
    vi.mocked(userService.updateMyProfile).mockResolvedValue(after);
    queryClient.setQueryData(myProfileQueryKey, before);
    const { result } = renderHook(() => useUpdateMyProfileMutation(), { wrapper });

    result.current.mutate({ name: "김철수" } as Parameters<typeof userService.updateMyProfile>[0]);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(myProfileQueryKey)).toEqual(after);
  });

  it("실패하면 기존 프로필 캐시를 그대로 둔다", async () => {
    vi.mocked(userService.updateMyProfile).mockRejectedValue(new Error("fail"));
    queryClient.setQueryData(myProfileQueryKey, before);
    const { result } = renderHook(() => useUpdateMyProfileMutation(), { wrapper });

    result.current.mutate({ name: "김철수" } as Parameters<typeof userService.updateMyProfile>[0]);

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(queryClient.getQueryData(myProfileQueryKey)).toEqual(before);
  });
});
