// Claude Code runs this before each shell command and before T3 Code's merge tool (.claude/settings.json).
// Exit code 2 blocks the call.
import { bannedToolAtNight, isNightHere } from "../lib/night-guard.mjs";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const { tool_name: toolName, tool_input: toolInput, cwd } = JSON.parse(input);
const reason = bannedToolAtNight(toolName, toolInput);
if (reason && isNightHere(cwd)) {
  console.error(`Blocked: ${reason}. This is a night shift folder (docs/night-shift.md). Don't try another way: write it in the report and move on.`);
  process.exit(2);
}
