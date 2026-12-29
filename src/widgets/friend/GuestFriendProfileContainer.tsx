"use client";

import { useEffect } from "react";

import { useRouter } from "next/navigation";

import BottomCTA from "@/components/BottomCTA";
import Button from "@/components/Button";
import InfoBox from "@/components/InfoBox";
import Logo from "@/components/Logo";
import TextButton from "@/components/TextButton";
import { useKakaoLogin } from "@/hooks/mutations/auth/useKakaoLogin";
import { useAddFriendMutation } from "@/hooks/mutations/friend/useAddFriendMutation";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import { useWishProfileQuery } from "@/hooks/queries/wish-profile/useWishProfileQuery";
import FriendProfileSummary from "@/widgets/friend/FriendProfileSummary";
import GuestFriendWishSection from "@/widgets/friend/GuestFriendWishSection";
import FriendProfileSkeleton from "@/widgets/friend/skeleton/FriendProfileSkeleton";
import IconFundingOpen from "@/assets/icons/multicolor/icon-funding-open.svg?react";

type GuestFriendProfileContainerProps = {
  wishProfileKey: string;
  isLoggedIn: boolean;
};

export default function GuestFriendProfileContainer({
  wishProfileKey,
  isLoggedIn,
}: GuestFriendProfileContainerProps) {
  const router = useRouter();
  const { data, isPending, refetch } = useWishProfileQuery(wishProfileKey);
  const { login, isLocked: isLoginLocked } = useKakaoLogin();
  const myProfileQuery = useMyProfileQuery(isLoggedIn);
  const addFriend = useAddFriendMutation();
  const hasWish = (data?.wishCount ?? 0) > 0;
  const myProfile = myProfileQuery.data;
  const addFriendIdle = addFriend.isIdle;
  const addFriendMutate = addFriend.mutate;
  const memberFailed = myProfileQuery.isError || addFriend.isError;

  // 위시 프로필 링크는 초대 링크라 로그인 방문자는 바로 친구가 되고(요청·수락 단계 없음) 친구 프로필로 간다
  useEffect(() => {
    if (!isLoggedIn || !data || !myProfile || !addFriendIdle) return;
    // 내 링크에 친구 맺기를 보내면 BE는 성공만 응답해, 이동한 친구 프로필이 404가 된다
    if (myProfile.wishProfileUrl.endsWith(`/@${wishProfileKey}`)) {
      router.replace("/my/profile");
      return;
    }
    addFriendMutate(wishProfileKey, {
      onSuccess: () => router.replace(`/friends/${data.userId}`),
    });
  }, [isLoggedIn, data, myProfile, addFriendIdle, addFriendMutate, wishProfileKey, router]);

  const handleRetry = () => {
    if (!data) refetch();
    if (myProfileQuery.isError) myProfileQuery.refetch();
    if (addFriend.isError) addFriend.reset();
  };
  const showProfile = data && !isLoggedIn;

  return (
    <div className="bg-semantic-background-default flex min-h-dvh w-full flex-col">
      <header className="flex h-16 w-full items-center justify-between px-5 py-2.5">
        <Logo />
        {showProfile && !hasWish && (
          <TextButton
            size="small"
            rightIcon={false}
            label="나도 위시 만들기"
            onClick={() => router.push("/")}
            className="text-semantic-text-secondary"
          />
        )}
      </header>
      <main className="flex w-full flex-col gap-4 px-5 pb-36">
        {/* 로그인 사용자용 친구 프로필은 Header가 제목을 보여주지만, 비회원 화면은 로고만 있어 스크린리더용 제목을 둔다.
            로딩·실패 중에도 이동이 안내되도록 상태와 무관하게 둔다 */}
        <h1 className="sr-only">{showProfile ? `${data.name} 프로필` : "친구 프로필"}</h1>
        {isPending || (isLoggedIn && data && !memberFailed) ? (
          <FriendProfileSkeleton />
        ) : !showProfile ? (
          <div className="flex w-full flex-col items-center gap-3 py-10">
            <p>친구 프로필을 불러오지 못했어요.</p>
            <Button color="brand" size="small" onClick={handleRetry}>
              다시 시도
            </Button>
          </div>
        ) : (
          <>
            <FriendProfileSummary
              profile={data}
              fundingNotice={
                <InfoBox
                  text="카카오 로그인하고 바로 보탤 수 있어요"
                  icon={<IconFundingOpen aria-hidden />}
                />
              }
            />
            <GuestFriendWishSection wishCount={data.wishCount} />
          </>
        )}
      </main>
      {showProfile && (
        <BottomCTA
          type="kakao"
          label={hasWish ? "카카오로 3초 만에 보기" : "카카오로 시작하기"}
          isLoading={isLoginLocked}
          // 로그인 후 이 링크로 돌아와야 친구 맺기를 거쳐 친구 프로필로 간다
          onClick={() => login(`/share/profile/${wishProfileKey}`)}
        />
      )}
    </div>
  );
}
