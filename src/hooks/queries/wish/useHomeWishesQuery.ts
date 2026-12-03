import { useInfiniteQuery } from "@tanstack/react-query";

import { wishService } from "@/apis/wish/wishService";
import { QUERY_CACHE } from "@/constants/queryCache";

const PAGE_SIZE = 4;

export const homeWishesQueryKey = ["wishes", { size: PAGE_SIZE }] as const;

export const useHomeWishesQuery = () =>
  useInfiniteQuery({
    queryKey: homeWishesQueryKey,
    queryFn: ({ pageParam }) => wishService.getWishesPage(pageParam, PAGE_SIZE),
    // 위시 담기·삭제·펀딩 개설이 모두 이 키를 무효화한다
    ...QUERY_CACHE.SEMI_STATIC,
    initialPageParam: 0,
    getNextPageParam: lastPage => (lastPage?.hasNext ? lastPage.page + 1 : undefined),
    meta: { skipGlobalError: true },
  });
