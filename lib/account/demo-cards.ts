/** Invented cards for /demo-tracker. Any match with a real company or person is chance. */
import type { BoardRow } from "../../app/saved/Board";
import type { Status } from "./board";

const DAY = 24 * 60 * 60 * 1000;

// Title, company, column, days since applying (null: not applied yet), note.
const CARDS: [string, string, Status, number | null, string][] = [
  ["Software Engineering Intern, Summer 2027", "Northlight Labs", "saved", null, "Needs a cover letter. Ask Ana to read it."],
  ["Data Analyst Working Student", "Kiebitz Energie", "saved", null, ""],
  ["Graduate Product Manager", "Marlow & Finch", "saved", null, "Closes at the end of the month."],
  ["Machine Learning Intern", "Tessera AI", "applied", 3, "Sent the CV with the robotics project first."],
  ["Backend Engineer, New Grad 2027", "Paperkite", "applied", 8, ""],
  ["Junior Solutions Engineer", "Oriol Systems", "applied", 12, "Spanish and English."],
  ["Forward Deployed Engineer Intern", "Halyard", "interview", 19, "Call on Thursday at 15:00. Prepare one project to explain."],
  ["Data Engineering Intern", "Grachtwerk", "interview", 24, "Second round: a short SQL task."],
  ["Junior Frontend Developer", "Petit Canal", "offer", 33, "Answer by Friday."],
  ["AI Research Intern", "Quillon", "rejected", 28, "They want a master's student. Try again next year."],
];

export function demoCards(now: Date): BoardRow[] {
  return CARDS.map(([title, company_name, status, applied, notes], index) => ({
    id: index + 1,
    title,
    company_name,
    apply_url: "https://example.com/",
    status,
    applied_on: applied === null ? null : new Date(now.getTime() - applied * DAY).toISOString().slice(0, 10),
    notes,
    saved_at: new Date(now.getTime() - ((applied ?? 0) + index + 1) * DAY).toISOString(),
  }));
}
