import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  createSimSession,
  getTraineeView,
  publishTraineeView,
} from "@/lib/session.functions";
import type { TraineeView } from "@/lib/trainee-view";

const topicFor = (code: string) => `simurgenza-${code}`;

export interface SessionCredentials {
  code: string;
  hostToken: string;
}

/** Lato docente: crea la sessione e pubblica ai simulanti ogni cambiamento di ciò che è rivelato. */
export function useSessionPublisher(view: TraineeView | null) {
  const create = useServerFn(createSimSession);
  const publish = useServerFn(publishTraineeView);
  const [credentials, setCredentials] = useState<SessionCredentials | null>(null);
  const [error, setError] = useState(false);
  const credentialsRef = useRef<SessionCredentials | null>(null);
  const pendingRef = useRef<Promise<SessionCredentials | null> | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const latestRef = useRef<TraineeView | null>(null);
  const dirtyRef = useRef(false);
  const busyRef = useRef(false);

  const ensure = useCallback(async (): Promise<SessionCredentials | null> => {
    if (credentialsRef.current) return credentialsRef.current;
    pendingRef.current ??= create()
      .then((created) => {
        credentialsRef.current = created;
        setCredentials(created);
        setError(false);
        return created;
      })
      .catch(() => {
        setError(true);
        toast.error("Non riesco a creare la sessione per i simulanti. Riprova.");
        return null;
      })
      .finally(() => {
        pendingRef.current = null;
      });
    return pendingRef.current;
  }, [create]);

  const code = credentials?.code ?? null;
  useEffect(() => {
    if (!code) return;
    const channel = supabase.channel(topicFor(code));
    channel.subscribe();
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [code]);

  const flush = useCallback(async () => {
    if (busyRef.current) return;
    const creds = credentialsRef.current;
    if (!creds) return;
    busyRef.current = true;
    try {
      while (dirtyRef.current) {
        dirtyRef.current = false;
        try {
          const result = await publish({ data: { ...creds, view: latestRef.current } });
          if (!result.ok) throw new Error("pubblicazione rifiutata");
          setError(false);
          void channelRef.current?.send({ type: "broadcast", event: "changed", payload: {} });
        } catch {
          setError(true);
          break;
        }
      }
    } finally {
      busyRef.current = false;
    }
  }, [publish]);

  useEffect(() => {
    latestRef.current = view;
    dirtyRef.current = true;
    if (!code) return;
    const timer = setTimeout(() => void flush(), 150);
    return () => clearTimeout(timer);
  }, [view, code, flush]);

  return { credentials, error, ensure, retry: () => { dirtyRef.current = true; void flush(); } };
}

/** Lato simulanti: legge solo ciò che il docente ha pubblicato per il codice sessione. */
export function useTraineeSession(code: string | null) {
  const fetchView = useServerFn(getTraineeView);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["schermo-simulanti", code],
    queryFn: () => fetchView({ data: { code: code ?? "" } }),
    enabled: code !== null,
    refetchInterval: 4000,
    refetchIntervalInBackground: true,
    retry: 1,
  });

  useEffect(() => {
    if (!code) return;
    const channel = supabase
      .channel(topicFor(code))
      .on("broadcast", { event: "changed" }, () => {
        void queryClient.invalidateQueries({ queryKey: ["schermo-simulanti", code] });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [code, queryClient]);

  return query;
}
