import type { BankCode } from "@/constants/bank";

export type PendingContributionResponse = {
  contributionId: number;
  participantName: string;
  profileImageUrl: string | null;
  participatedAt: string;
  amount: number;
};

export type PendingContributionListResponse = {
  pendingContributionCount: number;
  contributions: PendingContributionResponse[];
};

export type FundingProgressResponse = {
  confirmedPercentage: number;
  pendingPercentage: number;
  pendingContributionCount: number;
  targetReached: boolean;
};

export type ContributionDecisionStatus =
  | "AWAITING_TRANSFER"
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "REJECTED"
  | "CANCELLED"
  | "MESSAGE_ONLY";

export type ContributionDecision = "CONFIRM" | "REJECT";

export type DecideContributionsRequest = {
  contributionIds: number[];
  decision: ContributionDecision;
};

export type UndoContributionDecisionsRequest = {
  contributionIds: number[];
};

export type ContributionDecisionResult = {
  contributionId: number;
  status: ContributionDecisionStatus;
  // 이번 요청으로 상태가 바뀌었는지. 실행 취소에는 true인 참여만 보낸다
  changed: boolean;
};

// 선택 처리(decisions)와 실행 취소(decisions/undo)가 같은 형태로 응답한다
export type ContributionDecisionsResponse = {
  contributions: ContributionDecisionResult[];
  progress: FundingProgressResponse;
};

export type ContributionLifecycleStatus =
  | "AWAITING_TRANSFER"
  | "PENDING_CONFIRMATION"
  | "CONFIRMED"
  | "REJECTED"
  | "MESSAGE_ONLY"
  | "CANCELLED";

export type ContributionPayoutAccount = {
  bank: BankCode;
  bankName: string;
  accountNumber: string;
  accountHolder: string | null;
};

type RollingPaperContent = {
  message: string | null;
  paperTemplateCode: string;
  decorationCode: string | null;
  photoUrl: string | null;
  voiceUrl: string | null;
  voiceDurationSeconds: number | null;
  voiceTranscript: string | null;
};

type RollingPaperContentRequest = {
  message?: string | null;
  paperTemplateCode: string;
  decorationCode?: string | null;
  photoUrl?: string | null;
  // voiceUrl과 voiceDurationSeconds는 함께 보내야 한다
  voiceUrl?: string | null;
  voiceDurationSeconds?: number | null;
  // 녹음할 때 브라우저가 만든 자막. 인식하지 못했으면 생략
  voiceTranscript?: string | null;
};

type ContributionParticipantRequest = {
  // 클라이언트가 만든 멱등 키 (UUID 권장, 최대 64자)
  requestKey: string;
};

export type CreateContributionRequest = ContributionParticipantRequest &
  RollingPaperContentRequest & { amount: number };

export type CreateContributionResponse = {
  contributionId: number;
  participantName: string;
  amount: number;
  status: ContributionLifecycleStatus;
  payoutAccount: ContributionPayoutAccount;
};

export type CreateMessageContributionRequest = ContributionParticipantRequest &
  RollingPaperContentRequest;

export type MessageContributionResponse = {
  contributionId: number;
  participantName: string;
  status: ContributionLifecycleStatus;
};

export type MarkTransferSentResponse = {
  contributionId: number;
  status: ContributionLifecycleStatus;
};

export type MyContributionResponse = RollingPaperContent & {
  contributionId: number;
  participantName: string;
  amount: number;
  status: ContributionLifecycleStatus;
  excludedFromResult: boolean;
  participatedAt: string;
  // 송금 전·REJECTED 보탬에만 내려온다
  payoutAccount: ContributionPayoutAccount | null;
};

export type MyContributionListResponse = {
  editable: boolean;
  contributions: MyContributionResponse[];
};

export type UpdateMyContributionRequest = {
  participantName: string;
  message: string;
  paperTemplateCode: string;
};

export type ThankCardPaperColor = "ORANGE" | "LIME" | "PINK" | "BLUE";

export type SendContributionThankCardRequest = {
  message: string;
  // 생략하면 서버가 LIME으로 저장한다
  paperColor?: ThankCardPaperColor;
};

// 수정은 메시지와 편지지 색상을 모두 보내야 한다
export type UpdateContributionThankCardRequest = Required<SendContributionThankCardRequest>;

export type ContributionThankCardResponse = {
  thankCardId: number;
  contributionId: number;
  message: string;
  paperColor: ThankCardPaperColor;
  sentAt: string;
  shareUrl: string;
};
