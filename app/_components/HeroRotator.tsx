"use client";
// Shows one job from the hero pool, picked at random in the browser, so the page
// itself stays static (same HTML for everyone, cached) yet each visit sees a
// different well-known company. The server HTML holds the first job, hidden
// until the pick is made (a frame later), so the visitor never sees one job
// swap for another. Without JavaScript the first job is shown (see the
// <noscript> rule). Every pool card is the same size (HeroJobCard), so nothing jumps.
import { useEffect, useState } from "react";
import { HeroJobCard } from "./HeroJobCard";
import type { PublicJob } from "../../lib/public/jobs";

export function HeroRotator({ pool }: { pool: PublicJob[] }) {
  const [index, setIndex] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Picking in an effect (not during render) keeps the server and first browser render identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIndex(Math.floor(Math.random() * pool.length));
    setReady(true);
  }, [pool.length]);

  const job = pool[index] ?? pool[0];
  if (!job) return null;
  return (
    <div className={ready ? "opacity-100 transition-opacity duration-300" : "hero-pending opacity-0"}>
      <noscript>
        <style>{".hero-pending{opacity:1!important}"}</style>
      </noscript>
      <HeroJobCard job={job} />
    </div>
  );
}
