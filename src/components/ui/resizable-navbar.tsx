import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// CSS owns compact sizing. A second layout spring fights the width transition.
export function Navbar({ compact, children, className }:{
  compact:boolean; children:ReactNode; className?:string;
}) {
  return <header
    className={cn("vv-nav2 vv-nav-resizable",compact?"is-compact":"is-expanded",className)}
    aria-label="Visual Verse Creations navigation">
      {children}
    </header>;
}

export function NavBody({children,className}:{children:ReactNode;className?:string}) {
  return <div
    className={cn("vv-nav2-island vv-nav-resize-body",className)}>
    {children}
  </div>;
}
