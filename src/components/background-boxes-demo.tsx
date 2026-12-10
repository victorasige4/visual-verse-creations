"use client";
import React from "react";
import { AceternityBoxes } from "@/components/ui/background-boxes-aceternity";
import { cn } from "@/lib/utils";

type BackgroundBoxesDemoProps = {
  className?: string;
};

/**
 * The official Aceternity background-boxes visual adapted as a decorative
 * backdrop for the existing Visual Verse Console login hero.
 */
export default function BackgroundBoxesDemo({ className }: BackgroundBoxesDemoProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("vv-auth-background-boxes-demo absolute inset-0 w-full overflow-hidden", className)}
    >
      <div className="vv-auth-background-boxes-mask absolute inset-0 z-20 pointer-events-none" />
      <AceternityBoxes
        rows={34}
        columns={42}
        className="vv-auth-background-boxes-grid"
        colors={[
          "#2ec4b6",
          "#72e4d5",
          "#a5dcd4",
          "#c49a43",
          "#9ed7e8",
          "#4aaec0",
          "#d4f0ea",
          "#087b80",
          "#b5dfe0",
        ]}
        lineColor="rgba(126, 225, 215, 0.28)"
      />
    </div>
  );
}
