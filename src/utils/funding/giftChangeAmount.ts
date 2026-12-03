// 301000 → "301,000원"
export const formatWon = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;

export const getShortfall = (price: number, collectedAmount: number) =>
  Math.max(price - collectedAmount, 0);

export const getRemainingAmount = (collectedAmount: number, price: number) =>
  collectedAmount - price;
