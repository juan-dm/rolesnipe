"use client";
// Moves the map's crosshair between the cities with the most jobs and updates
// the label ("London 214 open roles"). It draws nothing itself: EuropeMap
// renders the whole picture on the server, and this finds the crosshair and
// label inside the same figure. Without JavaScript, or under "reduce motion",
// the crosshair rests on the biggest city and the list under the map has every count.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { formatCount } from "../../lib/public/home";

gsap.registerPlugin(useGSAP);

export type Stop = { name: string; count: number; x: number; y: number };

export function MapTour({ stops }: { stops: Stop[] }) {
  const marker = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const figure = marker.current?.parentElement;
      const cross = figure?.querySelector<SVGGElement>("[data-crosshair]");
      const name = figure?.querySelector<HTMLElement>("[data-map-name]");
      const count = figure?.querySelector<HTMLElement>("[data-map-count]");
      if (!cross || !name || !count || stops.length < 2) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(cross, { x: stops[0].x, y: stops[0].y });
        const shown = { value: stops[0].count };
        const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0 });
        // Stop 0 is where the crosshair starts, so the loop is: hold, then visit each next city and come back.
        [...stops.slice(1), stops[0]].forEach((stop) => {
          timeline
            .to(cross, { x: stop.x, y: stop.y, duration: 1.3, ease: "power2.inOut", delay: 1.6 })
            .call(() => {
              name.textContent = stop.name;
            })
            .to(shown, {
              value: stop.count,
              duration: 0.6,
              ease: "power1.out",
              onUpdate: () => {
                count.textContent = formatCount(Math.round(shown.value));
              },
            }, "<");
        });
        const ring = cross.querySelector("[data-ring]");
        if (ring) gsap.to(ring, { rotation: 360, duration: 14, ease: "none", repeat: -1, svgOrigin: "0 0" });
        return () => {
          name.textContent = stops[0].name;
          count.textContent = formatCount(stops[0].count);
        };
      });
      return () => mm.revert();
    },
    { scope: marker },
  );

  return <span ref={marker} hidden />;
}
