"use client";
// The homepage's motion: the big numbers count up and the role bars draw in,
// once, together; the sections under the hero ease in as they scroll into view; the hero card floats gently (yoyo) for as long as the page is open. Also starts Lenis (smooth scrolling) for
// this page only: it is mounted by app/page.tsx and nowhere else, never on the
// job lists. Both are skipped when the visitor prefers reduced motion. The
// server renders the final numbers, so without JavaScript the page is complete.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css"; // only loaded with this component, so only on the homepage
import "./home.css"; // homepage-only styles, same reason
import { useRef } from "react";
import { formatCount } from "../../lib/public/home";
import { useHydrated } from "./HydrationMark";

gsap.registerPlugin(useGSAP);

export function HomeMotion({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  // Wait until the streamed parts (hero card, live sections) have hydrated, then animate.
  const hydrated = useHydrated(["hero", "live"]);

  useGSAP(
    () => {
      if (!hydrated) return;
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
        // Sections below the fold ease in once as they scroll into view. The cards' tilt is the CSS
        // `rotate` property, so moving them with transform keeps it.
        const revealed = root.current?.querySelectorAll<HTMLElement>("[data-reveal]") ?? [];
        gsap.set(revealed, { opacity: 0, y: 28 });
        const seen = new IntersectionObserver(
          (entries) => {
            entries
              .filter((entry) => entry.isIntersecting)
              .forEach((entry, index) => {
                gsap.to(entry.target, { opacity: 1, y: 0, duration: 0.8, delay: index * 0.1, ease: "power2.out" });
                seen.unobserve(entry.target);
              });
          },
          { threshold: 0.15 },
        );
        revealed.forEach((el) => seen.observe(el));
        const card = root.current?.querySelector("[data-float]");
        if (card) gsap.to(card, { y: -10, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1 });
        return () => {
          seen.disconnect();
          gsap.set(revealed, { clearProps: "opacity,transform" });
          lenis.destroy();
        };
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [hydrated] },
  );

  return <div ref={root}>{children}</div>;
}
