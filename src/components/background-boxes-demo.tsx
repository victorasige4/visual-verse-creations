"use client";

import { memo, useEffect, useRef } from "react";
import { animate } from "motion/react";
import { cn } from "@/lib/utils";

// Aceternity UI background-boxes-demo. Both public surfaces share the registry
// grid, mask and two-second colour fade. Paint the repeating borders and
// crosses in CSS, reserving Motion elements for cells the pointer visits.
const palette = ["#2ec4b6", "#72e4d5", "#9ed7e8", "#4aaec0", "#a5dcd4", "#e8c77b"];
const cells = Array.from({ length: 32 }, (_, i) => i);

export default memo(function BackgroundBoxesDemo({className}: {className?: string}) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = grid.current;
    const host = layer?.parentElement?.parentElement;
    if (!layer || !host) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const active = new Map<HTMLElement, {stop: () => void}>();
    let cursor = 0, frame = 0, last = "";
    const reset = () => {
      cancelAnimationFrame(frame);
      last = "";
      for (const [tile, animation] of active) {
        animation.stop();
        tile.style.opacity = "0";
      }
      active.clear();
    };
    const paint = (event: PointerEvent) => {
      if (reduced.matches || (event.pointerType === "touch" && event.type === "pointermove")) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = host.getBoundingClientRect();
        const x = event.clientX - rect.left - rect.width / 2;
        const y = event.clientY - rect.top - rect.height / 2;
        // Invert the rendered transform, including the registry's 0.675 scale.
        const {a,b,c,d} = new DOMMatrix(getComputedStyle(layer).transform).inverse();
        const left = Math.floor((x*a + y*c) / 64) * 64;
        const top = Math.floor((x*b + y*d) / 32) * 32;
        const key = left + "," + top;
        if (key === last && event.type !== "pointerdown") return;
        last = key;
        const tile = layer.children[cursor++ % cells.length] as HTMLElement;
        active.get(tile)?.stop();
        tile.style.transform = `translate(${left}px,${top}px)`;
        tile.style.backgroundColor = palette[Math.floor(Math.random() * palette.length)];
        active.set(tile, animate(tile, { opacity: [.62,0] }, {duration: 2, ease: "easeOut"}));
      });
    };
    const leave = () => { last = ""; };
    host.addEventListener("pointermove", paint, { passive:true });
    host.addEventListener("pointerdown", paint, { passive:true });
    host.addEventListener("pointerleave", leave);
    reduced.addEventListener("change", reset);
    return () => {
      reset();
      host.removeEventListener("pointermove", paint);
      host.removeEventListener("pointerdown", paint);
      host.removeEventListener("pointerleave", leave);
      reduced.removeEventListener("change", reset);
    };
  }, []);

  return <div aria-hidden="true" className={cn("vv-background-boxes vv-demo-boxes", className)}>
    <div className="vv-box-grid" ref={grid}>
      {cells.map(i => <span className="vv-demo-cell" key={i}/>)}
    </div>
  </div>;
});
