"use client";

import BottomSheet from "@/components/BottomSheet";
import Profile, { getProfileColor } from "@/components/Profile";
import { formatContributedDate } from "@/utils/funding/formatContributedDate";
import { getUnconfirmedText } from "@/utils/funding/getUnconfirmedText";
import BotemPopupRow from "@/widgets/funding/BotemPopupRow";
import type { BotemPopupFriend } from "@/widgets/funding/BotemPopup";
import IconNotification from "@/assets/icons/icon-notification.svg?react";
import IconTerms from "@/assets/icons/multicolor/icon-terms.svg?react";

export type MyBotemSheetFriend = BotemPopupFriend & {
  // 내가 보탠 항목이다. 목록 맨 위에 '내 보탬'으로 보여준다
  isMine?: boolean;
  // 개설자의 입금 확인 상태. rejected는 개설자가 '못 받았어요'를 누른 것. 내 보탬이 확인 전이면 안내 문구를 띄운다
  status?: "confirmed" | "unconfirmed" | "rejected";
};

type MyBotemSheetProps = {
  open: boolean;
  unconfirmedCount: number;
  friends: MyBotemSheetFriend[];
  ownerName: string;
  isClosed: boolean;
  onClose: () => void;
  onEditClick: () => void;
};

export default function MyBotemSheet({
  open,
  unconfirmedCount,
  friends,
  ownerName,
  isClosed,
  onClose,
  onEditClick,
}: MyBotemSheetProps) {
  const hasUnconfirmed = unconfirmedCount > 0;
  const unconfirmedText = getUnconfirmedText({
    count: unconfirmedCount,
    ownerName,
    viewer: "member",
  });
  // 내 보탬이 맨 위에 오고 나머지는 원래 순서를 지킨다
  const sortedFriends = [...friends].sort((a, b) => Number(!!b.isMine) - Number(!!a.isMine));

  return (
    // 시트가 -bottom-6만큼 화면 아래로 내려가 있어 24px을 더해야 보이는 높이가 70%가 된다
    <BottomSheet
      open={open}
      title="내 보탬 확인"
      height="auto"
      className="min-h-[calc(70dvh+1.5rem)]"
      onClose={onClose}>
      <div className="flex w-full flex-col">
        <div className="flex w-full flex-col pb-2">
          <BotemPopupRow
            highlighted={hasUnconfirmed}
            icon={
              <IconNotification
                className={
                  hasUnconfirmed ? "text-semantic-icon-danger" : "text-semantic-icon-primary"
                }
              />
            }
            title={unconfirmedText.title}
            description={unconfirmedText.description}
          />
          {!isClosed && (
            <BotemPopupRow
              icon={<IconTerms />}
              title="내 보탬 수정하기"
              description="마감일까지 수정할 수 있어요"
              onClick={onEditClick}
            />
          )}
        </div>
        <div aria-hidden className="bg-semantic-border-weak h-px w-full" />
        <div className="flex w-full flex-col pt-3">
          <div className="flex h-8 items-center">
            <p className="text-semantic-text-tertiary [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-label-x-small-weak)]">
              보태준 친구들 {friends.length}명
            </p>
          </div>
          {friends.length === 0 ? (
            <p className="text-semantic-text-secondary flex h-[178px] items-center justify-center [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-subtext-medium)]">
              아직 보태준 친구가 없어요
            </p>
          ) : (
            <ul>
              {sortedFriends.map(friend => (
                <li key={friend.id} className="flex items-center gap-3 py-3">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Profile
                      imageUrl={friend.profileImageUrl}
                      alt=""
                      color={getProfileColor(friend.id)}
                      showIconButton={false}
                      className="size-9 shrink-0"
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 [letter-spacing:var(--letter-spacing-default)]">
                      {friend.isMine && (
                        <span className="text-semantic-text-secondary truncate [font:var(--semantic-subtext-medium)]">
                          내 보탬
                        </span>
                      )}
                      <span className="text-semantic-text-primary truncate [font:var(--semantic-label-small)]">
                        {friend.name}
                      </span>
                      {friend.isMine && friend.status && friend.status !== "confirmed" && (
                        <span className="text-semantic-text-tertiary truncate [font:var(--semantic-subtext-small)]">
                          {friend.status === "rejected" ? "못 받았대요" : "아직 확인하지 않았어요"}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-semantic-text-secondary shrink-0 [letter-spacing:var(--letter-spacing-default)] [font:var(--semantic-subtext-medium)]">
                    {formatContributedDate(friend.contributedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
