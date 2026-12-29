import type { FundingDetailParticipant } from "@/types/funding/fundingDetail";
import type { MyBotemSheetFriend } from "@/widgets/funding/MyBotemSheet";

// 서버가 내 항목을 구분해 주지 않아 이름으로 찾는다. 같은 이름이 여럿이면 첫 번째를 내 것으로 본다
export const toMyBotemSheetFriends = ({
  participants,
  myName,
  hasUnconfirmed,
  isRejected = false,
}: {
  participants: FundingDetailParticipant[];
  myName: string | null | undefined;
  hasUnconfirmed: boolean;
  isRejected?: boolean;
}): MyBotemSheetFriend[] => {
  const friends = participants.map(({ order, name, profileImageUrl, contributedDate }) => ({
    id: order,
    name,
    profileImageUrl: profileImageUrl ?? undefined,
    contributedAt: contributedDate,
  }));
  const mineIndex = myName ? friends.findIndex(friend => friend.name === myName) : -1;
  if (mineIndex === -1) return friends;
  const status: MyBotemSheetFriend["status"] = !hasUnconfirmed
    ? "confirmed"
    : isRejected
      ? "rejected"
      : "unconfirmed";
  const mine = { ...friends[mineIndex], isMine: true, status };
  return [mine, ...friends.filter((_, index) => index !== mineIndex)];
};
