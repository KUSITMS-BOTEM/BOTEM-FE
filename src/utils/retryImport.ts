// 재시도까지 실패한 지연 로딩. 에러 경계가 시트 코드의 버그와 구분해 이 경우만 안내로 처리한다
export class LazyLoadError extends Error {
  constructor(cause: unknown) {
    super("지연 로딩 코드를 받지 못했어요", { cause });
    this.name = "LazyLoadError";
  }
}

// 지연 로딩 코드를 일시적인 네트워크 끊김으로 못 받았을 때 몇 번 더 받아 본다
// next/dynamic은 실패 결과를 페이지가 살아 있는 동안 다시 시도하지 않으므로, 넘겨주기 전에 여기서 재시도한다
export async function retryImport<T>(
  load: () => Promise<T>,
  retries = 2,
  delayMs = 1000,
): Promise<T> {
  try {
    return await load();
  } catch (error) {
    if (retries <= 0) throw new LazyLoadError(error);
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return retryImport(load, retries - 1, delayMs);
  }
}
