---
name: wrap-up
description: Close a RoleSnipe session or hand it to the other agent. Use when Juan says "wrap up" or "let's stop".
---

1. Update `docs/status.md` so that someone with no memory of this session can carry on: current step, anything blocked. Replace old text instead of adding to it, and keep it under one page. It's public, so no user numbers, business plans or private details. What was done goes at the end of `docs/build-log.md`.
2. If Juan changed direction today, check that `docs/roadmap.md` says so, merged or in an open pull request.
3. Run `npm run check`, commit and push the branch, finished or not. Unfinished work stays a draft pull request with its task number. Finished work is marked ready. Don't merge to `main` here.
4. **Write "For tonight".** One comment, on the task's pull request if it's about that task, otherwise on the open Night report issue:

   ```
   **For tonight**
   Do first: …
   Leave alone: …
   ```

   Take it from what Juan said today. If he said nothing about the night, propose it from this week's goal and show it to him before posting. It's public. Write `night shift: continue this` on a pull request only if Juan said the night may finish that one.
5. Tell Juan the branch, the preview link, what wasn't tested, and what you wrote for tonight.
