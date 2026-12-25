import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { GET, POST } from "../../app/api/stop-email/route";
import { EMPTY_PROFILE } from "../../lib/account/profile";
import { JOBS_LISTED, JOBS_SHOWN, jobsForEmail, parseStopCode, renderWeeklyEmail, WEEKLY_EMAIL_ON, type Reader } from "../../lib/account/weekly-email";
import type { PublicJob } from "../../lib/public/jobs";

const TUESDAY = new Date("2027-01-12T07:00:00Z");
const CODE = "3f0c2a52-7d2e-4a55-9a53-0d6a7f1f9c11";

let nextId = 1;
function job(changes: Partial<PublicJob> = {}): PublicJob {
  const id = nextId++;
  return {
    id, title: `Job ${id}`, url: `https://example.com/${id}`, location: null, countries: ["GB"], posted_at: null,
    first_seen_at: "2027-01-08T10:00:00Z", company_id: 1, company_name: "Acme", company_slug: "acme",
    company_category: null, level: "intern", role_family: "swe", cities: ["London"], work_mode: "not_stated",
    grad_year_min: null, grad_year_max: null, languages_required: [], duration_months: null, start_date: null,
    visa_sponsorship: "not_stated", student_agreement: "not_stated", deadline: null, salary_min: null,
    salary_max: null, salary_currency: null, salary_period: null, stack: [], ...changes,
  };
}
const jobs = (n: number, changes: Partial<PublicJob> = {}) => Array.from({ length: n }, () => job(changes));
const reader = (changes: Partial<Reader> = {}): Reader => ({
  profile: { ...EMPTY_PROFILE, grad_year: 2028, languages: ["en"], role_families: ["swe"] },
  savedJobIds: new Set(), weeklySince: "2026-12-01T09:00:00Z", lastSentAt: "2027-01-05T07:00:00Z", stopCode: CODE, ...changes,
});
const count = (r: Reader, list: PublicJob[], now = TUESDAY) => jobsForEmail(r, list, now).length;

describe("when the weekly email is written", () => {
  it("is hidden unless it is switched on", () => assert.equal(WEEKLY_EMAIL_ON, false));

  it("needs three new jobs in a normal week", () => {
    assert.equal(count(reader(), jobs(3)), 3);
    assert.equal(count(reader(), jobs(2)), 0);
  });

  it("is happy with one job after two weeks without an email, and never writes about nothing", () => {
    const quiet = reader({ lastSentAt: "2026-12-29T07:00:00Z" });
    assert.equal(count(quiet, jobs(1)), 1);
    assert.equal(count(quiet, []), 0);
  });

  it("only on Tuesdays, and never twice in a week", () => {
    const quiet = reader({ lastSentAt: null });
    for (let i = 1; i < 7; i++) assert.equal(count(quiet, jobs(5), new Date(TUESDAY.getTime() + i * 86_400_000)), 0, `day ${i}`);
    assert.equal(count(reader({ lastSentAt: "2027-01-12T06:00:00Z" }), jobs(5, { first_seen_at: "2027-01-12T06:30:00Z" })), 0);
    // Last week's went out a little later in the day: this week's still goes.
    assert.equal(count(reader({ lastSentAt: "2027-01-05T07:20:00Z" }), jobs(3)), 3);
  });

  it("writes a first email", () => {
    assert.equal(count(reader({ lastSentAt: null, weeklySince: "2027-01-06T12:00:00Z" }), jobs(3)), 3);
  });

  it("loses no job between two emails, and never repeats one", () => {
    // First seen just before an email and public just after it.
    const late = jobs(3, { first_seen_at: "2027-01-12T06:50:00Z" });
    assert.equal(count(reader(), late), 0);
    assert.equal(count(reader({ lastSentAt: TUESDAY.toISOString() }), late, new Date("2027-01-19T07:00:00Z")), 3);
    const inTime = jobs(3, { first_seen_at: "2027-01-12T00:50:00Z" });
    assert.equal(count(reader(), inTime), 3);
    assert.equal(count(reader({ lastSentAt: TUESDAY.toISOString() }), inTime, new Date("2027-01-19T07:00:00Z")), 0);
  });

  it("never when it is off, and never for an empty profile", () => {
    assert.equal(count(reader({ weeklySince: null }), jobs(5)), 0);
    assert.equal(count(reader({ profile: EMPTY_PROFILE }), jobs(5)), 0);
  });

  it("only has jobs from after the last email, and from after it was turned on", () => {
    const list = [...jobs(3), ...jobs(4, { first_seen_at: "2027-01-04T10:00:00Z" })];
    assert.equal(count(reader(), list), 3);
    assert.equal(count(reader({ weeklySince: "2027-01-09T00:00:00Z" }), list), 0);
  });

  it("leaves out jobs that don't fit, have closed for applications or are already saved", () => {
    const fits = jobs(3);
    const others = [job({ languages_required: ["de"] }), job({ role_family: "growth_gtm" }), job({ grad_year_max: 2027 }), job({ level: "other" }), job({ deadline: "2027-01-11" })];
    assert.deepEqual(jobsForEmail(reader(), [...others, ...fits], TUESDAY).map((j) => j.id).sort(), fits.map((j) => j.id).sort());
    assert.equal(count(reader({ savedJobIds: new Set([fits[0].id]) }), fits), 0);
  });
});

describe("what the weekly email says", () => {
  it("details a few jobs and names every other one", () => {
    const list = jobs(JOBS_SHOWN + 4);
    const { html, text } = renderWeeklyEmail(list, reader());
    for (const { id, title } of list) for (const part of [html, text]) assert.ok(part.includes(`/search?job=${id}&`) && part.includes(title));
    assert.match(text, /Also new/);
    assert.doesNotMatch(renderWeeklyEmail(jobs(1), reader()).text, /Also new|more\./);
  });

  it("stops at a readable length, and says how many are left", () => {
    const list = jobs(JOBS_LISTED + 25);
    const { html, text } = renderWeeklyEmail(list, reader());
    for (const part of [html, text]) {
      assert.match(part, /And 25 more\./);
      assert.ok(!part.includes(`job=${list[JOBS_LISTED].id}&`));
    }
  });

  it("doesn't claim an earlier email in the first one", () => {
    assert.match(renderWeeklyEmail(jobs(3), reader({ lastSentAt: null })).text, /new since you turned this email on/);
  });

  it("for a job in many cities, names the countries they chose", () => {
    const list = [job({ cities: ["Paris", "Zurich", "Warsaw", "Madrid"], countries: ["FR", "ES"] })];
    const wantsSpain = reader({ profile: { ...EMPTY_PROFILE, countries: ["ES", "GB"] } });
    assert.match(renderWeeklyEmail(list, wantsSpain).text, /several places, including Spain\n/);
    assert.match(renderWeeklyEmail(list, reader()).text, /several places, including France and Spain\n/);
  });

  it("says one role, not 1 roles", () => {
    const { subject, text } = renderWeeklyEmail([job({ title: "Data Intern" })], reader());
    assert.equal(subject, "1 new role for you: Data Intern at Acme");
    assert.match(text, /This role is new since we last wrote, and nothing in it rules out/);
  });

  it("never lets a title become HTML or a second header", () => {
    const { subject, html } = renderWeeklyEmail([job({ title: 'Intern\r\nBcc: x@example.com <img src=x onerror="alert(1)">', company_name: "A & B" })], reader());
    assert.doesNotMatch(subject, /[\r\n]/);
    assert.ok(subject.length <= 90);
    assert.doesNotMatch(html, /<img/);
    assert.match(html, /A &#38; B/);
  });

  it("can be stopped in one press, from the email and from the mail app", () => {
    const { html, text, headers } = renderWeeklyEmail(jobs(3), reader());
    assert.match(headers["List-Unsubscribe"], new RegExp(`^<https://[^>]+/api/stop-email\\?code=${CODE}>$`));
    assert.equal(headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
    assert.ok(html.includes(`/stop-email?code=${CODE}`) && text.includes(`/stop-email?code=${CODE}`));
  });

  it("loads nothing from outside, so opening it tells nobody", () => {
    assert.doesNotMatch(renderWeeklyEmail(jobs(3), reader()).html, /<(img|link|script|iframe)|url\(|@import/i);
  });

  it("puts the stop code nowhere but in the stop link", () => {
    const { html, text, subject } = renderWeeklyEmail(jobs(3), reader());
    assert.equal(html.split(CODE).length - 1, 1);
    assert.equal(text.split(CODE).length - 1, 1);
    assert.ok(!subject.includes(CODE));
  });
});

describe("the stop link", () => {
  /** Runs `act` with a made-up database, and gives back the requests that reached it. */
  async function requestsDuring(act: () => unknown): Promise<{ method: string; url: string; body: string }[]> {
    const before = { fetch: globalThis.fetch, url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.SUPABASE_SECRET_KEY };
    const seen: { method: string; url: string; body: string }[] = [];
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://database.invalid";
    process.env.SUPABASE_SECRET_KEY = "made-up";
    globalThis.fetch = async (input, init) => {
      seen.push({ method: init?.method ?? "GET", url: String(input), body: String(init?.body ?? "") });
      return new Response(null, { status: 204 });
    };
    try {
      await act();
    } finally {
      globalThis.fetch = before.fetch;
      if (before.url === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = before.url;
      if (before.key === undefined) delete process.env.SUPABASE_SECRET_KEY;
      else process.env.SUPABASE_SECRET_KEY = before.key;
    }
    return seen;
  }
  const link = `https://rolesnipe.example/api/stop-email?code=${CODE}`;

  it("turns off the email of the person with that code, and nobody else's", async () => {
    let status = 0;
    const [request, ...more] = await requestsDuring(async () => {
      status = (await POST(new Request(link, { method: "POST", body: "List-Unsubscribe=One-Click" }))).status;
    });
    assert.equal(status, 200);
    assert.equal(more.length, 0);
    assert.equal(request.method, "PATCH");
    assert.match(request.url, new RegExp(`/email_settings\\?stop_code=eq\\.${CODE}$`));
    assert.deepEqual(JSON.parse(request.body), { weekly: false });
  });

  it("changes nothing when it is only opened, or when the code is wrong", async () => {
    const answers: Response[] = [];
    const requests = await requestsDuring(async () => {
      answers.push(GET(new Request(link)), await POST(new Request("https://rolesnipe.example/api/stop-email?code=eq.1", { method: "POST" })));
    });
    assert.deepEqual(requests, []);
    assert.equal(answers[0].headers.get("location"), `https://rolesnipe.example/stop-email?code=${CODE}`);
    assert.equal(answers[1].status, 400);
  });
});

it("a stop code is a whole code or nothing", () => {
  assert.equal(parseStopCode(CODE.toUpperCase()), CODE);
  for (const bad of [null, "", "1", `${CODE}x`, "eq.1", "00000000-0000-0000-0000"]) assert.equal(parseStopCode(bad), null);
});
