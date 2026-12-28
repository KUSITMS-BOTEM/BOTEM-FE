import {
  useFundingCloseToastStore,
  useFundingExtendToastStore,
  useWishToastStore,
} from "@/store/pendingToastStore";

beforeEach(() => {
  useFundingCloseToastStore.setState({ pending: null });
  useFundingExtendToastStore.setState({ pending: null });
  useWishToastStore.setState({ pending: null });
});

describe.each([
  ["useFundingCloseToastStore", useFundingCloseToastStore],
  ["useFundingExtendToastStore", useFundingExtendToastStore],
])("%s", (_name, store) => {
  it("예약한 토스트는 한 번만 소비된다", () => {
    expect(store.getState().consume()).toBe(false);

    store.getState().mark();

    expect(store.getState().consume()).toBe(true);
    expect(store.getState().pending).toBeNull();
    expect(store.getState().consume()).toBe(false);
  });
});

describe("useWishToastStore", () => {
  it("예약한 종류만 소비하고 다른 종류는 남긴다", () => {
    useWishToastStore.getState().mark("deleted");

    expect(useWishToastStore.getState().consume("added")).toBe(false);
    expect(useWishToastStore.getState().pending).toBe("deleted");
    expect(useWishToastStore.getState().consume("deleted")).toBe(true);
    expect(useWishToastStore.getState().consume("deleted")).toBe(false);
  });
});

describe("store 간 독립", () => {
  it("한 예약이 다른 예약을 덮어쓰지 않는다", () => {
    useFundingCloseToastStore.getState().mark();
    useWishToastStore.getState().mark("added");

    expect(useFundingExtendToastStore.getState().pending).toBeNull();
    expect(useFundingCloseToastStore.getState().consume()).toBe(true);
    expect(useWishToastStore.getState().consume("added")).toBe(true);
  });
});
