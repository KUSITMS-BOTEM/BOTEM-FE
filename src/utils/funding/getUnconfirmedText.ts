import { withSubjectParticle } from "@/utils/withSubjectParticle";

// host: 서프라이즈 펀딩 개설자, owner: 내 펀딩의 주인, member: 그 밖의 참여자
export type BotemPopupViewer = "member" | "host" | "owner";

export const getUnconfirmedText = ({
  count,
  ownerName,
  viewer,
}: {
  count: number;
  ownerName: string;
  viewer: BotemPopupViewer;
}) => {
  const hasUnconfirmed = count > 0;
  if (viewer === "owner") {
    return {
      title: `확인대기 ${count}건`,
      description: hasUnconfirmed ? "통장에 들어왔는지 확인해주세요" : "통장에 전부 들어왔어요",
    };
  }
  if (viewer === "host") {
    return {
      title: `확인 대기 ${count}건`,
      description: hasUnconfirmed ? "통장에 들어왔는지 확인해주세요" : "새로 확인할 보탬이 없어요",
    };
  }
  const ownerWithParticle = withSubjectParticle(ownerName);
  return {
    title: `내 보탬 · 미확인 ${count}개`,
    description: hasUnconfirmed
      ? `${ownerWithParticle} 못 받은거 같아요. 확인해 볼까요?`
      : `${ownerWithParticle} 전부 확인했어요`,
  };
};
