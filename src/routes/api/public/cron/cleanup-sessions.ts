import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

// Pulizia delle sessioni scadute: solo il job pianificato, con il suo segreto, può avviarla.
export const Route = createFileRoute("/api/public/cron/cleanup-sessions")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { removeExpiredSessions } = await import("@/lib/session.server");
        const removed = await removeExpiredSessions();
        return Response.json({ ok: true, removed });
      },
    },
  },
});
