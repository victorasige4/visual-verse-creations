"use client";

import { cn } from "@/lib/utils";
import { BackgroundCubesGrid } from "@/components/ui/background-cubes-grid";

type BackgroundCubesGridDemoProps = {
  className?: string;
};

/**
 * Login-background adaptation of the Aceternity demo.
 * The component is deliberately background-only so the existing Visual Verse
 * login headline, branding and sign-in panel stay in charge of the content.
 */
export default function BackgroundCubesGridDemo({
  className,
}: BackgroundCubesGridDemoProps) {
  return (
    <div
      className={cn("vv-background-cubes-grid-demo", className)}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        width: "100%",
        height: "100%",
        opacity: 0.5,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      <BackgroundCubesGrid
        variant="isometric"
        cellSize={108}
        gap={0.035}
        topColor="#b8eee4"
        leftColor="#2ec4b6"
        rightColor="#087b80"
        amplitude={0.7}
        speed={7}
        damping={0.08}
        idleDelay={1.5}
        glowColor="#8cf5df"
        glow={0.58}
        idleRipples
      />
    </div>
  );
}
