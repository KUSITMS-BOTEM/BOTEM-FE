import type { SurpriseRevealCardResponse } from "@/types/home/home";
import { toSurpriseRevealCardData } from "@/utils/home/toSurpriseRevealCardData";

const revealCard: SurpriseRevealCardResponse = {
  fundingId: 77,
  productImageUrl: "/gift.png",
  productName: "무선 이어폰",
  organizerName: "민준",
  participantCount: 4,
  revealAt: "2026-10-13T00:00:00",
};

describe("toSurpriseRevealCardData", () => {
  it("주최자를 뺀 함께한 인원으로 제목을 만들고, 진행바는 가득·목표 금액은 비우고, 프로필은 기본 아이콘 3개와 +N으로 채운다", () => {
    expect(toSurpriseRevealCardData(revealCard)).toEqual({
      id: "surprise-reveal-77",
      type: "surpriseReveal",
      title: "민준외 3명이 준비한 선물",
      productName: "무선 이어폰",
      productImageUrl: "/gift.png",
      progress: 100,
      dDay: null,
      participants: [{ color: "orange" }, { color: "lime" }, { color: "pink" }],
      extraParticipantCount: 1,
    });
  });

  it("참여자가 3명 이하면 인원수만큼만 기본 아이콘을 두고 +N은 없다", () => {
    const data = toSurpriseRevealCardData({ ...revealCard, participantCount: 2 });

    expect(data.participants).toEqual([{ color: "orange" }, { color: "lime" }]);
    expect(data.extraParticipantCount).toBe(0);
  });

  it("주최자 혼자 준비했으면 주최자 이름만 보여준다", () => {
    expect(toSurpriseRevealCardData({ ...revealCard, participantCount: 1 }).title).toBe(
      "민준님이 준비한 선물",
    );
  });
});
