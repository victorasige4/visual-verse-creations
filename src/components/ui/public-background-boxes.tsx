"use client";
import React from "react";
import { motion, useReducedMotion } from "motion/react";


// https://ui.aceternity.com/registry/background-boxes.json
// Keep the registry cells and Motion interactions. Centre the plane on the
// host and skip cells outside its bounds instead of mounting 15,000 per grid.
export const BoxesCore = ({ width, height }: { width: number; height: number }) => {
  const scale = 0.675;
  const b = Math.tan(14 * Math.PI / 180);
  const a = Math.tan(-48 * Math.PI / 180);
  const halfWidth = width / (2 * scale);
  const halfHeight = height / (2 * scale);
  const radius = Math.ceil((halfWidth - a * halfHeight) / 64);
  const rows = Array.from({ length: radius * 2 }, (_, i) => i - radius);
  const reduced = useReducedMotion();
  const touch = window.matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && width <= 900);
  const colors = ["#2ec4b6", "#5bd7ca", "#8de7da", "#b0f8e7", "#68cbd5"];
  const getRandomColor = () => {
    return colors[Math.floor(Math.random() * colors.length)];
  };

  return (
    <div
      className="vv-registry-plane"
      onPointerDown={touch && !reduced ? event => {
        const cell = (event.target as Element).closest<HTMLElement>("[data-touch-cell]");
        if (!cell?.animate) return;
        cell.getAnimations().forEach(animation => animation.cancel());
        cell.animate(
          [{ backgroundColor: cell.style.getPropertyValue("--vv-highlight") }, { backgroundColor: "transparent" }],
          { duration: 2000, easing: "ease-out" },
        );
      } : undefined}
    >
      {rows.map(i => {
        // Before skewX, a point (x,y) has vertical position y + b*x.
        // Intersect the host's two axis bounds for this 64px strip.
        const x = i * 64;
        const start = Math.floor((Math.max(-halfHeight, (x - halfWidth) / -a) - b * (x + 64)) / 32);
        const end = Math.ceil((Math.min(halfHeight, (x + 64 + halfWidth) / -a) - b * x) / 32);
        const cols = Array.from({ length: end - start }, (_, j) => start + j);
        return (
        <div
          style={{ position: "absolute", left: x, top: start * 32 }}
          key={`row` + i}
          className="relative h-8 w-16 border-l border-slate-700"
        >
          {cols.map((j) => {
            const color = reduced ? "transparent" : getRandomColor();
            const cell = "relative h-8 w-16 border-t border-r border-slate-700";
            const cross = j % 2 === 0 && i % 2 === 0 ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  className="pointer-events-none absolute -top-[14px] -left-[22px] h-6 w-10 stroke-[1px] text-slate-700"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v12m6-6H6"
                  />
                </svg>
              ) : null;
            // Keep the same cells on phones. One shared handler needs no
            // gesture subscriptions or animation controllers per static tile.
            if (touch) return (
              <div key={j} className={cell} data-touch-cell=""
                style={{ "--vv-highlight": color } as React.CSSProperties}>
                {cross}
              </div>
            );
            const highlight = reduced ? undefined : {
              backgroundColor: color, transition: { duration: 0 },
            };
            return (
              <motion.div key={j} className={cell} tabIndex={-1}
                whileHover={highlight} whileTap={highlight}
                animate={{ backgroundColor: "rgba(0,0,0,0)", transition: { duration: 2 } }}>
                {cross}
              </motion.div>
            );
          })}
        </div>
        );
      })}
    </div>
  );
};

export const Boxes = React.memo(BoxesCore);
