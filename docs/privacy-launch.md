# Privacy and listing processing · 22 December 2026

## Release state

The production Vercel extract schedule was disabled and inspected as inactive. Crawl remained active. Check both again after any deploy or rollback. The launch branch reduces PostHog to anonymous counts of page views, searches, Apply clicks and two sign-up steps (23 Dec, docs/decisions.md) and removes the extraction route, the external model client and the networked evaluation job. It keeps existing extracted fields, offline tests and catalog scoring. Deployments before this branch still send clicks and signed-in account IDs. No historical PostHog records were deleted in this change.

[Google’s Gemini API terms](https://aistudio.google.com/docs/terms) require adult API users, restrict clients likely to be used by minors and require paid services for covered European audiences. The terms do not clearly exempt internal batch processing. RoleSnipe will not rely on that interpretation. Payment alone would not resolve the age restriction. Do not resume Gemini processing. The local rules processor passed offline checks and its scores are in the README. After deployment verify the classify schedule separately from the disabled extract schedule. The crawler still detects closures, but new jobs without an extraction do not enter public_jobs. Review any older CI workflows before running them.

## Private requests

Migration 20261222223000_privacy_requests.sql is applied. Production grants, duplicate handling and removal of a synthetic request were verified. Check the signed-in form after deployment. The inbox has no email notifications. Assign an operator to check it daily. Never put queue contents into chat, public issues, analytics or logs.

1. In Supabase Table Editor open privacy_requests and process the oldest requested_at first. The route derives the ID and confirmed email from Supabase. Repeated requests of one type keep the original timestamp. Only use the reply address for handling that request.
2. For contact, reply privately and ask which right or question the person wants help with. Verify identity before releasing any records. Never ask for a password or access token. A copy of someone's data includes their rows in profiles, saved_jobs and active_weeks.
3. For analytics_erasure, locate the exact account UUID as the distinct ID in the RoleSnipe PostHog EU project. Check the match. Follow [PostHog deletion instructions](https://posthog.com/docs/privacy/data-storage) to remove the person and associated events and recordings where present. Verify completion before claiming deletion. Unlinked anonymous events cannot be attributed from the account ID alone. Do not infer identity from browser activity.
4. Tell the requester the outcome and any limits. Remove the resolved row by its exact user ID and request type. Account deletion alone does not clear a pending request.

## Before promotion

Confirm the operator name, set a monitored public PRIVACY_CONTACT_EMAIL for people without account access and verify delivery. Confirm the applicable lawful bases, processor transfer safeguards, retention settings for logs, backups and legacy analytics, and the request-handling process against the [GDPR, especially Articles 12–14](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng). Update the notice to match verified settings. Do not represent this implementation as legal approval.
