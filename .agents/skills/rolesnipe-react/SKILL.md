---
name: rolesnipe-react
description: Apply Vercel's React and Next.js performance guidance when changing RoleSnipe pages, components, client bundles, or data loading.
---

# React and Next.js in RoleSnipe

Use this guidance with the installed Next.js docs and the decisions in this repo.

- Load independent data concurrently when useful. Attach error handling when starting the requests. Keep authentication and user-dependent reads in their required order.
- Keep server-only data and credentials on the server. Pass the fields a client component actually needs. Keep existing public database and analytics boundaries.
- Keep the client bundle small. Measure a suspected regression before splitting a component or adding memoization. Compute inexpensive derived values during render.
- Start GSAP after the affected parts hydrate. Check reduced motion and keyboard use. When search requests can overlap, prevent an older response from replacing the latest results.
- Send only the minimum non-secret metadata to analytics. Await asynchronous work inside a Next.js after callback if the work needs to finish.

Reference the pinned [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices) for further reading. Check examples against the installed Next.js version and the project rules before using them.
