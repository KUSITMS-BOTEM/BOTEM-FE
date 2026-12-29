import { useMyContributionsQuery } from "@/hooks/queries/contribution/useMyContributionsQuery";
import type { FundingDetailParticipant } from "@/types/funding/fundingDetail";
import { toMyBotemSheetFriends } from "@/utils/funding/toMyBotemSheetFriends";

type Params = {
  shareKey: string;
  isGuest: boolean;
  isMember: boolean;
  participants: FundingDetailParticipant[];
};

// 공유 화면에서 내가 이 펀딩에 보탠 내역과 그에 따른 하단 버튼·시트 상태
export function useMyBotem({ shareKey, isGuest, isMember, participants }: Params) {
  // 회원은 서버가 이 펀딩에 보탠 내역이 있는지 알려준다. 비로그인 화면에서는 401이 나가지 않도록 조회하지 않는다 (서프라이즈 개설자도 회원이라 조회한다)
  const myContributions = useMyContributionsQuery(shareKey, isMember);
  const memberHasBotem = myContributions.data && myContributions.data.contributions.length > 0;
  // 회원 조회가 끝나기 전에는 하단 버튼을 정할 수 없어 비워 둔다. 조회에 실패하면 두 버튼을 보여주고 중복은 서버가 막는다
  const isCheckingMember = isGuest && isMember && myContributions.isPending;
  const hasConfirmedMyBotem = !!memberHasBotem;
  // 서프라이즈 개설자(isGuest=false)도 조회한다. 응답 전에는 이미 보탰는지 몰라 팝업의 신규 참여 버튼을 막는 데 쓴다
  const isCheckingMyBotem = isMember && myContributions.isPending;
  const myStatuses = myContributions.data?.contributions.map(({ status }) => status) ?? [];
  // 개설자가 '받았어요'를 누르기 전(확인 대기)이거나 '못 받았어요'를 누른 보탬이 미확인이다. 송금 전·메시지만 보낸 보탬은 세지 않는다
  const myUnconfirmedCount = myStatuses.filter(
    status => status === "PENDING_CONFIRMATION" || status === "REJECTED",
  ).length;
  const myBotemFriends = toMyBotemSheetFriends({
    participants,
    myName: myContributions.data?.contributions[0]?.participantName,
    hasUnconfirmed: myUnconfirmedCount > 0,
    isRejected: myStatuses.includes("REJECTED"),
  });
  return {
    myContributions,
    isCheckingMember,
    isCheckingMyBotem,
    hasConfirmedMyBotem,
    myUnconfirmedCount,
    myBotemFriends,
  };
}
