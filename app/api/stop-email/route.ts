/**
 * Turns the weekly email off for the person whose code is in the address. No
 * sign-in: someone who wants to stop shouldn't need one. Called by the button on
 * /stop-email and by a mail app's own "Unsubscribe" button, which also POSTs here
 * (RFC 8058). Only POST: mail scanners open every link in an email, and opening
 * one must not stop it. An unknown code gets the same answer as a real one.
 */
import { NextResponse } from "next/server";
import { parseStopCode } from "../../../lib/account/weekly-email";
import { createAdminClient } from "../../../lib/supabase-admin";

export async function POST(request: Request) {
  const code = parseStopCode(new URL(request.url).searchParams.get("code"));
  if (!code) return new Response(null, { status: 400 });
  try {
    const { error } = await createAdminClient().from("email_settings").update({ weekly: false }).eq("stop_code", code);
    if (error) throw error;
    return new Response(null, { status: 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}

/** A mail app that can't POST opens the address instead: show the page with the button. */
export function GET(request: Request) {
  const { search } = new URL(request.url);
  return NextResponse.redirect(new URL(`/stop-email${search}`, request.url), 303);
}
