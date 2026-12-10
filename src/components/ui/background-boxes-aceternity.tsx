import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const DEFAULT_COLORS = [
  "#2ec4b6",
  "#72e4d5",
  "#a5dcd4",
  "#c49a43",
  "#9ed7e8",
  "#4aaec0",
  "#d4f0ea",
  "#087b80",
  "#b5dfe0",
];

type BackgroundBoxesProps = {
  className?: string;
  rows?: number;
  columns?: number;
  colors?: string[];
  lineColor?: string;
};

/**
 * Aceternity UI Background Boxes. The grid geometry and hover-colour
 * interaction follow the registry component; row and column counts are
 * configurable so a full-screen background does not create 15,000 DOM nodes.
 */
export const BoxesCore = ({
  className,
  rows = 34,
  columns = 42,
  colors = DEFAULT_COLORS,
  lineColor = "rgba(126, 225, 215, 0.28)",
}: BackgroundBoxesProps) => {
  const rowItems = Array.from({ length: Math.max(1, Math.min(80, rows)) });
  const columnItems = Array.from({ length: Math.max(1, Math.min(80, columns)) });
  const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];

  return (
    <div
      style={{
        transform: "translate(-40%,-60%) skewX(-48deg) skewY(14deg) scale(0.675) rotate(0deg) translateZ(0)",
      }}
      className={cn(
        "absolute -top-1/4 left-1/4 z-0 flex h-full w-full -translate-x-1/2 -translate-y-1/2 p-4",
        className,
      )}
    >
      {rowItems.map((_, i) => (
        <motion.div
          key={`row${i}`}
          className="relative h-8 w-16 border-l"
          style={{ borderColor: lineColor }}
        >
          {columnItems.map((_, j) => (
            <motion.div
              whileHover={{
                backgroundColor: getRandomColor(),
                transition: { duration: 0 },
              }}
              animate={{ transition: { duration: 2 } }}
              key={`col${j}`}
              className="relative h-8 w-16 border-t border-r"
              style={{ borderColor: lineColor }}
            >
              {j % 2 === 0 && i % 2 === 0 ? (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  className="pointer-events-none absolute -top-[14px] -left-[22px] h-6 w-10 stroke-[1px]"
                  style={{ color: lineColor }}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6v12m6-6H6"
                  />
                </svg>
              ) : null}
            </motion.div>
          ))}
        </motion.div>
      ))}
    </div>
  );
};

export const AceternityBoxes = React.memo(BoxesCore);
