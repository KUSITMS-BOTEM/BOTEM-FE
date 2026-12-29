import { getUnconfirmedText } from "@/utils/funding/getUnconfirmedText";

describe("getUnconfirmedText", () => {
  it.each([
    ["owner", 2, "확인대기 2건", "통장에 들어왔는지 확인해주세요"],
    ["owner", 0, "확인대기 0건", "통장에 전부 들어왔어요"],
    ["host", 2, "확인 대기 2건", "통장에 들어왔는지 확인해주세요"],
    ["host", 0, "확인 대기 0건", "새로 확인할 보탬이 없어요"],
  ] as const)("%s의 확인 대기 %i건 안내", (viewer, count, title, description) => {
    expect(getUnconfirmedText({ count, ownerName: "하린", viewer })).toEqual({
      title,
      description,
    });
  });

  it("참여자에게는 미확인 개수와 주인 이름이 든 안내를 준다", () => {
    const text = getUnconfirmedText({ count: 1, ownerName: "하린", viewer: "member" });

    expect(text.title).toBe("내 보탬 · 미확인 1개");
    expect(text.description).toContain("하린이");
  });
});
