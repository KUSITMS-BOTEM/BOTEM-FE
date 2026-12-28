import { putPresignedFile } from "@/apis/putPresignedFile";
import { clientApi } from "@/apis/client";
import type { RegisterOnboardingRequest } from "@/types/user/onboarding";
import type { MyProfile, UpdateMyProfileRequest } from "@/types/user/profile";
import type {
  CreateProfileImageUploadUrlRequest,
  ProfileImageUploadUrlResponse,
} from "@/types/user/profileImageUpload";

export const userService = {
  getMyProfile: () => clientApi.get<MyProfile>("/api/users/me/profile"),
  updateMyProfile: (body: UpdateMyProfileRequest) =>
    clientApi.put<MyProfile>("/api/users/me/profile", body),
  completeOnboarding: (body: RegisterOnboardingRequest) =>
    clientApi.post<null>("/api/users/me/onboarding", body),
  withdraw: () => clientApi.deleteAuth<null>("/api/users/me"),
  createProfileImageUploadUrl: (body: CreateProfileImageUploadUrlRequest) =>
    clientApi.post<ProfileImageUploadUrlResponse>("/api/users/me/profile-image/upload-url", body),
  uploadProfileImage: (uploadUrl: string, file: File) =>
    putPresignedFile(uploadUrl, file, { errorMessage: "프로필 이미지 업로드에 실패했습니다." }),
};
