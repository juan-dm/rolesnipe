// Stops the night shift from changing the live site or database by mistake (docs/night-shift.md, "Never").
// Two users: scripts that write to the live database call refuseAtNight(), and Claude Code runs
// scripts/night-guard-hook.mjs before every shell command and before T3 Code's merge tool. It catches slips,
// not a determined attempt. GitHub's rule on `main` stops direct pushes but asks for no approval, so it doesn't
// stop a merge. Codex doesn't run this hook: for merging, it has only the written rule.
import { execFileSync } from "node:child_process";

/**
 * The night shift works in a separate worktree, either on no branch or on `night/…` (or `night-copy`).
 * By day a worktree has a named branch, and the main checkout is never counted as night.
 * @param {string | null} branch null when no branch is checked out
 * @param {boolean} linkedWorktree
 */
export function isNight(branch, linkedWorktree) {
  if (branch === null) return linkedWorktree;
  return branch.startsWith("night/") || branch === "night-copy";
}

/** @param {string} [cwd] */
export function isNightHere(cwd = process.cwd()) {
  /** @param {string[]} args */
  const git = (args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  let dirs;
  try {
    dirs = git(["rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir"]).split("\n");
  } catch {
    return false; // not a Git folder
  }
  let branch = null;
  try {
    branch = git(["symbolic-ref", "--short", "-q", "HEAD"]);
  } catch {
    // no branch checked out
  }
  return isNight(branch, dirs[0] !== dirs[1]);
}

/** Call before the first write to the live database. @param {string} what */
export function refuseAtNight(what) {
  if (isNightHere()) {
    throw new Error(`Blocked: ${what} writes to the live database, and this is a night shift folder (docs/night-shift.md). Leave it for Juan.`);
  }
}

/** T3 Code's own merge tool, which never goes through the shell. It also turns on auto-merge. */
const T3_MERGE_TOOL = "mcp__t3-code__pull_request_merge";

const WRITES_LIVE = new Set(["crawl", "load-companies", "rls-check", "saved-counts-check"]);
const VERCEL_READS = new Set(["ls", "list", "logs", "inspect", "whoami", "schedules", "help", "--help", "--version"]);

/**
 * Splits a shell command into its simple commands, as words. Text in here-documents and in quotes with
 * spaces is dropped, so a report that only mentions `npm run crawl` isn't taken for running it.
 * @param {string} command
 */
function simpleCommands(command) {
  return command
    .replace(/<<-?\s*(['"]?)(\w+)\1([^\n]*)\n[\s\S]*?\n\s*\2(?=\n|$)/g, "$3")
    .replace(/\\\n/g, " ")
    .replace(/'([^']*)'|"((?:[^"\\]|\\.)*)"/g, (_, a, b) => (/[\s;&|]/.test(a ?? b) ? "TEXT" : (a ?? b)))
    .split(/\n|;|&&|\|\||\||&/)
    .map((part) => {
      const words = part.trim().replace(/^[({]\s*/, "").split(/\s+/).filter(Boolean);
      while (words.length && (/^\w+=/.test(words[0]) || ["command", "time", "env", "npx", "--yes", "-y"].includes(words[0]))) words.shift();
      return words;
    })
    .filter((words) => words.length > 0);
}

/**
 * Why a command is banned at night, or null when it's fine.
 * @param {string} command
 * @returns {string | null}
 */
export function bannedAtNight(command) {
  for (const words of simpleCommands(command)) {
    const [tool, ...rest] = words;
    const has = (/** @type {string} */ word) => rest.includes(word);

    const script =
      tool === "npm" && (rest[0] === "run" || rest[0] === "run-script")
        ? rest[1]
        : tool === "tsx" || tool === "node"
          ? rest.map((word) => /(?:^|\/)scripts\/([\w-]+)\.ts$/.exec(word)?.[1]).find(Boolean)
          : undefined;
    if (script && WRITES_LIVE.has(script)) return `${script} writes to the live database`;
    if (script === "extract" && has("--apply")) return "extract --apply writes to the live database";
    if (script === "eval") {
      const args = rest.slice(tool === "npm" ? 2 : 0);
      if (args.includes("run") || (args.includes("sample") && !args.includes("--dry-run"))) return "this eval command writes to the live database";
    }

    if (tool.replace(/@.*/, "") === "supabase") {
      if (has("db") && has("push") && !has("--dry-run")) return "supabase db push changes the database";
      if (has("db") && (has("reset") || has("query"))) return "this Supabase command can change the database";
      if (has("migration") && (has("repair") || has("up") || has("down"))) return "this Supabase command changes the database";
    }

    if (tool === "gh") {
      if (rest[0] === "pr" && rest[1] === "merge") return "merging puts the site live";
      if (rest[0] === "api" && rest.some((word) => /\/merges?$/.test(word))) return "merging puts the site live";
    }

    if (tool === "git" && has("push")) {
      const args = rest.slice(rest.indexOf("push") + 1);
      if (args.some((word) => /^--force|^--mirror$|^--all$|^-[a-z]*f[a-z]*$|^\+/.test(word))) return "force-pushing is off limits";
      if (args.some((word) => /^(?:.*:)?(?:refs\/heads\/)?main$/.test(word))) return "pushing to main puts the site live";
    }

    if (tool.replace(/@.*/, "") === "vercel" && !VERCEL_READS.has(rest[0])) return "Vercel is for reading only at night";
  }
  return null;
}

/**
 * The same for any tool call, as Claude Code describes it to a hook.
 * @param {string | undefined} toolName
 * @param {{ command?: string } | undefined} input
 * @returns {string | null}
 */
export function bannedToolAtNight(toolName, input) {
  if (toolName === T3_MERGE_TOOL) return "merging puts the site live";
  return bannedAtNight(input?.command ?? "");
}
