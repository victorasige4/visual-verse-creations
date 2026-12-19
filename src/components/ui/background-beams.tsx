"use client";

import { memo, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import "./background-beams.css";

// Aceternity Background Beams (Manu Arora), adapted from the component registry
// for Visual Verse's light page surfaces. The original cubic paths form a
// repeatable tile, so even long sections retain the same beam density.
const paths = Array.from({ length: 58 }, (_, i) => {
  const x = i * 7;
  const y = i * 8;
  return `M${-380 + x} ${-189 - y}C${-380 + x} ${-189 - y} ${-312 + x} ${216 - y} ${152 + x} ${343 - y}C${616 + x} ${470 - y} ${684 + x} ${875 - y} ${684 + x} ${875 - y}`;
});
const animatedPaths = paths.filter((_, i) => i % 12 === 1);
const basePath = paths.join("");

// Rasterize once per page, at 2x resolution. Repeating a masked SVG across
// a long section otherwise repaints its 58 curves as new strips scroll in.
function tile(accent: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = 1392;
  canvas.height = 632;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "none";
  ctx.scale(2, 2);
  const light = ctx.createLinearGradient(0, 0, 696, 316);
  light.addColorStop(0, "#2ec4b600");
  light.addColorStop(.42, "#2ec4b6");
  light.addColorStop(.65, "#128b82");
  light.addColorStop(1, "#003f5c00");
  ctx.strokeStyle = accent ? light : "#128b82";
  ctx.globalAlpha = accent ? .55 : .16;
  ctx.lineWidth = accent ? .8 : .6;
  ctx.stroke(new Path2D(accent ? animatedPaths.join("") : basePath));

  const fade = ctx.createLinearGradient(0, 0, 0, 316);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(.16, "white");
  fade.addColorStop(.84, "white");
  fade.addColorStop(1, "transparent");
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 696, 316);
  return `url("${canvas.toDataURL()}")`;
}
const beamStyle: CSSProperties = { backgroundImage: tile(false) };
const accentStyle: CSSProperties = { backgroundImage: tile(true) };

export const BackgroundBeams = memo(function BackgroundBeams({ className }: { className?: string }) {
  return (
    <div className={cn("vv-background-beams", className)} style={beamStyle} aria-hidden="true">
      <div className="vv-beam-accent is-moving" style={accentStyle} />
    </div>
  );
});
