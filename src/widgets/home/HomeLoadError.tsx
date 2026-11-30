import Button from "@/components/Button";

type HomeLoadErrorProps = {
  message: string;
  onRetry: () => void;
  // 재조회 중에도 쿼리는 에러 상태라 화면이 그대로이므로, 버튼으로 요청 중임을 알린다
  isRetrying?: boolean;
};

export default function HomeLoadError({
  message,
  onRetry,
  isRetrying = false,
}: HomeLoadErrorProps) {
  return (
    <div className="flex w-full flex-col items-center gap-4 py-10 text-center">
      <p className="text-semantic-text-secondary [font:var(--semantic-subtext-large)]">{message}</p>
      <Button states={isRetrying ? "loading" : "default"} onClick={onRetry}>
        다시 시도
      </Button>
    </div>
  );
}
