import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  COMMUNITY_ADMIN_QUERY_KEY,
  COMMUNITY_CASES_FALLBACK_LIMIT,
  COMMUNITY_CREATORS_QUERY_KEY,
  COMMUNITY_QUERY_KEY,
  addCaseFolder,
  deleteCaseFolder,
  deleteCommunityCase,
  isLibraryAdmin,
  libraryIsFull,
  loadCommunityLibrary,
  loadCommunityCaseCreators,
  publishCommunityCase,
  renameCaseFolder,
  updateCommunityCase,
  type CaseToPublish,
} from "@/lib/community-cases";

function message(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

/** Raccolta pubblica: tutti leggono, chi ha fatto l'accesso aggiunge, solo l'amministratore modifica o elimina. */
export function useCommunityCases(userId: string | null) {
  const queryClient = useQueryClient();
  const library = useQuery({
    queryKey: COMMUNITY_QUERY_KEY,
    queryFn: loadCommunityLibrary,
    staleTime: 30_000,
  });
  const admin = useQuery({
    queryKey: [...COMMUNITY_ADMIN_QUERY_KEY, userId],
    queryFn: () => isLibraryAdmin(userId ?? ""),
    enabled: userId !== null,
    staleTime: Infinity,
  });
  const limit = library.data?.limit ?? COMMUNITY_CASES_FALLBACK_LIMIT;
  const isAdmin = userId !== null && admin.data === true;
  const creators = useQuery({
    queryKey: [...COMMUNITY_CREATORS_QUERY_KEY, userId],
    queryFn: loadCommunityCaseCreators,
    enabled: isAdmin,
    staleTime: 30_000,
    gcTime: 0,
  });
  const cases = library.data?.cases ?? [];
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: COMMUNITY_QUERY_KEY }),
    queryClient.invalidateQueries({ queryKey: COMMUNITY_CREATORS_QUERY_KEY }),
  ]);

  const publish = useMutation({
    mutationFn: (input: CaseToPublish) => publishCommunityCase(input, limit),
    onSuccess: () => {
      toast.success("Caso aggiunto alla raccolta pubblica.");
      return refresh();
    },
    onError: (err) => {
      toast.error(message(err, "Non riesco ad aggiungere il caso alla raccolta pubblica."));
      return refresh();
    },
  });
  const update = useMutation({
    mutationFn: updateCommunityCase,
    onSuccess: () => {
      toast.success("Modifiche salvate nella raccolta pubblica.");
      return refresh();
    },
    onError: (err) => toast.error(message(err, "Non riesco a salvare le modifiche nella raccolta.")),
  });
  const remove = useMutation({
    mutationFn: deleteCommunityCase,
    onSuccess: refresh,
    onError: (err) => toast.error(message(err, "Non riesco a eliminare il caso dalla raccolta.")),
  });
  const addFolder = useMutation({
    mutationFn: addCaseFolder,
    onSuccess: refresh,
    onError: (err) => toast.error(message(err, "Non riesco a creare la cartella.")),
  });

  const renameFolder = useMutation({
    mutationFn: renameCaseFolder,
    onSuccess: refresh,
    onError: (err) => toast.error(message(err, "Non riesco a rinominare la cartella.")),
  });
  const removeFolder = useMutation({
    mutationFn: deleteCaseFolder,
    onSuccess: refresh,
    onError: (err) => toast.error(message(err, "Non riesco a eliminare la cartella.")),
  });

  return {
    folders: library.data?.folders ?? [],
    cases,
    limit,
    full: library.isSuccess && libraryIsFull(cases.length, limit),
    loading: library.isPending,
    error: library.isError,
    reload: library.refetch,
    isAdmin,
    creators: isAdmin ? creators.data ?? [] : [],
    creatorsLoading: isAdmin && creators.isPending,
    creatorsError: isAdmin && creators.isError,
    reloadCreators: creators.refetch,
    publish: publish.mutateAsync,
    publishing: publish.isPending,
    update: update.mutateAsync,
    updating: update.isPending,
    remove: remove.mutate,
    addFolder: addFolder.mutateAsync,
    addingFolder: addFolder.isPending,
    renameFolder: renameFolder.mutate,
    removeFolder: removeFolder.mutate,
  };
}

export type CommunityCases = ReturnType<typeof useCommunityCases>;
