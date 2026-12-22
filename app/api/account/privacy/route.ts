import { parseBearerToken } from "../../../../lib/account/bearer";
import { createAdminClient } from "../../../../lib/supabase-admin";

export async function POST(request: Request) {
  const token = parseBearerToken(request.headers.get("authorization"));
  if (!token) return new Response(null, { status: 401 });
  const type = new URL(request.url).searchParams.get("type");
  if (type !== "contact" && type !== "analytics_erasure") return new Response(null, { status: 400 });

  try {
    const db = createAdminClient();
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user?.email || !user.email_confirmed_at) return new Response(null, { status: 401 });
    // Repeated clicks leave the first request and its original deadline intact.
    const result = await db.from("privacy_requests").insert({
      user_id: user.id, reply_email: user.email, request_type: type,
    });
    if (result.error && result.error.code !== "23505") throw result.error;
    return new Response(null, { status: 202 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
