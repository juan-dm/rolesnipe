"use client";
// Moves the map's crosshair, and the floating label that rides next to it,
// between the cities with the most jobs. It draws nothing itself: EuropeMap
// renders the whole picture on the server, and this finds the crosshair and
// label inside the same figure. Without JavaScript, or under "reduce motion",
// the crosshair rests on the biggest city and the chips under the map have every count.
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef } from "react";
import { formatCount } from "../../lib/public/home";
import { pillSide } from "../../lib/public/home-sections";

gsap.registerPlugin(useGSAP);

export type Stop = { name: string; count: number; x: number; y: number };

export function MapTour({ stops, width, height }: { stops: Stop[]; width: number; height: number }) {
  const marker = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const figure = marker.current?.parentElement;
      const cross = figure?.querySelector<SVGGElement>("[data-crosshair]");
      const pill = figure?.querySelector<HTMLElement>("[data-pill]");
      const inner = figure?.querySelector<HTMLElement>("[data-pill-inner]");
      const name = figure?.querySelector<HTMLElement>("[data-map-name]");
      const count = figure?.querySelector<HTMLElement>("[data-map-count]");
      if (!cross || !pill || !inner || !name || !count || stops.length < 2) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // One tween moves a point in map units; every frame the crosshair and the label follow it.
        const point = { x: stops[0].x, y: stops[0].y };
        const place = () => {
          cross.setAttribute("transform", `translate(${point.x} ${point.y})`);
          pill.style.left = `${(point.x / width) * 100}%`;
          pill.style.top = `${(point.y / height) * 100}%`;
          // The label flips sides in the right half of the map so it stays inside it.
          inner.style.transform =
            pillSide(point.x, width) === "right" ? "translate(1.9rem,-50%)" : "translate(calc(-100% - 1.9rem),-50%)";
        };
        const shown = { value: stops[0].count };
        const timeline = gsap.timeline({ repeat: -1 });
        // Stop 0 is where the crosshair starts, so the loop is: hold, then visit each next city and come back.
        [...stops.slice(1), stops[0]].forEach((stop) => {
          timeline
            .to(point, { x: stop.x, y: stop.y, duration: 1.3, ease: "power2.inOut", delay: 1.6, onUpdate: place })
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
          point.x = stops[0].x;
          point.y = stops[0].y;
          place();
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
