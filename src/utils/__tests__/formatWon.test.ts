import { formatAmount, formatWon } from "@/utils/formatWon";

describe("formatWon", () => {
  it.each([
    [301000, "301,000원"],
    [0, "0원"],
    [1000000, "1,000,000원"],
  ])("%i → %s", (amount, expected) => {
    expect(formatWon(amount)).toBe(expected);
  });
});

describe("formatAmount", () => {
  it("단위 없이 천 단위로 끊는다", () => {
    expect(formatAmount(1000000)).toBe("1,000,000");
  });
});
