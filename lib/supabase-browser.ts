/**
 * The one Supabase client that runs in the visitor's browser, with the public
 * (publishable) key. Sign-in uses Google through Supabase Auth with the PKCE
 * flow, and the session stays in the browser's own storage (localStorage): no
 * cookies, so the public pages stay static. What a signed-in visitor can read
 * or change is limited by row level security in the database, not by this
 * code (docs/decisions.md, "Step 7: plan and the choices it rests on").
 * Only import this from client components.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient {
  // NEXT_PUBLIC_ values are written into the browser code at build time, so
  // they must be read by these exact names (not through requireEnv).
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}
