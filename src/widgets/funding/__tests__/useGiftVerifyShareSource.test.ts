import { renderHook } from "@testing-library/react";

import { useFundingManagementQuery } from "@/hooks/queries/funding/useFundingManagementQuery";
import { useSurpriseRevealQuery } from "@/hooks/queries/funding/useSurpriseRevealQuery";
import { useSurpriseThankCardFriendsQuery } from "@/hooks/queries/funding/useSurpriseThankCardFriendsQuery";
import { useGiftVerifyShareSource } from "@/widgets/funding/useGiftVerifyShareSource";

vi.mock("@/hooks/queries/funding/useFundingManagementQuery");
vi.mock("@/hooks/queries/funding/useSurpriseRevealQuery");
vi.mock("@/hooks/queries/funding/useSurpriseThankCardFriendsQuery");

const managementRefetch = vi.fn();
const revealRefetch = vi.fn();
const friendsRefetch = vi.fn();

const mockManagement = {
  shareKey: "birthday-key",
  type: "BIRTHDAY",
  title: null,
  celebrantName: "세윤",
  product: { name: "에어팟", imageUrl: "/airpods.png" },
  deadline: "2026-10-13T23:59:59",
  targetAmount: 300000,
  confirmedPercentage: 100,
  participantCount: 1,
  participants: [
    {
      contributionId: 1,
      order: 1,
      name: "이동현",
      profileImageUrl: null,
      status: "CONFIRMED",
      participatedAt: "2026-10-09T10:00:00",
      thankCardSent: false,
      thankCardSentAt: null,
    },
  ],
};
const mockFriends = {
  fundingId: 7,
  friends: [
    {
      contributionId: 9,
      name: "하린",
      profileImageUrl: "https://example.com/9.png",
      organizer: true,
      messageTypes: [],
      contributedDate: "2026-11-10",
      thankCardSent: false,
    },
    {
      contributionId: 10,
      name: "민지",
      profileImageUrl: "javascript:alert(1)",
      organizer: false,
      messageTypes: [],
      contributedDate: "2026-11-12",
      thankCardSent: false,
    },
  ],
};

type QueryState = { data?: unknown; isError?: boolean };

const mockQueries = ({
  management = { data: mockManagement } as QueryState,
  reveal = { data: { shareKey: "surprise-key" } } as QueryState,
  friends = { data: mockFriends } as QueryState,
} = {}) => {
  vi.mocked(useFundingManagementQuery).mockReturnValue({
    isError: false,
    refetch: managementRefetch,
    ...management,
  } as unknown as ReturnType<typeof useFundingManagementQuery>);
  vi.mocked(useSurpriseRevealQuery).mockReturnValue({
    isError: false,
    refetch: revealRefetch,
    ...reveal,
  } as unknown as ReturnType<typeof useSurpriseRevealQuery>);
  vi.mocked(useSurpriseThankCardFriendsQuery).mockReturnValue({
    isError: false,
    refetch: friendsRefetch,
    ...friends,
  } as unknown as ReturnType<typeof useSurpriseThankCardFriendsQuery>);
};

const renderSource = (surprise: boolean, enabled = true) =>
  renderHook(() => useGiftVerifyShareSource(7, { surprise, enabled })).result;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useGiftVerifyShareSource", () => {
  it("닫혀 있으면 펀딩 종류와 상관없이 아무것도 조회하지 않는다", () => {
    mockQueries();
    renderSource(true, false);
    renderSource(false, false);

    expect(useFundingManagementQuery).not.toHaveBeenCalledWith(7, { enabled: true });
    expect(useSurpriseRevealQuery).not.toHaveBeenCalledWith(7, true);
    expect(useSurpriseThankCardFriendsQuery).not.toHaveBeenCalledWith(7, true);
  });

  describe("서프라이즈 받는 사람", () => {
    it("개설자 전용인 관리 상세는 끄고 공개 상세·친구 목록만 조회한다", () => {
      mockQueries();
      renderSource(true);

      expect(useFundingManagementQuery).toHaveBeenCalledWith(7, { enabled: false });
      expect(useSurpriseRevealQuery).toHaveBeenCalledWith(7, true);
      expect(useSurpriseThankCardFriendsQuery).toHaveBeenCalledWith(7, true);
    });

    it("공개 상세의 공유 키와 친구 목록을 돌려주고 안전하지 않은 사진 주소는 버린다", () => {
      mockQueries();
      const result = renderSource(true);

      expect(result.current.shareKey).toBe("surprise-key");
      expect(result.current.friends).toEqual([
        {
          id: 9,
          name: "하린",
          profileImageUrl: "https://example.com/9.png",
          contributedDateLabel: "11월 10일",
        },
        { id: 10, name: "민지", profileImageUrl: undefined, contributedDateLabel: "11월 12일" },
      ]);
    });

    it("공유 키를 못 받으면 친구 목록이 있어도 오류로 두고, 받지 못한 쪽만 다시 부른다", () => {
      mockQueries({ reveal: { isError: true } });
      const result = renderSource(true);

      expect(result.current.friends).toBeUndefined();
      expect(result.current.isError).toBe(true);

      result.current.refetch();

      expect(revealRefetch).toHaveBeenCalledTimes(1);
      expect(friendsRefetch).not.toHaveBeenCalled();
      expect(managementRefetch).not.toHaveBeenCalled();
    });

    it("친구 목록을 못 받으면 오류로 두고 친구 목록만 다시 부른다", () => {
      mockQueries({ friends: { isError: true } });
      const result = renderSource(true);

      expect(result.current.friends).toBeUndefined();
      expect(result.current.isError).toBe(true);

      result.current.refetch();

      expect(friendsRefetch).toHaveBeenCalledTimes(1);
      expect(revealRefetch).not.toHaveBeenCalled();
    });
  });

  describe("생일 펀딩 개설자", () => {
    it("관리 상세만 조회해 공유 키와 친구 목록을 돌려준다", () => {
      mockQueries();
      const result = renderSource(false);

      expect(useFundingManagementQuery).toHaveBeenCalledWith(7, { enabled: true });
      expect(useSurpriseRevealQuery).toHaveBeenCalledWith(7, false);
      expect(useSurpriseThankCardFriendsQuery).toHaveBeenCalledWith(7, false);
      expect(result.current.shareKey).toBe("birthday-key");
      expect(result.current.friends).toEqual([
        { id: 1, name: "이동현", profileImageUrl: undefined, contributedDateLabel: "10월 9일" },
      ]);
    });

    it("다시 불러오면 관리 상세만 다시 부른다", () => {
      mockQueries({ management: { isError: true } });
      const result = renderSource(false);

      expect(result.current.isError).toBe(true);
      result.current.refetch();

      expect(managementRefetch).toHaveBeenCalledTimes(1);
      expect(revealRefetch).not.toHaveBeenCalled();
      expect(friendsRefetch).not.toHaveBeenCalled();
    });
  });
});
