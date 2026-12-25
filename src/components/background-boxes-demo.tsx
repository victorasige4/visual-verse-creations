"use client";

import { memo, useEffect, useRef } from "react";
import { animate } from "motion/react";
import { cn } from "@/lib/utils";

// Aceternity UI background-boxes-demo. Both public surfaces share the registry
// grid, mask and two-second colour fade. Paint the repeating borders and
// crosses in CSS, reserving Motion elements for cells the pointer visits.
const palette = ["#2ec4b6", "#72e4d5", "#9ed7e8", "#4aaec0", "#a5dcd4", "#e8c77b"];
const cells = Array.from({ length: 32 }, (_, i) => i);
const registryCells = Array.from({ length: 96 }, (_, i) => i);
// Official background-boxes registry hover palette. The preloader uses the
// same immediate colour-on-enter, held colour, and two-second exit fade.
const registryPalette = ["#93c5fd", "#f9a8d4", "#86efac", "#fde047", "#fca5a5", "#d8b4fe", "#93c5fd", "#a5b4fc", "#c4b5fd"];

function mountRegistryHover(layer: HTMLDivElement, host: HTMLElement) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tiles = Array.from(layer.children) as HTMLElement[];
  const fades = new Map<HTMLElement, {stop: () => void}>();
  const byCell = new Map<string, HTMLElement>();
  const byTile = new Map<HTMLElement, string>();
  let hovered: HTMLElement | null = null;
  let cursor = 0;
  let frame = 0;

  const fadeHovered = () => {
    if (!hovered) return;
    const tile = hovered;
    hovered = null;
    fades.get(tile)?.stop();
    fades.set(tile, animate(tile, {opacity: [1, 0]}, {duration: 2, ease: "easeOut"}));
  };
  const clear = () => {
    cancelAnimationFrame(frame);
    hovered = null;
    for (const tile of tiles) {
      fades.get(tile)?.stop();
      tile.style.opacity = "0";
    }
    fades.clear(); byCell.clear(); byTile.clear();
  };
  const highlight = (event: PointerEvent) => {
    if (reduced.matches) return;
    const rect = host.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    // The tile plane has the same origin and transform as the CSS grid.
    // Inverting only its linear part maps the cursor to a registry cell.
    const {a,b,c,d} = new DOMMatrix(getComputedStyle(layer).transform).inverse();
    const left = Math.floor((x*a + y*c) / 64) * 64;
    const top = Math.floor((x*b + y*d) / 32) * 32;
    const key = left + "," + top;
    let tile = byCell.get(key);
    if (tile === hovered) return;
    fadeHovered();
    if (!tile) {
      tile = tiles[cursor++ % tiles.length];
      const previous = byTile.get(tile);
      if (previous !== undefined) byCell.delete(previous);
      byTile.set(tile, key);
      byCell.set(key, tile);
    }
    fades.get(tile)?.stop();
    fades.delete(tile);
    tile.style.transform = `translate(${left}px,${top}px)`;
    tile.style.backgroundColor = registryPalette[Math.floor(Math.random() * registryPalette.length)];
    tile.style.opacity = "1";
    hovered = tile;
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType === "touch") return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => highlight(event));
  };
  const down = (event: PointerEvent) => {
    cancelAnimationFrame(frame);
    highlight(event);
  };
  const leave = () => {
    cancelAnimationFrame(frame);
    fadeHovered();
  };
  const up = (event: PointerEvent) => {
    if (event.pointerType === "touch") leave();
  };
  host.addEventListener("pointerenter", move, {passive: true});
  host.addEventListener("pointermove", move, {passive: true});
  host.addEventListener("pointerdown", down, {passive: true});
  host.addEventListener("pointerup", up, {passive: true});
  host.addEventListener("pointercancel", leave, {passive: true});
  host.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  reduced.addEventListener("change", clear);
  return () => {
    clear();
    host.removeEventListener("pointerenter", move);
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", down);
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", leave);
    host.removeEventListener("pointerleave", leave);
    window.removeEventListener("blur", leave);
    reduced.removeEventListener("change", clear);
  };
}

export default memo(function BackgroundBoxesDemo({className, registryHover = false}: {className?: string; registryHover?: boolean}) {
  const grid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = grid.current;
    const host = layer?.parentElement?.parentElement;
    if (!layer || !host) return;
    if (registryHover) return mountRegistryHover(layer, host);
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
  }, [registryHover]);

  return <div aria-hidden="true" data-vv-box-mode={registryHover ? "registry-hover" : undefined} className={cn("vv-background-boxes vv-demo-boxes", className)}>
    <div className="vv-box-grid" ref={grid}>
      {(registryHover ? registryCells : cells).map(i => <span className="vv-demo-cell" key={i}/>)}
    </div>
  </div>;
});
