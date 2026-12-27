import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const querySchema = z.object({
  c: z.string().regex(/^[A-Z0-9]{6}$/),
  f: z.string().regex(/^[a-f0-9]{24}\.[a-z0-9]{2,5}$/),
});

const FORWARDED = ["content-type", "content-length", "content-range", "accept-ranges"];

// Suono caricato dal docente: lo riceve solo chi ha il codice della sessione, e solo mentre
// il docente lo sta riproducendo. Nessun link diretto al deposito audio lascia il server.
export const Route = createFileRoute("/api/public/session-sound")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const params = new URL(request.url).searchParams;
        const query = querySchema.safeParse({ c: params.get("c"), f: params.get("f") });
        if (!query.success) return new Response("Suono non disponibile", { status: 404 });
        const { signPlayingSound } = await import("@/lib/session.server");
        const internal = await signPlayingSound(query.data.c, query.data.f);
        if (!internal) return new Response("Suono non disponibile", { status: 404 });
        const range = request.headers.get("range");
        const upstream = await fetch(internal, {
          headers: range ? { Range: range } : {},
          signal: request.signal,
        });
        if (!upstream.ok || !upstream.body) {
          return new Response("Suono non disponibile", { status: 404 });
        }
        const headers = new Headers({
          "Cache-Control": "private, no-store",
          "Accept-Ranges": "bytes",
          "X-Content-Type-Options": "nosniff",
        });
        for (const name of FORWARDED) {
          const value = upstream.headers.get(name);
          if (value) headers.set(name, value);
        }
        return new Response(upstream.body, { status: upstream.status, headers });
      },
    },
  },
});
