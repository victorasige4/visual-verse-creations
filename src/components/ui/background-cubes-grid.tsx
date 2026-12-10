"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type BackgroundCubesGridProps = {
  className?: string;
  /** Controls the spacing of the flat homepage-style cube tiles. */
  cellSize?: number;
  gap?: number;
  topColor?: string;
  leftColor?: string;
  rightColor?: string;
  /** Strength of the pointer-reactive lift. */
  amplitude?: number;
  /** Speed of the subtle pointer ripple. */
  speed?: number;
  idleRipples?: boolean;
  glowColor?: string;
};

/**
 * Visual Verse adaptation of Aceternity's Background Cubes Grid.
 * It uses the same flat 2D isometric canvas treatment as the Visual Verse
 * homepage hero, rather than a tilted Three.js camera.
 */
export function BackgroundCubesGrid({
  className,
  cellSize = 54,
  gap = 0.12,
  topColor = "#ffffff",
  leftColor = "#ebf9f6",
  rightColor = "#d8f2ef",
  amplitude = 1,
  speed = 7,
  idleRipples = false,
  glowColor = "#2ec4b6",
}: BackgroundCubesGridProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const canvas = document.createElement("canvas");
    canvas.className = "vv-home-cubes-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.opacity = "0.5";
    canvas.style.pointerEvents = "none";
    canvas.style.userSelect = "none";
    host.appendChild(canvas);

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      canvas.remove();
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    let width = 1;
    let height = 1;
    let dpr = 1;
    let tiles: Array<{ x: number; y: number; a: number; b: number }> = [];
    let frame = 0;
    let running = false;
    let visible = false;
    let lastDraw = 0;
    const pointer = { x: 0, y: 0, active: false, energy: 0 };
    const color = {
      top: topColor,
      topLit: glowColor,
      left: leftColor,
      right: rightColor,
      edge: "rgba(0,63,92,.16)",
    };

    const mix = (hexA: string, hexB: string, amount: number) => {
      const t = Math.max(0, Math.min(1, amount));
      const a = Number.parseInt(hexA.slice(1), 16);
      const b = Number.parseInt(hexB.slice(1), 16);
      const channel = (shift: number) =>
        Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
      return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
    };

    const poly = (points: number[][], fill: string) => {
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let index = 1; index < points.length; index += 1) {
        ctx.lineTo(points[index][0], points[index][1]);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      const seconds = now / 1000;
      pointer.energy += (Number(pointer.active) - pointer.energy) * 0.085;

      for (const tile of tiles) {
        const distance = Math.hypot(tile.x - pointer.x, tile.y - pointer.y);
        const interactive =
          pointer.energy *
          Math.exp(-distance / 230) *
          (0.45 + 0.55 * Math.cos(distance * 0.026 - seconds * speed));
        const idle = idleRipples && !pointer.active
          ? Math.max(0, Math.sin(seconds * 0.35 - distance * 0.008)) * 0.025
          : 0;
        const wave = Math.min(1, Math.max(0, interactive + idle));
        const lift = wave * 23 * amplitude;
        const depth = 3 + wave * 13;
        const x = tile.x;
        const y = tile.y - lift;
        const a = tile.a;
        const b = tile.b;
        const left = [x - a, y];
        const top = [x, y - b];
        const right = [x + a, y];
        const bottom = [x, y + b];

        poly(
          [left, bottom, [bottom[0], bottom[1] + depth], [left[0], left[1] + depth]],
          mix(color.left, color.topLit, wave * 0.4),
        );
        poly(
          [bottom, right, [right[0], right[1] + depth], [bottom[0], bottom[1] + depth]],
          mix(color.right, color.topLit, wave * 0.33),
        );
        poly([left, top, right, bottom], mix(color.top, color.topLit, wave * 0.95));
        ctx.beginPath();
        ctx.moveTo(left[0], left[1]);
        ctx.lineTo(top[0], top[1]);
        ctx.lineTo(right[0], right[1]);
        ctx.strokeStyle = color.edge;
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
    };

    const stop = () => {
      running = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
    };

    const tick = (now: number) => {
      if (!running) return;
      frame = window.requestAnimationFrame(tick);
      if (now - lastDraw < (coarse.matches ? 50 : 40)) return;
      lastDraw = now;
      draw(now);
      if (!pointer.active && pointer.energy < 0.005) {
        pointer.energy = 0;
        draw(0);
        stop();
      }
    };

    const start = () => {
      if (
        running ||
        reduced.matches ||
        !visible ||
        document.hidden ||
        (!pointer.active && pointer.energy < 0.005)
      ) return;
      running = true;
      frame = window.requestAnimationFrame(tick);
    };

    const handlePointer = (event: PointerEvent) => {
      if (event.pointerType === "touch" && event.type === "pointermove") return;
      const rect = host.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active =
        pointer.x >= 0 &&
        pointer.x <= rect.width &&
        pointer.y >= 0 &&
        pointer.y <= rect.height;
      start();
    };

    const handlePointerEnd = () => {
      pointer.active = false;
      start();
    };

    const resize = () => {
      const rect = host.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(
        window.devicePixelRatio || 1,
        coarse.matches ? 1 : 1.4,
        Math.sqrt((coarse.matches ? 850000 : 3200000) / (width * height)),
      );
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // At the default density this matches the landing-page hero's tile scale.
      const half = Math.max(32, Math.min(58, Math.floor(width / (cellSize / 2.57))));
      const halfHeight = half * 0.47;
      const rowGap = halfHeight * (1 + (gap - 0.12) * 0.15);
      const columnGap = half * 2;
      tiles = [];
      for (let row = -2; row < Math.ceil(height / rowGap) + 3; row += 1) {
        const y = row * rowGap;
        for (let column = -2; column < Math.ceil(width / columnGap) + 3; column += 1) {
          tiles.push({
            x: column * columnGap + (row % 2 ? half : 0),
            y,
            a: half,
            b: halfHeight,
          });
        }
      }
      draw(0);
    };

    const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(host);
    else window.addEventListener("resize", resize, { passive: true });

    const intersectionObserver = "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
          visible = Boolean(entries[0]?.isIntersecting);
          if (visible) start();
          else stop();
        }, { threshold: 0.01 })
      : null;
    if (intersectionObserver) intersectionObserver.observe(host);
    else visible = true;

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    const handleMotionChange = () => {
      if (reduced.matches) {
        stop();
        pointer.active = false;
        pointer.energy = 0;
        draw(0);
      } else {
        start();
      }
    };
    const handleBlur = () => {
      pointer.active = false;
      pointer.energy = 0;
      stop();
      draw(0);
    };

    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });
    window.addEventListener("pointerup", handlePointerEnd, { passive: true });
    window.addEventListener("pointercancel", handlePointerEnd, { passive: true });
    window.addEventListener("pointerleave", handlePointerEnd, { passive: true });
    window.addEventListener("blur", handleBlur);
    document.addEventListener("visibilitychange", handleVisibility);
    if (typeof reduced.addEventListener === "function") {
      reduced.addEventListener("change", handleMotionChange);
    }

    resize();
    if (reduced.matches) draw(0);
    else start();

    return () => {
      stop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerdown", handlePointer);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
      window.removeEventListener("pointerleave", handlePointerEnd);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (typeof reduced.removeEventListener === "function") {
        reduced.removeEventListener("change", handleMotionChange);
      }
      canvas.remove();
    };
  }, [amplitude, cellSize, gap, glowColor, idleRipples, leftColor, rightColor, speed, topColor]);

  return (
    <div
      ref={hostRef}
      className={cn("vv-background-cubes-grid", className)}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      aria-hidden="true"
    />
  );
}

export default BackgroundCubesGrid;
