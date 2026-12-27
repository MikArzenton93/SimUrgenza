# Application routes

This folder contains the TanStack Start file-based routes for SimUrgenza. It describes the pages and HTTP endpoints that make up the application; reusable interface code belongs in `src/components/`, and server functions belong in `src/lib/`.

| File | Purpose |
| --- | --- |
| `__root.tsx` | Shared application shell: language, metadata, global styles, authentication-session handling and error pages. |
| `index.tsx` | Instructor console for creating, adapting and running a clinical simulation. |
| `simulanti.tsx` | Trainee screen opened with a session code; displays only the information revealed by the instructor. |
| `api/public/cron/cleanup-sessions.ts` | Secret-authenticated scheduled endpoint that removes expired simulation sessions. |

`src/routeTree.gen.ts` is generated automatically from these routes and must not be edited manually. Application server functions are declared in `src/lib/*.functions.ts`, not in this folder.
