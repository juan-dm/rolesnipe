"use client";
// The homepage search bar. It is a plain GET form to /search, so it works
// without JavaScript. With JavaScript (and motion allowed) the placeholder
// types and deletes real example searches; it stops while the box has focus
// or text, and under "reduce motion" it just shows the first example.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";

gsap.registerPlugin(useGSAP);

const EXAMPLES = [
  "SWE internship in Berlin",
  "graduate data roles in London",
  "junior product jobs in Paris",
  "AI internship in Amsterdam",
  "Madrid data internship, English only",
];

export function SearchBox() {
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useGSAP(
    () => {
      const box = input.current;
      if (!box) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // GSAP tweens a number (how many letters are showing); each update cuts the text to that length.
        const typed = { letters: 0 };
        const timeline = gsap.timeline({ repeat: -1 });
        for (const text of EXAMPLES) {
          const show = () => {
            box.placeholder = text.slice(0, Math.round(typed.letters)) || "\u00a0";
          };
          timeline
            .fromTo(typed, { letters: 0 }, { letters: text.length, duration: text.length * 0.05, ease: "none", onUpdate: show })
            .to(typed, { letters: 0, duration: text.length * 0.022, ease: "none", delay: 1.7, onUpdate: show });
        }
        const stop = () => {
          timeline.pause();
          box.placeholder = EXAMPLES[0];
        };
        const resume = () => {
          if (box.value === "") timeline.play();
        };
        box.addEventListener("focus", stop);
        box.addEventListener("blur", resume);
        return () => {
          box.removeEventListener("focus", stop);
          box.removeEventListener("blur", resume);
          box.placeholder = EXAMPLES[0];
        };
      });
      return () => mm.revert();
    },
    { scope: form },
  );

  return (
    <form
      ref={form}
      method="get"
      action="/search"
      role="search"
      data-track="search"
      className="home-search mx-auto flex w-full max-w-2xl items-center gap-2 rounded-full border border-rule bg-surface p-1.5 pl-5"
    >
      <input type="hidden" name="group" value="tech" />
      <label htmlFor="home-q" className="sr-only">
        Search early-career tech jobs by role, city or company
      </label>
      <input
        ref={input}
        id="home-q"
        name="q"
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={EXAMPLES[0]}
        className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted"
      />
      <button type="submit" className="h-11 shrink-0 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90">
        Search
      </button>
    </form>
  );
}
