"use client";
// "Follow" on a company's page. The page only shows it once the weekly email
// sends (FOLLOWS_ON in lib/account/follows.ts). Signed out, it is a link to
// sign in and come back.
import Link from "next/link";
import { useEffect, useState } from "react";
import { isFollowing, setFollowing } from "../../lib/account/follows";
import { getBrowserClient } from "../../lib/supabase-browser";
import { useAuth } from "./AuthProvider";

const SHAPE = "inline-flex min-h-11 items-center justify-center rounded-full border px-4 text-sm font-medium sm:min-h-9";
const QUIET = "border-foreground/40 hover:bg-foreground/5";

export function FollowButton({ company }: { company: { id: number; name: string; slug: string } }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) {
    return (
      <Link
        href={`/signin?next=${encodeURIComponent(`/companies/${company.slug}`)}`}
        className={`${SHAPE} ${QUIET}`}
      >
        Follow
        <span className="sr-only">&nbsp;{company.name} (needs an account)</span>
      </Link>
    );
  }
  return <Toggle key={`${user.id} ${company.id}`} userId={user.id} company={company} />;
}

function Toggle({ userId, company }: { userId: string; company: { id: number; name: string } }) {
  const [following, setShown] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let gone = false;
    void isFollowing(getBrowserClient(), userId, company.id).then((answer) => {
      if (!gone) setShown(answer);
    });
    return () => {
      gone = true;
    };
  }, [userId, company.id]);

  // Not read yet, or it can't be read: Follow and Following would be a guess.
  if (following === null) return null;

  async function toggle() {
    setBusy(true);
    const done = await setFollowing(getBrowserClient(), userId, company.id, !following);
    if (done) setShown(!following);
    setFailed(!done);
    setBusy(false);
  }

  return (
    <span className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={busy}
        className={`${SHAPE} disabled:opacity-50 ${following ? "marker border-transparent" : QUIET}`}
      >
        {following ? "Following" : "Follow"}
        <span className="sr-only">&nbsp;{company.name}</span>
      </button>
      <span role="status" className="text-xs text-muted">
        {failed && "That didn't work. Try again."}
      </span>
    </span>
  );
}
