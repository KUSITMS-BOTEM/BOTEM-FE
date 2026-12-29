import { putPresignedFile } from "@/apis/putPresignedFile";
import { clientApi } from "@/apis/client";
import type {
  CompleteGiftVerificationRequest,
  CreateGiftVerificationImageUploadUrlRequest,
  GiftVerificationImageUploadUrlResponse,
  GiftVerificationResponse,
} from "@/types/gift-verification/giftVerification";

export const giftVerificationService = {
  createImageUploadUrl: (
    giftVerificationId: number,
    body: CreateGiftVerificationImageUploadUrlRequest,
  ) =>
    clientApi.post<GiftVerificationImageUploadUrlResponse>(
      `/api/gift-verifications/${giftVerificationId}/image/upload-url`,
      body,
    ),
  uploadImage: (uploadUrl: string, file: File) =>
    putPresignedFile(uploadUrl, file, { errorMessage: "인증 사진 업로드에 실패했습니다." }),
  complete: (giftVerificationId: number, body: CompleteGiftVerificationRequest) =>
    clientApi.post<GiftVerificationResponse>(
      `/api/gift-verifications/${giftVerificationId}/complete`,
      body,
    ),
};
