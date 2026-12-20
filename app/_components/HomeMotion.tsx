"use client";
// The homepage's one moment of motion: the three big numbers count up and the
// role bars draw in, once, together. Also starts Lenis (smooth scrolling) for
// this page only: it is mounted by app/page.tsx and nowhere else, never on the
// job lists. Both are skipped when the visitor prefers reduced motion. The
// server renders the final numbers, so without JavaScript the page is complete.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css"; // only loaded with this component, so only on the homepage
import { useRef } from "react";
import { formatCount } from "../../lib/public/home";

gsap.registerPlugin(useGSAP);

export function HomeMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const lenis = new Lenis({ autoRaf: true });
        const timeline = gsap.timeline({ defaults: { ease: "power2.out" } });
        root.current?.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
          const end = Number(el.dataset.count);
          const counter = { value: 0 };
          el.textContent = "0";
          timeline.to(
            counter,
            {
              value: end,
              duration: 1.1,
              onUpdate: () => {
                el.textContent = formatCount(Math.round(counter.value));
              },
              // Always finish on the exact number.
              onComplete: () => {
                el.textContent = formatCount(end);
              },
            },
            0,
          );
        });
        timeline.from(root.current?.querySelectorAll("[data-bar]") ?? [], { scaleX: 0, duration: 0.9, ease: "power3.out", stagger: 0.07 }, 0.15);
        return () => lenis.destroy();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
