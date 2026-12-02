const SECOND = 1000;
const MINUTE = 60 * SECOND;

// 데이터가 바뀌는 원인(본인 mutation / 타인·시간 경과)과 틀린 값을 보였을 때의 비용으로 등급을 나눈다.
// 실시간 등급은 상수 없이 staleTime을 지정하지 않고(0) refetchInterval로 갱신한다
export const QUERY_CACHE = {
  // 명시적 액션으로만 바뀌고 mutation이 캐시를 직접 갱신한다
  STATIC: { staleTime: Infinity, gcTime: Infinity },
  // 본인 mutation만 바꾸고 모두 무효화 대상이다
  SEMI_STATIC: { staleTime: 5 * MINUTE, gcTime: 10 * MINUTE },
  // 타인의 행동이나 시간 경과로도 바뀌지만 잠깐 낡아도 금액·마감 판단에 영향이 없다
  DYNAMIC: { staleTime: MINUTE, gcTime: 5 * MINUTE },
} as const;
