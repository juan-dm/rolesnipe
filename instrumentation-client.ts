// Next.js runs this file in the browser before the page becomes interactive.
// It starts PostHog as an anonymous counter of page views, searches,
// Apply clicks, three sign-up steps (panel seen, Continue pressed, new account made) and the answer to
// "Where did you hear about us?". /privacy describes exactly this setup,
// and tests/account/privacy.test.ts fails if these options or the code around them change.
import posthog from "posthog-js";
import { HEARD_FROM_ANSWERED } from "./lib/account/heard-from";
import { anonymizeEvent, heardFrom, SIGNUP_DONE, SIGNUP_PANEL_SEEN, type COUNTED } from "./lib/analytics";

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
    autocapture: false, // no clicks, except the two counted below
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

  // Counts one thing: the name only, never the words or the job. Sent at once as a beacon (a request
  // the browser finishes even if the page closes), because most of these lead to another page.
  const count = (name: (typeof COUNTED)[number]) => posthog.capture(name, {}, { transport: "sendBeacon", send_instantly: true });

  // A search: a form marked data-track="search", sent with something typed in it.
  document.addEventListener("submit", ({ target }) => {
    if (!(target instanceof HTMLFormElement) || target.dataset.track !== "search") return;
    if (String(new FormData(target).get("q") ?? "").trim()) count("search");
  });

  // An Apply click: any link marked data-track="apply", which opens the job on the employer's site.
  const onClick = ({ target }: Event) => {
    if (target instanceof Element && target.closest('a[data-track="apply"]')) count("apply_click");
  };
  document.addEventListener("click", onClick);
  document.addEventListener("auxclick", (event) => {
    if (event.button === 1) onClick(event); // the middle button opens a new tab
  });

  // Signing up from a Save button: how often the panel opens, and how often its Google button is pressed.
  document.addEventListener(SIGNUP_PANEL_SEEN, () => count("signup_panel"));
  document.addEventListener("click", ({ target }) => {
    if (target instanceof Element && target.closest('button[data-track="signup_continue"]')) count("signup_continue");
  });
  document.addEventListener(SIGNUP_DONE, () => count("signup_done"));

  // The question after a first save. Only our own fixed answers are counted, each under its own name.
  document.addEventListener(HEARD_FROM_ANSWERED, (event) => {
    const answer = heardFrom((event as CustomEvent).detail);
    if (answer) count(answer);
  });
}
