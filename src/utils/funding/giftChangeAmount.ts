export const getShortfall = (price: number, collectedAmount: number) =>
  Math.max(price - collectedAmount, 0);

export const getRemainingAmount = (collectedAmount: number, price: number) =>
  collectedAmount - price;
