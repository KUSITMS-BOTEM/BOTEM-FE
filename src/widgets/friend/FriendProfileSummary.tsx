import type { ReactNode } from "react";

import { getProfileColor } from "@/components/Profile";
import type { FriendProfileResponse } from "@/types/friend/friend";
import { getBirthdayDdayText } from "@/utils/friend/getBirthdayDdayText";
import { formatBirthdayDisplay } from "@/utils/user/formatBirthdayDisplay";
import FriendFundingSection from "@/widgets/friend/FriendFundingSection";
import FriendListItem from "@/widgets/friend/FriendListItem";

type FriendProfileSummaryProps = {
  profile: FriendProfileResponse;
  fundingNotice?: ReactNode;
};

export default function FriendProfileSummary({
  profile,
  fundingNotice,
}: FriendProfileSummaryProps) {
  return (
    <>
      <FriendListItem
        name={profile.name}
        profileColor={getProfileColor(profile.userId)}
        imageUrl={profile.profileImageUrl ?? undefined}
        birthdayText={
          profile.birthday ? `생일 ${formatBirthdayDisplay(profile.birthday)}` : undefined
        }
        dDayText={getBirthdayDdayText(profile.birthdayDday)}
      />
      {profile.fundings.length > 0 && (
        <FriendFundingSection fundings={profile.fundings} notice={fundingNotice} />
      )}
      <div aria-hidden className="bg-semantic-border-weak -mx-5 h-px" />
    </>
  );
}
