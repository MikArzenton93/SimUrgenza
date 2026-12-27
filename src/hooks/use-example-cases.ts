import { useQuery } from "@tanstack/react-query";
import { EXAMPLE_CASES_QUERY_KEY, listExampleCases } from "@/lib/example-cases";

/** Casi di esempio pubblici: non richiedono accesso e non sono legati all'account. */
export function useExampleCases() {
  const query = useQuery({
    queryKey: EXAMPLE_CASES_QUERY_KEY,
    queryFn: listExampleCases,
    staleTime: 60_000,
  });
  return {
    cases: query.data ?? [],
    loading: query.isPending,
    error: query.isError,
    reload: query.refetch,
  };
}
