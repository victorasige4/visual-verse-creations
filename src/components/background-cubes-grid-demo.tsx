"use client";

import { BackgroundCubesGrid } from "@/components/ui/background-cubes-grid";

export default function BackgroundCubesGridDemo() {
  return (
    <div className="relative isolate flex min-h-[32rem] w-full items-center justify-center overflow-hidden bg-[#003f5c]">
      <BackgroundCubesGrid className="pointer-events-none absolute inset-0 z-0 opacity-50" />
      <div className="pointer-events-none relative z-10 mx-auto max-w-2xl px-6 text-center">
        <p className="mb-4 text-xs font-bold tracking-[0.24em] text-[#8ce8dc]">
          VISUAL VERSE CONSOLE
        </p>
        <h1 className="text-balance text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          One clear space for creative work.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-[#d0eeea]">
          A flat, interactive isometric cube field inspired by the Visual Verse landing-page background.
        </p>
      </div>
    </div>
  );
}
