import { useFundingManagementQuery } from "@/hooks/queries/funding/useFundingManagementQuery";
import { useSurpriseRevealQuery } from "@/hooks/queries/funding/useSurpriseRevealQuery";
import { useSurpriseThankCardFriendsQuery } from "@/hooks/queries/funding/useSurpriseThankCardFriendsQuery";
import { formatDepositDate } from "@/utils/funding/depositConfirm";
import { formatDeadlineShort } from "@/utils/funding/formatDeadline";
import { toOwnerFundingView } from "@/utils/funding/toOwnerFundingView";
import { isValidUrl } from "@/utils/isValidUrl";

type GiftVerifyFriend = {
  id: number;
  name: string;
  profileImageUrl: string | undefined;
  contributedDateLabel: string;
};

type GiftVerifyShareSource = {
  shareKey: string | undefined;
  friends: GiftVerifyFriend[] | undefined;
  isError: boolean;
  refetch: () => void;
};

// 선물 인증 공유 시트의 공유 키·함께한 친구를 가져온다.
// 관리 상세는 개설자 전용(403 FUNDING_003)이라, 서프라이즈 받는 사람은 공개 상세와 친구 목록에서 같은 값을 읽는다
export const useGiftVerifyShareSource = (
  fundingId: number,
  { surprise, enabled }: { surprise: boolean; enabled: boolean },
): GiftVerifyShareSource => {
  const managementQuery = useFundingManagementQuery(fundingId, { enabled: enabled && !surprise });
  const revealQuery = useSurpriseRevealQuery(fundingId, enabled && surprise);
  const friendsQuery = useSurpriseThankCardFriendsQuery(fundingId, enabled && surprise);

  if (surprise) {
    const shareKey = revealQuery.data?.shareKey;
    return {
      shareKey,
      // 공유 키 없이 목록만 보여주면 재시도 수단 없이 공유 버튼만 막히므로 둘 다 받은 뒤에 보여준다
      friends: shareKey
        ? friendsQuery.data?.friends.map(friend => ({
            id: friend.contributionId,
            name: friend.name,
            profileImageUrl:
              friend.profileImageUrl && isValidUrl(friend.profileImageUrl)
                ? friend.profileImageUrl
                : undefined,
            contributedDateLabel: formatDeadlineShort(friend.contributedDate),
          }))
        : undefined,
      isError: revealQuery.isError || friendsQuery.isError,
      refetch: () => {
        if (!revealQuery.data) void revealQuery.refetch();
        if (!friendsQuery.data) void friendsQuery.refetch();
      },
    };
  }

  const management = managementQuery.data;
  return {
    shareKey: management?.shareKey,
    friends: management
      ? toOwnerFundingView(management).friends.map(friend => ({
          id: friend.id,
          name: friend.name,
          profileImageUrl: friend.profileImageUrl,
          contributedDateLabel: formatDepositDate(friend.contributedAt),
        }))
      : undefined,
    isError: managementQuery.isError,
    refetch: () => void managementQuery.refetch(),
  };
};
