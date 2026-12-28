"use client";

import { memo, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import "./background-beams.css";

// These lossless tiles are the exact existing Aceternity-inspired beam artwork
// rendered ahead of time. Previously two 1392 × 632 canvases were stroked and
// synchronously serialised to PNG during every route's module evaluation,
// blocking the main thread before React could reveal the intro on phones.
// Vite now emits fingerprinted assets that browsers decode/cache independently.
import beamBase from "@/assets/background-beams-base.webp";
import beamAccent from "@/assets/background-beams-accent.webp";

const beamStyle: CSSProperties = { backgroundImage: `url("${beamBase}")` };
const accentStyle: CSSProperties = { backgroundImage: `url("${beamAccent}")` };

export const BackgroundBeams = memo(function BackgroundBeams({ className }: { className?: string }) {
  return (
    <div className={cn("vv-background-beams", className)} style={beamStyle} aria-hidden="true">
      <div className="vv-beam-accent is-moving" style={accentStyle} />
    </div>
  );
});
