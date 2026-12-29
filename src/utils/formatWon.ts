// 301000 → "301,000"
export const formatAmount = (amount: number) => amount.toLocaleString("ko-KR");

// 301000 → "301,000원"
export const formatWon = (amount: number) => `${formatAmount(amount)}원`;
