"use client";

import { memo, useLayoutEffect, useRef, useState } from "react";
import { Boxes } from "./ui/public-background-boxes";

// The demo's mask sits over the grid, beneath the site's own foreground.
export default memo(function BackgroundBoxesDemo({ className }: { className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>();
  useLayoutEffect(() => {
    const host = root.current!;
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const w = Math.ceil(width), h = Math.ceil(height);
      setSize(old => old?.width === w && old.height === h ? old : { width: w, height: h });
    });
    // Prepare the phone footer during the intro, before a fast swipe can
    // reach it. Desktop retains deferred construction of the Motion grid.
    if (host.classList.contains("vv-boot-boxes") || matchMedia("(pointer: coarse), (max-width:900px)").matches) {
      resize.observe(host);
      return () => resize.disconnect();
    }
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        resize.observe(host);
        visibility.disconnect();
      }
    }, { rootMargin: "1200px 0px" });
    visibility.observe(host);
    return () => { visibility.disconnect(); resize.disconnect(); };
  }, []);

  return (
    <div ref={root} aria-hidden="true" className={`vv-registry-boxes ${className ?? ""}`}>
      {size && <Boxes {...size} />}
    </div>
  );
});
