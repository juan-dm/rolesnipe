// Next.js runs this file in the browser before the page becomes interactive.
// It starts PostHog as a page-view counter only. /privacy describes exactly this setup,
// and tests/account/privacy.test.ts fails if these options or the code around them change.
import posthog from "posthog-js";
import { anonymizeEvent } from "./lib/analytics";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

// No key means no analytics. The key is only set on Vercel Production,
// so local dev and preview deploys don't skew the numbers.
if (key) {
  posthog.init(key, {
    api_host: "https://eu.i.posthog.com", // EU servers (the default is US)
    defaults: "2026-08-30", // pinned version of PostHog's recommended behaviour
    cookieless_mode: "always", // no cookies or browser storage; PostHog's server counts visitors
    person_profiles: "never", // no person records, so an identify call would do nothing
    capture_pageview: "history_change", // count the first load and every client-side navigation
    capture_pageleave: false,
    autocapture: false, // no clicks
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_exceptions: false,
    capture_performance: false, // no web vitals or network timing
    disable_session_recording: true,
    disable_surveys: true,
    disable_product_tours: true,
    disable_conversations: true,
    disable_web_experiments: true,
    advanced_disable_flags: true, // no feature flags, and no remote config that could switch features on
    disable_external_dependency_loading: true, // never load extra scripts from PostHog
    mask_personal_data_properties: true, // ad click ids in addresses are masked before before_send runs
    before_send: anonymizeEvent,
  });
}
