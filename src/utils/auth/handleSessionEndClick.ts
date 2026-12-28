type SessionEndMutate = (variables: undefined, options: { onError: () => void }) => void;

// 로그아웃·탈퇴 공통. 성공하면 훅이 전체 새로고침으로 랜딩에 가므로, 여기서는 실패했을 때 잠금만 푼다
export const handleSessionEndClick = (mutate: SessionEndMutate, onFail?: () => void) => {
  mutate(undefined, {
    onError: () => onFail?.(),
  });
};
