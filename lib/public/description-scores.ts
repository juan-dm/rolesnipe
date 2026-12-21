/**
 * Search inside job descriptions without the site ever holding them: the
 * database function search_job_descriptions (supabase/migrations/
 * 20261221153953_… and 20261221154047_job_search_text.sql) runs with the owner's
 * rights and returns only (job id, which typed word, a 0..1 score). The public
 * key can't read descriptions; it can only ask this question. No text comes back.
 *
 * Only plain words ask: a place, level or way of working is never looked for in
 * the description (a London job may name Berlin as a sister office).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { DescriptionScores, Query } from "./search-rank";

const MAX_TERM_LENGTH = 200;
const TIMEOUT_MS = 2500;

/** One websearch-style term per concept ("" for a place or level: not asked). Words are already folded letters and digits. */
export function descriptionTerms(query: Query): string[] {
  return query.concepts.map((concept) => {
    if (concept.modifier) return "";
    const parts: string[] = [];
    // The typed words and their close synonyms; the looser "related" ones (weight < 0.8) stay out of descriptions.
    for (const alt of concept.alts.filter((alt) => alt.weight >= 0.8)) parts.push(alt.words.length > 1 ? `"${alt.words.join(" ")}"` : alt.words[0]);
    let term = "";
    for (const part of parts) {
      const next = term ? `${term} or ${part}` : part;
      if (next.length > MAX_TERM_LENGTH) break;
      term = next;
    }
    return term;
  });
}

/** Job id → per-concept description score. Empty (search still works, on titles and fields) if the question can't be asked. */
export async function fetchDescriptionScores(db: SupabaseClient, query: Query): Promise<DescriptionScores> {
  const terms = descriptionTerms(query);
  const scores = new Map<number, number[]>();
  if (terms.every((term) => term === "")) return scores;
  try {
    // A slow or hung database must not hold the page: give up after 2.5 s and search titles and fields only.
    const { data, error } = await db.rpc("search_job_descriptions", { terms }).abortSignal(AbortSignal.timeout(TIMEOUT_MS));
    if (error) throw new Error(error.message);
    // One row per job and term (first version of the function), or per job with two arrays (hardened version): both read the same.
    for (const row of (data ?? []) as { job_id: number; term_idx: number | number[]; score: number | number[] }[]) {
      const at = Array.isArray(row.term_idx) ? row.term_idx : [row.term_idx];
      const found = Array.isArray(row.score) ? row.score : [row.score];
      const perTerm = scores.get(row.job_id) ?? terms.map(() => 0);
      at.forEach((term, k) => {
        perTerm[term - 1] = Math.max(perTerm[term - 1] ?? 0, found[k] ?? 0);
      });
      scores.set(row.job_id, perTerm);
    }
  } catch (error) {
    console.error("search_job_descriptions failed; searching titles and fields only:", error instanceof Error ? error.message : error);
    scores.clear();
  }
  return scores;
}
