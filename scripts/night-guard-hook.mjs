// Claude Code runs this before each shell command (.claude/settings.json). Exit code 2 blocks the command.
import { bannedAtNight, isNightHere } from "../lib/night-guard.mjs";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { tool_input: tool, cwd } = JSON.parse(input);
const reason = bannedAtNight(tool?.command ?? "");
if (reason && isNightHere(cwd)) {
  console.error(`Blocked: ${reason}. This is a night shift folder (docs/night-shift.md). Don't try another way: write it in the report and move on.`);
  process.exit(2);
}
