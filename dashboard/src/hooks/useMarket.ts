import { useQuery } from "@tanstack/react-query";
import { getMarketLatest } from "@workspace/api-client-react";

export function useMarketLatest() {
  return useQuery({
    queryKey : ["market", "latest"],
    queryFn  : () => getMarketLatest(),
    refetchInterval: 30000,
  });
}
