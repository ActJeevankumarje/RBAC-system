// app/api/auth/[...nextauth]/route.ts
// Catch-all route: every URL under /api/auth/ (e.g. /api/auth/callback/google,
// /api/auth/signout, /api/auth/session) is handed to Auth.js.
// `[...nextauth]` = "match any number of path segments here".

import { handlers } from "@/auth";

export const { GET, POST } = handlers;
