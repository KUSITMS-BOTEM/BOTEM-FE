// @vitest-environment node
import { renderToString } from "react-dom/server";
import { dehydrate, HydrationBoundary, QueryClient, useQuery } from "@tanstack/react-query";

import QueryProvider from "@/lib/QueryProvider";

const QUERY_KEY = ["fundings", "share", "abc"];

function Progress() {
  const { data } = useQuery<number>({ queryKey: QUERY_KEY, queryFn: () => 0, staleTime: 60_000 });
  return <p>{data ?? "스켈레톤"}</p>;
}

// 요청 하나가 서버에서 받아 둔 값을 hydrate해 HTML로 그리는 과정. 값이 없으면 hydrate하지 않는 요청이다
const renderRequest = (progress?: number, updatedAt?: number) => {
  const prefetchClient = new QueryClient();
  if (progress !== undefined) prefetchClient.setQueryData(QUERY_KEY, progress, { updatedAt });
  return renderToString(
    <QueryProvider>
      <HydrationBoundary state={dehydrate(prefetchClient)}>
        <Progress />
      </HydrationBoundary>
    </QueryProvider>,
  );
};

describe("QueryProvider 서버 렌더", () => {
  it("다음 요청은 앞 요청의 캐시가 아니라 자기 요청에서 받은 값을 그린다", () => {
    const now = Date.now();

    expect(renderRequest(10, now)).toContain("<p>10</p>");
    expect(renderRequest(50, now + 5000)).toContain("<p>50</p>");
  });

  it("hydrate하지 않는 요청에는 앞 요청의 값이 보이지 않는다", () => {
    renderRequest(10, Date.now());

    expect(renderRequest()).toContain("<p>스켈레톤</p>");
  });
});
