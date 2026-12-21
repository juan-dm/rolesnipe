---
name: rolesnipe-postgres
description: Apply Supabase's Postgres guidance to RoleSnipe queries, migrations, indexes, full-text search, and row-level access.
---

# Postgres in RoleSnipe

- Start from the permissions model. Keep raw listings in private storage and return only the approved columns and scores. For user-owned records use the verified Supabase identity, and test the policy with the actual application roles.
- Check both the caller's permission and the effective data privileges for any database function. If a reviewed helper needs elevated privileges, restrict its schema, search path, callers and returned data.
- Use the actual query shape and query plan to choose indexes. Check foreign key columns and common filters when reviewing a slow query. Keep transactions short, and design repeated or concurrent runs to preserve consistency.
- When writing a migration, follow the production approval process in `AGENTS.md`. Use the project-scoped read-only connector for inspection and keep changes in migration files.

Reference the pinned [Supabase Postgres Best Practices](https://github.com/supabase/agent-skills/tree/c9be0e931b7930f7d02126d04774d904c381e7d7/skills/supabase-postgres-best-practices) for further reading. Check examples against RoleSnipe's schema, roles and Supabase project settings before using them.
