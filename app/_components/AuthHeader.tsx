"use client";
// The sign-in part of the header. Renders in the browser after load, so the
// header's static shell is the same for everyone and public pages stay static.
import Link from "next/link";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "./AuthProvider";

export function AuthHeader() {
  const { user, loading } = useAuth();
  // Reserve the space while we find out, so the header doesn't jump.
  if (loading) return <span className="text-sm opacity-0">Sign in</span>;
  if (!user) {
    return (
      <Link href="/signin" className="text-sm hover:underline">
        Sign in<span className="hidden sm:inline"> with Google</span>
      </Link>
    );
  }
  return (
    <>
      <Link href="/saved" className="text-sm hover:underline">
        Saved
      </Link>
      <Link href="/account" className="text-sm hover:underline">
        Account
      </Link>
      <button type="button" onClick={() => void getBrowserClient().auth.signOut()} className="text-sm hover:underline">
        Sign out
      </button>
    </>
  );
}
