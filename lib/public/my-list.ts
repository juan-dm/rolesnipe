/**
 * The "Can apply" and "Hide seen" switches above a list: what the browser
 * remembers for a signed-in person, and which jobs that hides from a list. Plain
 * functions, no browser and no React: tested in tests/public/my-list.test.ts.
 * app/_components/MyList.tsx keeps the result in this browser's local storage;
 * it never reaches our servers (said on /privacy).
 */
import type { Profile } from "../account/profile";
import { markFor, toCheckJob, type CheckJob } from "./can-apply";
import { checkEligibility } from "./eligibility";
import type { PublicJob } from "./jobs";

export const MY_LIST_KEY = "rolesnipe-my-list";
/** The oldest are forgotten first, so the list can't grow for ever. */
export const SEEN_LIMIT = 1000;

export type MyListMemory = {
  /** Whose memory this is. Another person on the same computer starts with an empty one. */
  user: string;
  /** Leave out jobs that ask for something the profile rules out. */
  canApply: boolean;
  /** With `canApply`: also leave out jobs that don't say whether this person fits. */
  statedOnly: boolean;
  hideSeen: boolean;
  /** Job id and when it was last opened (ms), oldest first. */
  seen: [id: number, at: number][];
};

export type ListJob = CheckJob & { id: number };
/** Why a job is left out. "unclear": nothing in it says yes or no, and the person asked not to see those. */
export type HiddenReason = "seen" | "no" | "unclear";

export function emptyMemory(user: string): MyListMemory {
  return { user, canApply: false, statedOnly: false, hideSeen: false, seen: [] };
}

/** The stored text as this person's memory. Empty when there is none, it's damaged, or it's somebody else's. */
export function readMemory(text: string | null, user: string): MyListMemory {
  const empty = emptyMemory(user);
  if (!text) return empty;
  try {
    const value = JSON.parse(text) as Partial<MyListMemory> | null;
    if (value?.user !== user || !Array.isArray(value.seen)) return empty;
    return {
      user,
      canApply: value.canApply === true,
      statedOnly: value.statedOnly === true,
      hideSeen: value.hideSeen === true,
      seen: value.seen.filter((entry) => Array.isArray(entry) && Number.isInteger(entry[0]) && Number.isFinite(entry[1])).slice(-SEEN_LIMIT),
    };
  } catch {
    return empty;
  }
}

/** The memory after opening a job at `now`. */
export function withSeen(memory: MyListMemory, id: number, now: number): MyListMemory {
  return { ...memory, seen: [...memory.seen.filter(([seen]) => seen !== id), [id, now] as [number, number]].slice(-SEEN_LIMIT) };
}

/** Can this profile rule a job out? Role families alone say what someone likes, not what they can apply to. */
export function canCheck(profile: Profile): boolean {
  return profile.grad_year !== null || profile.languages.length > 0 || profile.countries.length > 0;
}

/** Only what the check reads, so a list doesn't send every job to the browser twice. */
export function toListJob(job: PublicJob): ListJob {
  return { id: job.id, ...toCheckJob(job) };
}

/**
 * The jobs to leave out, with the reason. `since`: when the person opened this
 * list. A job opened after that stays until the next list, so it doesn't vanish
 * while they read it. Without a profile nothing is hidden for "can apply".
 *
 * "No" is the card's own "Can't apply". For `statedOnly` a yes is the home page
 * box's (can-apply.ts): the advert asks for the person's year or languages, and for
 * nothing they don't have. The card's "Can apply" needs both stated, which 1 of
 * 436 tech roles did on 25 December 2026, so that list would always be empty.
 */
export function hiddenJobs(jobs: ListJob[], memory: MyListMemory, profile: Profile | null, since: number): Map<number, HiddenReason> {
  const hidden = new Map<number, HiddenReason>();
  const seen = new Set(memory.hideSeen ? memory.seen.filter(([, at]) => at < since).map(([id]) => id) : []);
  for (const job of jobs) {
    if (seen.has(job.id)) {
      hidden.set(job.id, "seen");
    } else if (memory.canApply && profile) {
      if (checkEligibility(profile, job).overall === "no") hidden.set(job.id, "no");
      else if (memory.statedOnly && markFor({ gradYear: profile.grad_year, languages: profile.languages, needsVisa: false }, job) !== "yes") hidden.set(job.id, "unclear");
    }
  }
  return hidden;
}

/** "Hidden here: 8 you've seen, 5 you can't apply to." Empty when nothing is hidden. */
export function hiddenText(hidden: Map<number, HiddenReason>): string {
  const count = (reason: HiddenReason) => [...hidden.values()].filter((value) => value === reason).length;
  const parts = [
    [count("seen"), "you’ve seen"],
    [count("no"), "you can’t apply to"],
    [count("unclear"), "with no clear answer"],
  ].flatMap(([n, words]) => (n ? [`${n} ${words}`] : []));
  return parts.length > 0 ? `Hidden here: ${parts.join(", ")}.` : "";
}
