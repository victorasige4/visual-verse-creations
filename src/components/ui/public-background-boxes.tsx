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
  const colors = [
    "#93c5fd",
    "#f9a8d4",
    "#86efac",
    "#fde047",
    "#fca5a5",
    "#d8b4fe",
    "#93c5fd",
    "#a5b4fc",
    "#c4b5fd",
  ];
  const getRandomColor = () => {
    return colors[Math.floor(Math.random() * colors.length)];
  };

  return (
    <div
      className="vv-registry-plane"
    >
      {rows.map(i => {
        // Before skewX, a point (x,y) has vertical position y + b*x.
        // Intersect the host's two axis bounds for this 64px strip.
        const x = i * 64;
        const start = Math.floor((Math.max(-halfHeight, (x - halfWidth) / -a) - b * (x + 64)) / 32);
        const end = Math.ceil((Math.min(halfHeight, (x + 64 + halfWidth) / -a) - b * x) / 32);
        const cols = Array.from({ length: end - start }, (_, j) => start + j);
        return (
        <motion.div
          style={{ position: "absolute", left: x, top: start * 32 }}
          key={`row` + i}
          className="relative h-8 w-16 border-l border-slate-700"
        >
          {cols.map((j) => {
            const highlight = reduced ? undefined : {
              backgroundColor: getRandomColor(), transition: { duration: 0 },
            };
            return (
            <motion.div
              whileHover={highlight}
              whileTap={highlight}
              tabIndex={-1}
              animate={{
                backgroundColor: "rgba(0,0,0,0)",
                transition: { duration: 2 },
              }}
              key={`col` + j}
              className="relative h-8 w-16 border-t border-r border-slate-700"
            >
              {j % 2 === 0 && i % 2 === 0 ? (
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
              ) : null}
            </motion.div>
            );
          })}
        </motion.div>
        );
      })}
    </div>
  );
};

export const Boxes = React.memo(BoxesCore);
