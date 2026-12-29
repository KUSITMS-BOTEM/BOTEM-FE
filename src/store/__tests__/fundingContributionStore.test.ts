import { useFundingContributionStore } from "../fundingContributionStore";

describe("useFundingContributionStore", () => {
  afterEach(() => {
    useFundingContributionStore.getState().reset();
  });

  it("초기값은 금액 0, 편지 null이다", () => {
    const { amount, letter } = useFundingContributionStore.getState();

    expect(amount).toBe(0);
    expect(letter).toBeNull();
  });

  it("금액·편지를 각각 저장한다", () => {
    const { setAmount, setLetter } = useFundingContributionStore.getState();

    setAmount(50000);
    setLetter({ text: "생일 축하해!", name: "민수", color: "orange", paperStyle: "vividSolid" });

    expect(useFundingContributionStore.getState()).toMatchObject({
      amount: 50000,
      letter: { text: "생일 축하해!", name: "민수", color: "orange", paperStyle: "vividSolid" },
    });
  });

  it("reset하면 저장한 값이 모두 초기값으로 돌아간다", () => {
    const { setAmount, setLetter, reset } = useFundingContributionStore.getState();
    setAmount(50000);
    setLetter({ text: "생일 축하해!", name: "민수", color: "orange", paperStyle: "vividSolid" });

    reset();

    expect(useFundingContributionStore.getState()).toMatchObject({
      amount: 0,
      letter: null,
    });
  });
});
