import { delay, http, HttpResponse } from "msw";

import { MOCK_RECOMMENDED_PRODUCTS } from "@/mocks/mockRecommendedProducts";
import { mockStaticImageUrl } from "@/mocks/mockImageUrl";
import { getMockContributionProgress } from "@/mocks/mockContributions";
import { toMockShareKey } from "@/mocks/mockShareKey";
import { getMockGiftVerificationTargets } from "@/mocks/mockGiftVerifications";
import { isMockFailure, mockServerErrorResponse } from "@/mocks/mockFailure";

export type MockHomeScenario =
  | "FUNDING"
  | "IN_PROGRESS"
  | "SINGLE_FUNDING"
  | "CLOSED_PENDING"
  | "CLOSED_OPEN"
  | "CLOSED_EMPTY"
  | "EARLY_COMPLETE"
  | "SURPRISE"
  | "VERIFY_PENDING"
  | "WISH_ONLY"
  | "EMPTY";

// 홈 분기(마감·진행 중 / 진행 중만(개설 한도) / 1개 / 마감+확인 대기 / 마감+확인 대기 없음 / 마감+참여자 0명 / 마감 전 100% 달성 / 서프라이즈 / 공개 후 선물 인증 전 / 위시만 / 빈 홈)를 눈으로 확인할 때 이 값만 바꾼다
// 기본값은 개설 흐름이 막히지 않도록 한도 미만 시나리오로 둔다
const MOCK_HOME_SCENARIO = "SINGLE_FUNDING" as MockHomeScenario;

// E2E가 테스트마다 홈 분기를 고를 수 있게 이 쿠키가 있으면 위 기본값 대신 쓴다 (e2e/home/helpers.ts)
export const MOCK_HOME_SCENARIO_COOKIE = "botem-mock-home-scenario";

// msw/node에는 document가 없어 쿠키를 읽지 못하므로 기본 시나리오로 응답한다
export const readScenarioCookie = (): MockHomeScenario | null => {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${MOCK_HOME_SCENARIO_COOKIE}=([^;]+)`));
  return match ? (match[1] as MockHomeScenario) : null;
};

const [product1, product2, product3, product4] = MOCK_RECOMMENDED_PRODUCTS;

export const MOCK_SURPRISE_REVEAL_ID = 96;

// 진행 중인 펀딩 개설 한도
const MOCK_FUNDING_LIMIT = 5;

// 프로필 이미지가 있는 회원과 없는 회원·비회원(null)이 섞이도록 둔다
const MOCK_PARTICIPANT_PREVIEWS = [
  {
    participantName: "민지",
    profileImageUrl: mockStaticImageUrl("/mocks/profiles/profile-1.jpg"),
  },
  { participantName: "서준", profileImageUrl: null },
  {
    participantName: "하린",
    profileImageUrl: mockStaticImageUrl("/mocks/profiles/profile-2.jpg"),
  },
];

// 서버 정렬(할 일 남은 마감·선물 준비 전 서프라이즈 → 인증 전 → 기간 만료 → 진행 중 등록순)대로 둔다
// 20~23은 서프라이즈 주최자 흐름 확인용 (20: 마감·달성, 21: 마감·미달, 22: 선물 준비 완료, 23: 마감 전 달성)
// 서버처럼 서프라이즈는 공개 전까지 cardType IN_PROGRESS + surpriseStage로 두고, remainingDays는 공개일까지 남은 일수다
export const MOCK_FUNDING_CARDS = [
  {
    fundingId: 12,
    cardType: "CLOSED_UNOPENED",
    fundingType: "BIRTHDAY",
    productName: product1.name,
    productImageUrl: product1.imageUrl,
    targetAmount: product1.price,
    participantCount: 5,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: null,
    confirmedPercentage: 80,
    pendingPercentage: 20,
    pendingContributionCount: 2,
  },
  {
    fundingId: 13,
    cardType: "CLOSED_UNOPENED",
    fundingType: "BIRTHDAY",
    productName: product2.name,
    productImageUrl: product2.imageUrl,
    targetAmount: product2.price,
    participantCount: 4,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: null,
    confirmedPercentage: 100,
    pendingPercentage: 0,
    pendingContributionCount: 0,
  },
  {
    fundingId: 20,
    cardType: "IN_PROGRESS",
    fundingType: "SURPRISE",
    productName: product1.name,
    productImageUrl: product1.imageUrl,
    targetAmount: product1.price,
    participantCount: 7,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 3,
    confirmedPercentage: 100,
    pendingPercentage: 0,
    pendingContributionCount: 0,
    recipientName: "지유",
    surpriseStage: "GIFT_PREPARING",
  },
  {
    fundingId: 21,
    cardType: "IN_PROGRESS",
    fundingType: "SURPRISE",
    productName: product2.name,
    productImageUrl: product2.imageUrl,
    targetAmount: product2.price,
    participantCount: 7,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 3,
    confirmedPercentage: 60,
    pendingPercentage: 0,
    pendingContributionCount: 0,
    recipientName: "지유",
    surpriseStage: "GIFT_PREPARING",
  },
  {
    fundingId: 14,
    cardType: "CLOSED_UNOPENED",
    fundingType: "BIRTHDAY",
    productName: product1.name,
    productImageUrl: product1.imageUrl,
    targetAmount: product1.price,
    participantCount: 0,
    participantPreviews: [],
    remainingDays: null,
    confirmedPercentage: 0,
    pendingPercentage: 0,
    pendingContributionCount: 0,
  },
  {
    fundingId: 15,
    cardType: "IN_PROGRESS",
    fundingType: "SURPRISE",
    productName: product3.name,
    productImageUrl: product3.imageUrl,
    targetAmount: product3.price,
    participantCount: 2,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS.slice(0, 2),
    remainingDays: 7,
    confirmedPercentage: 35,
    pendingPercentage: 15,
    pendingContributionCount: 2,
    recipientName: "지유",
    surpriseStage: "IN_PROGRESS",
  },
  {
    fundingId: 16,
    cardType: "IN_PROGRESS",
    fundingType: "BIRTHDAY",
    productName: product4.name,
    productImageUrl: product4.imageUrl,
    targetAmount: product4.price,
    participantCount: 1,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS.slice(1, 2),
    remainingDays: 21,
    confirmedPercentage: 10,
    pendingPercentage: 0,
    pendingContributionCount: 0,
  },
  {
    fundingId: 17,
    cardType: "IN_PROGRESS",
    fundingType: "BIRTHDAY",
    productName: product2.name,
    productImageUrl: product2.imageUrl,
    targetAmount: product2.price,
    participantCount: 3,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS.slice(0, 1),
    remainingDays: 14,
    confirmedPercentage: 30,
    pendingPercentage: 10,
    pendingContributionCount: 2,
  },
  {
    fundingId: 18,
    cardType: "IN_PROGRESS",
    fundingType: "BIRTHDAY",
    productName: product3.name,
    productImageUrl: product3.imageUrl,
    targetAmount: product3.price,
    participantCount: 5,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 3,
    confirmedPercentage: 100,
    pendingPercentage: 10,
    pendingContributionCount: 2,
  },
  {
    fundingId: 19,
    cardType: "IN_PROGRESS",
    fundingType: "BIRTHDAY",
    productName: product2.name,
    productImageUrl: product2.imageUrl,
    targetAmount: product2.price,
    participantCount: 4,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 5,
    confirmedPercentage: 100,
    pendingPercentage: 0,
    pendingContributionCount: 0,
  },
  {
    fundingId: 22,
    cardType: "IN_PROGRESS",
    fundingType: "SURPRISE",
    productName: product3.name,
    productImageUrl: product3.imageUrl,
    targetAmount: product3.price,
    participantCount: 7,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 2,
    confirmedPercentage: 100,
    pendingPercentage: 0,
    pendingContributionCount: 0,
    recipientName: "지유",
    surpriseStage: "GIFT_PREPARED",
  },
  {
    fundingId: 23,
    cardType: "IN_PROGRESS",
    fundingType: "SURPRISE",
    productName: product4.name,
    productImageUrl: product4.imageUrl,
    targetAmount: product4.price,
    participantCount: 4,
    participantPreviews: MOCK_PARTICIPANT_PREVIEWS,
    remainingDays: 4,
    confirmedPercentage: 100,
    pendingPercentage: 0,
    pendingContributionCount: 0,
    recipientName: "지유",
    surpriseStage: "IN_PROGRESS",
  },
];

const DAY_MS = 24 * 60 * 60 * 1000;

// 마감된 펀딩(remainingDays null)은 지난 날짜로 둔다. 홈 카드와 관리 상세가 같은 값을 쓴다
export const toMockDeadline = (remainingDays: number | null) =>
  remainingDays === null
    ? "2026-11-10T23:59:59.999999"
    : `${new Date(Date.now() + remainingDays * DAY_MS).toISOString().slice(0, 10)}T23:59:59.999999`;

type MockFundingCard = (typeof MOCK_FUNDING_CARDS)[number];

// 서프라이즈는 마감 뒤에도 홈 카드가 IN_PROGRESS라 단계로 마감 여부를 본다
export const isMockFundingCardClosed = (card: MockFundingCard) =>
  card.cardType === "CLOSED_UNOPENED" ||
  (card.surpriseStage !== undefined && card.surpriseStage !== "IN_PROGRESS");

const MOCK_HOME_WISHES = MOCK_RECOMMENDED_PRODUCTS.slice(0, 3).map(product => ({
  wishId: product.id,
  productName: product.name,
  productImageUrl: product.imageUrl,
  price: product.price,
  productUrl: "https://link.coupang.com/a/example",
}));

const getMockVerifyPendingCards = () =>
  getMockGiftVerificationTargets().flatMap(target => {
    const card = MOCK_FUNDING_CARDS.find(item => item.fundingId === target.fundingId);
    if (!card) return [];
    return [
      {
        ...card,
        cardType: "OPENED_UNVERIFIED",
        shareKey: toMockShareKey(card.fundingId),
        remainingDays: null,
        confirmedPercentage: 100,
        pendingPercentage: 0,
        pendingContributionCount: 0,
        earlyOpenable: false,
        recipientName: card.recipientName ?? null,
        surpriseStage: null,
        deadline: toMockDeadline(null),
      },
    ];
  });

// no-funding도 같은 카드로 HAS_FUNDING을 정해야 인증을 마쳐 카드가 0개가 된 뒤에도 두 응답이 어긋나지 않는다
const getMockHomeFundingCards = (scenario: MockHomeScenario) => {
  // 마감·조기 완료 시나리오는 생일 펀딩 분기 확인용이라 서프라이즈 카드는 SURPRISE 시나리오에서만 본다
  const birthdayCards = MOCK_FUNDING_CARDS.filter(card => card.fundingType === "BIRTHDAY");
  // 마감된 서프라이즈도 cardType이 IN_PROGRESS라 진행 중 시나리오에서는 단계로 걸러낸다
  const ongoingCards = MOCK_FUNDING_CARDS.filter(
    card =>
      card.cardType === "IN_PROGRESS" && (card.surpriseStage ?? "IN_PROGRESS") === "IN_PROGRESS",
  );
  const scenarioCards = {
    FUNDING: MOCK_FUNDING_CARDS,
    IN_PROGRESS: ongoingCards.slice(0, MOCK_FUNDING_LIMIT),
    SINGLE_FUNDING: ongoingCards.slice(0, 1),
    CLOSED_PENDING: birthdayCards.filter(
      card => card.cardType === "CLOSED_UNOPENED" && card.pendingContributionCount > 0,
    ),
    CLOSED_OPEN: birthdayCards.filter(
      card =>
        card.cardType === "CLOSED_UNOPENED" &&
        card.pendingContributionCount === 0 &&
        card.confirmedPercentage > 0,
    ),
    CLOSED_EMPTY: birthdayCards.filter(
      card => card.cardType === "CLOSED_UNOPENED" && card.confirmedPercentage === 0,
    ),
    EARLY_COMPLETE: birthdayCards.filter(
      card =>
        card.cardType === "IN_PROGRESS" &&
        card.confirmedPercentage >= 100 &&
        card.pendingContributionCount === 0,
    ),
    SURPRISE: MOCK_FUNDING_CARDS.filter(card => card.fundingType === "SURPRISE"),
    VERIFY_PENDING: [],
    WISH_ONLY: [],
    EMPTY: [],
  }[scenario];
  const fundingCards = scenarioCards.map(card => {
    const progress = getMockContributionProgress(card.fundingId);
    const confirmedPercentage = card.confirmedPercentage + progress.confirmedAddedPercentage;
    return {
      ...card,
      shareKey: toMockShareKey(card.fundingId),
      confirmedPercentage,
      pendingPercentage: progress.pendingPercentage,
      pendingContributionCount: progress.pendingContributionCount,
      earlyOpenable:
        card.cardType === "IN_PROGRESS" &&
        card.fundingType === "BIRTHDAY" &&
        confirmedPercentage >= 100 &&
        progress.pendingContributionCount === 0,
      recipientName: card.recipientName ?? null,
      surpriseStage: card.surpriseStage ?? null,
      deadline: toMockDeadline(isMockFundingCardClosed(card) ? null : card.remainingDays),
    };
  });
  // 인증 대상(목)이 남아 있는 펀딩을 공개 후 인증 전 카드로 내려, 인증을 마치면 홈에서 빠지는 흐름을 본다
  if (scenario === "VERIFY_PENDING") fundingCards.push(...getMockVerifyPendingCards());
  return fundingCards;
};

export const createHomeHandlers = (defaultScenario: MockHomeScenario) => [
  http.get("*/api/home/fundings", async () => {
    if (isMockFailure("home-fundings")) return mockServerErrorResponse();
    const scenario = readScenarioCookie() ?? defaultScenario;
    await delay(800);
    const fundingCards = getMockHomeFundingCards(scenario);
    const activeFundingCount = fundingCards.filter(card => card.cardType === "IN_PROGRESS").length;

    return HttpResponse.json({
      success: true,
      data: {
        fundingCards,
        activeFundingCount,
        canOpenFunding: activeFundingCount < MOCK_FUNDING_LIMIT,
      },
      error: null,
    });
  }),
  http.get("*/api/home/no-funding", async () => {
    const scenario = readScenarioCookie() ?? defaultScenario;
    await delay(800);
    const hasFunding = getMockHomeFundingCards(scenario).length > 0;
    const content = !hasFunding && scenario === "WISH_ONLY" ? MOCK_HOME_WISHES : [];
    const state = hasFunding ? "HAS_FUNDING" : content.length > 0 ? "WISH_RECOMMENDATION" : "EMPTY";
    return HttpResponse.json({
      success: true,
      data: {
        state,
        nickname: "지유",
        birthdayDday: hasFunding ? null : 23,
        wishes: { content, page: 0, size: 10, totalElements: content.length, hasNext: false },
      },
      error: null,
    });
  }),
  // 받는 사람 흐름 확인용 공개 카드. 96은 아직 열지 않은 서프라이즈다
  http.get("*/api/home/surprise-reveals", async () => {
    const scenario = readScenarioCookie() ?? defaultScenario;
    await delay(500);
    const cards =
      scenario === "WISH_ONLY" || scenario === "EMPTY"
        ? []
        : [
            {
              fundingId: MOCK_SURPRISE_REVEAL_ID,
              productImageUrl: product1.imageUrl,
              productName: product1.name,
              organizerName: "하린",
              participantCount: 5,
              revealAt: "2026-11-20T00:00:00",
            },
          ];
    return HttpResponse.json({ success: true, data: { cards }, error: null });
  }),
  http.get("*/api/home/gift-verifications", async () => {
    await delay(500);
    const targets = getMockGiftVerificationTargets();
    return HttpResponse.json({
      success: true,
      data: { pendingCount: targets.length, targets },
      error: null,
    });
  }),
];

export const homeHandlers = createHomeHandlers(MOCK_HOME_SCENARIO);
