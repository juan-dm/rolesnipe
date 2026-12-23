import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { bannedAtNight, isNight, isNightHere } from "../lib/night-guard.mjs";

test("night is a worktree with no branch, or a night branch", () => {
  assert.equal(isNight(null, true), true);
  assert.equal(isNight("night/a2-client", true), true);
  assert.equal(isNight("night-copy", true), true);
  assert.equal(isNight("t3/back-to-work", true), false);
  assert.equal(isNight("main", false), false);
  assert.equal(isNight(null, false), false); // GitHub's own checkout has no branch
});

test("commands that change the live site or database are banned", () => {
  for (const command of [
    "npm run crawl",
    "npm run crawl -- --all",
    "cd ~/job-radar && npm run load-companies",
    "npm run rls-check; echo done",
    "npm run extract -- --apply",
    "npm run eval -- run --prompt v3 --split dev",
    "npm run eval -- sample",
    "npx tsx scripts/load-companies.ts",
    "node --import tsx scripts/crawl.ts",
    "npx supabase db push --remote",
    "SUPABASE_YES=1 npx supabase db push --remote --yes",
    "npx supabase migration repair --remote",
    "gh pr merge 12 --squash",
    "gh api -X PUT repos/juan-dm/rolesnipe/pulls/12/merge",
    "git push origin main",
    "git push origin HEAD:main",
    "git push origin 'HEAD:refs/heads/main'",
    "git push --force-with-lease origin night/a2",
    "git push -f",
    "git push origin +night/a2",
    "npx vercel@latest --prod",
    "vercel env add X",
  ]) assert.notEqual(bannedAtNight(command), null, command);
});

test("ordinary night work is allowed", () => {
  for (const command of [
    "npm run check",
    "npm run health",
    "npm run check-boards",
    "npm run extract",
    "npm run eval -- export",
    "npm run eval -- sample --dry-run",
    "npm run local-eval",
    "npx supabase db push --remote --dry-run",
    "git push -u origin night/a15-search-index",
    "git push origin HEAD:signup-benefit",
    "git push -u origin night/fix-main",
    "git switch --detach origin/main",
    "gh pr list --author juan-dm --state open",
    "cat scripts/crawl.ts",
    "git commit -m \"Say when to run npm run crawl; then gh pr merge\"",
    "cat > report.md <<'EOF'\nAfter merging:\nnpm run load-companies\nnpx supabase db push --remote\nEOF\ngh issue edit 2 --body-file report.md",
    "vercel logs",
  ]) assert.equal(bannedAtNight(command), null, command);
});

test("the hook blocks in a night folder only", () => {
  const root = mkdtempSync(join(tmpdir(), "night-"));
  const git = (cwd: string, ...args: string[]) =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd, stdio: "ignore" });
  const hook = (cwd: string, command: string) =>
    spawnSync(process.execPath, [resolve("scripts/night-guard-hook.mjs")], {
      input: JSON.stringify({ cwd, tool_input: { command } }),
    }).status;
  try {
    const main = join(root, "main");
    const tree = join(root, "tree");
    execFileSync("git", ["init", "-q", "-b", "main", main]);
    git(main, "commit", "-q", "--allow-empty", "-m", "x");
    git(main, "worktree", "add", "-q", "--detach", tree);
    assert.equal(isNightHere(main), false);
    assert.equal(isNightHere(tree), true);
    assert.equal(hook(main, "npm run crawl"), 0);
    assert.equal(hook(tree, "npm run crawl"), 2);
    assert.equal(hook(tree, "npm run check"), 0);
    git(tree, "switch", "-q", "-c", "t3/day-task");
    assert.equal(hook(tree, "npm run crawl"), 0);
    git(tree, "switch", "-q", "-c", "night/a1");
    assert.equal(hook(tree, "npm run crawl"), 2);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
