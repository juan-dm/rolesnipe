/**
 * "Delete my account and data" (button on /account). The browser sends its
 * access token in the Authorization header. We ask Supabase who the token
 * belongs to (getUser(token) checks it with Supabase, it doesn't just read
 * it), then delete that one user with the secret key. The profile and saved
 * jobs go with the user (on delete cascade). The id never comes from the
 * request body, so nobody can delete anyone but themselves.
 */
import { NextResponse } from "next/server";
import { parseBearerToken } from "../../../../lib/account/bearer";
import { createAdminClient } from "../../../../lib/supabase-admin";

export async function POST(request: Request) {
  const token = parseBearerToken(request.headers.get("authorization"));
  if (!token) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });

    const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
    if (deleteError) throw deleteError;
    return NextResponse.json({ deleted: true });
  } catch {
    // A missing key or a Supabase outage: answer with JSON, say nothing about why.
    return NextResponse.json({ error: "Couldn't delete the account. Try again." }, { status: 500 });
  }
}
