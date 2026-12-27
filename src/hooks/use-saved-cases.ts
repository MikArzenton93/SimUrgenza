import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import {
  SAVED_CASES_QUERY_KEY,
  USER_QUERY_KEY,
  deleteSavedCase,
  listSavedCases,
  saveCase,
  stashPendingCase,
  takePendingCase,
  type CaseToSave,
} from "@/lib/saved-cases";

/** Account del docente e casi salvati: disponibili su ogni dispositivo dopo l'accesso. */
export function useSavedCases() {
  const queryClient = useQueryClient();

  const userQuery = useQuery({
    queryKey: USER_QUERY_KEY,
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      return user ? { id: user.id, email: user.email ?? "" } : null;
    },
    staleTime: Infinity,
  });
  const user = userQuery.data ?? null;
  const userId = user?.id ?? null;

  const cases = useQuery({
    queryKey: [...SAVED_CASES_QUERY_KEY, userId],
    queryFn: listSavedCases,
    enabled: userId !== null,
  });

  const save = useMutation({
    mutationFn: saveCase,
    onSuccess: () => {
      toast.success("Caso salvato nel tuo account.");
      return queryClient.invalidateQueries({ queryKey: SAVED_CASES_QUERY_KEY });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : "Non riesco a salvare il caso."),
  });

  const remove = useMutation({
    mutationFn: deleteSavedCase,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: SAVED_CASES_QUERY_KEY }),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Non riesco a eliminare il caso."),
  });

  // Dopo l'accesso salva il caso che il docente voleva conservare.
  const saveAsync = save.mutateAsync;
  useEffect(() => {
    if (!userId) return;
    const pending = takePendingCase();
    if (pending) void saveAsync(pending).catch(() => undefined);
  }, [userId, saveAsync]);

  async function signIn(provider: "google" | "lovable", pending?: CaseToSave) {
    if (pending) stashPendingCase(pending);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      takePendingCase();
      toast.error("Accesso non riuscito. Riprova.");
    }
  }

  async function signOut() {
    await queryClient.cancelQueries({ queryKey: SAVED_CASES_QUERY_KEY });
    queryClient.removeQueries({ queryKey: SAVED_CASES_QUERY_KEY });
    await supabase.auth.signOut();
  }

  return {
    user,
    ready: userQuery.isFetched,
    cases: cases.data ?? [],
    loadingCases: userId !== null && cases.isPending,
    casesError: cases.isError,
    save: saveAsync,
    saving: save.isPending,
    remove: remove.mutate,
    signIn,
    signOut,
  };
}

export type SavedCases = ReturnType<typeof useSavedCases>;
