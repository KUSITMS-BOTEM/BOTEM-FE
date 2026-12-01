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
    if (retries <= 0) throw error;
    await new Promise(resolve => setTimeout(resolve, delayMs));
    return retryImport(load, retries - 1, delayMs);
  }
}
