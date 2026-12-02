"use client";

import { useState } from "react";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { motion, MotionConfig } from "framer-motion";

import Button from "@/components/Button";
import Header from "@/components/Header";
import List from "@/components/List";
import LoadingAnimation from "@/components/LoadingAnimation";
import Profile from "@/components/Profile";
import TextButton from "@/components/TextButton";
import { SLIDE_TRANSITION } from "@/components/effects/PageExitMotion";
import {
  ALLOWED_PROFILE_IMAGE_TYPES,
  MAX_PROFILE_IMAGE_SIZE_BYTES,
} from "@/constants/profileImage";
import { useUpdateMyProfileMutation } from "@/hooks/mutations/user/useUpdateMyProfileMutation";
import { useUploadProfileImageMutation } from "@/hooks/mutations/user/useUploadProfileImageMutation";
import { useWithdrawMutation } from "@/hooks/mutations/user/useWithdrawMutation";
import { useMyProfileQuery } from "@/hooks/queries/user/useMyProfileQuery";
import { useErrorDialogStore } from "@/store/errorDialogStore";
import { handleWithdrawClick } from "@/utils/auth/handleWithdrawClick";
import { cn } from "@/utils/cn";
import { formatBirthdayDisplay } from "@/utils/user/formatBirthdayDisplay";
import { getDisplayName } from "@/utils/user/getDisplayName";
import MenuTrailing from "@/widgets/user/MenuTrailing";
import IconLeft from "@/assets/icons/icon-left.svg?react";

// 첫 화면에서 닫혀 있는 시트는 초기 번들에서 뺀다. 생일 시트는 날짜 선택 라이브러리(react-day-picker·date-fns)까지 끌어온다
const NameEditContainer = dynamic(() => import("@/widgets/user/NameEditContainer"), {
  ssr: false,
});
const BirthdayEditContainer = dynamic(() => import("@/widgets/user/BirthdayEditContainer"), {
  ssr: false,
});
const ConnectedAccountBottomSheet = dynamic(
  () => import("@/widgets/user/ConnectedAccountBottomSheet"),
  { ssr: false },
);

const removeProtocol = (url: string) => url.replace(/^https?:\/\//, "");

const VALUE_CLASS = "max-w-36";

export default function MyProfileContainer() {
  const router = useRouter();
  const { mutate: withdraw } = useWithdrawMutation();
  // 탈퇴에 성공해도 랜딩으로 바뀌기 전까지 잠가 둔다. 실패 때만 푼다
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const { data: profile, isLoading, refetch } = useMyProfileQuery();
  const wishProfileUrl = profile?.wishProfileUrl ?? "";
  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [nameSheetOpen, setNameSheetOpen] = useState(false);
  const [birthdaySheetOpen, setBirthdaySheetOpen] = useState(false);
  // 처음 열 때까지는 마운트하지 않아 시트 코드를 받지 않는다. 한 번 열면 닫힘 애니메이션을 위해 계속 둔다
  const [nameSheetMounted, setNameSheetMounted] = useState(false);
  const [birthdaySheetMounted, setBirthdaySheetMounted] = useState(false);
  const [accountSheetMounted, setAccountSheetMounted] = useState(false);
  if (nameSheetOpen && !nameSheetMounted) setNameSheetMounted(true);
  if (birthdaySheetOpen && !birthdaySheetMounted) setBirthdaySheetMounted(true);
  if (accountSheetOpen && !accountSheetMounted) setAccountSheetMounted(true);
  const [isClosing, setIsClosing] = useState(false);
  const { mutate: uploadProfileImage, isPending: isUploadingImage } =
    useUploadProfileImageMutation();
  const { mutate: updateProfile, isPending: isSavingImage } = useUpdateMyProfileMutation();
  const isImageBusy = isUploadingImage || isSavingImage;
  // 업로드·저장이 실패하면 올려서 고른 사진의 미리보기를 내리고 이전 이미지로 되돌린다
  const [previewResetKey, setPreviewResetKey] = useState(0);
  const resetPreview = () => setPreviewResetKey(key => key + 1);

  const handleProfileImageChange = (file: File) => {
    if (!profile?.birthday) return;
    const { birthday } = profile;
    const name = getDisplayName(profile);
    uploadProfileImage(file, {
      onSuccess: imageUrl =>
        updateProfile({ name, birthday, profileImageUrl: imageUrl }, { onError: resetPreview }),
      onError: () => {
        resetPreview();
        useErrorDialogStore
          .getState()
          .openErrorDialog("이미지 업로드에 실패했어요. 다시 시도해주세요");
      },
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="overflow-x-clip">
        {/* App Router는 이동 즉시 페이지를 언마운트해 퇴장 애니메이션을 못 붙이므로, 오른쪽으로 빠진 뒤에 뒤로 간다 */}
        <motion.div
          className="bg-semantic-background-default flex min-h-dvh flex-col"
          initial={{ x: "100%" }}
          animate={{ x: isClosing ? "100%" : 0 }}
          transition={SLIDE_TRANSITION}
          onAnimationComplete={() => {
            if (isClosing) router.back();
          }}>
          <Header
            title="내 프로필"
            leftItem={{
              icon: <IconLeft />,
              ariaLabel: "뒤로 가기",
              onClick: () => setIsClosing(true),
            }}
          />
          <main className="flex w-full flex-1 flex-col items-center justify-between px-5 pb-[env(safe-area-inset-bottom)]">
            {/* 탈퇴는 프로필 데이터가 필요 없어, 조회가 실패해도 아래 탈퇴 버튼은 남긴다 */}
            {!profile ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                {isLoading ? (
                  <div role="status">
                    <LoadingAnimation size="large" />
                    <span className="sr-only">내 프로필을 불러오는 중이에요</span>
                  </div>
                ) : (
                  <>
                    <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">
                      프로필을 불러오지 못했어요
                    </p>
                    <Button onClick={() => refetch()}>다시 시도</Button>
                  </>
                )}
              </div>
            ) : (
              <div className="flex w-full flex-col gap-1">
                <div className="flex w-full justify-center">
                  <Profile
                    imageUrl={profile?.profileImageUrl ?? undefined}
                    onImageChange={handleProfileImageChange}
                    allowedTypes={ALLOWED_PROFILE_IMAGE_TYPES}
                    maxSizeBytes={MAX_PROFILE_IMAGE_SIZE_BYTES}
                    // 수정 API가 생일을 필수로 받아, 생일이 없으면 저장할 수 없는 선택 버튼을 숨긴다
                    showIconButton={Boolean(profile?.birthday)}
                    isUploading={isImageBusy}
                    previewResetKey={previewResetKey}
                  />
                </div>
                <List
                  title="이름"
                  onClick={() => setNameSheetOpen(true)}
                  // 이미지 저장이 업로드 시작 시점의 이름·생일을 함께 보내, 그 사이 수정하면 덮어써진다
                  disabled={isImageBusy}
                  right={
                    <MenuTrailing
                      label={profile ? getDisplayName(profile) : ""}
                      className={cn(VALUE_CLASS, isImageBusy && "opacity-30")}
                    />
                  }
                />
                <List
                  title="생일"
                  onClick={() => setBirthdaySheetOpen(true)}
                  disabled={isImageBusy}
                  right={
                    <MenuTrailing
                      label={profile?.birthday ? formatBirthdayDisplay(profile.birthday) : ""}
                      className={cn(VALUE_CLASS, isImageBusy && "opacity-30")}
                    />
                  }
                />
                <List title="연결된 계정" onClick={() => setAccountSheetOpen(true)} />
                <div className="bg-semantic-fill-neutral-weak rounded-xx-large flex w-full px-4 py-3">
                  <List
                    title={removeProtocol(wishProfileUrl)}
                    description="내 위시 프로필 링크"
                    titleUp
                    right={
                      <Button
                        color="neutral"
                        size="small"
                        disabled={!wishProfileUrl}
                        onClick={() => navigator.clipboard.writeText(wishProfileUrl)}>
                        링크 복사
                      </Button>
                    }
                  />
                </div>
              </div>
            )}
            <div className="flex py-2">
              <TextButton
                size="medium"
                label="회원 탈퇴"
                rightIcon={false}
                disabled={isWithdrawing}
                onClick={() => {
                  setIsWithdrawing(true);
                  handleWithdrawClick(withdraw, () => setIsWithdrawing(false));
                }}
                className="text-semantic-text-secondary"
              />
            </div>
          </main>
          {nameSheetMounted && (
            <NameEditContainer open={nameSheetOpen} onClose={() => setNameSheetOpen(false)} />
          )}
          {birthdaySheetMounted && (
            <BirthdayEditContainer
              open={birthdaySheetOpen}
              onClose={() => setBirthdaySheetOpen(false)}
            />
          )}
          {accountSheetMounted && profile && (
            <ConnectedAccountBottomSheet
              open={accountSheetOpen}
              onClose={() => setAccountSheetOpen(false)}
              email={profile.email}
              connectedAt={profile.joinedAt}
            />
          )}
        </motion.div>
      </div>
    </MotionConfig>
  );
}
