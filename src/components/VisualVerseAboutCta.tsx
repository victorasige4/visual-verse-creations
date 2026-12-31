import { ArrowUpRight } from "lucide-react";
import "../visual-verse-cta.css";

// A contact sheet of lens, print, colour and editing marks.
const marks = [
  "M2 4h12v9H2z M5 4l1-2h4l1 2 M11 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  "M2 2l10 3 2 6-3 3-6-2z M2 2l6 6 M10 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  "M3 6V3h10v3 M8 3v10 M5 13h6",
  "M3 1v12h12 M1 3h12v12",
  "M4 2l9 6-9 6z",
  "M8 1v14 M1 8h14 M3 3l10 10 M13 3L3 13",
  "M1 4h14v9H1z M1 7h14 M4 4l2 3 M9 4l2 3",
  "M9 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0"
];
function PrintSky(){
  return <svg className="vv-print-sky" aria-hidden="true">
    <defs><pattern id="vv-tools" width="304" height="203" patternUnits="userSpaceOnUse">
      {Array.from({length:70},(_,i)=>{
        const seed=Math.abs(Math.sin(i*17.31)*1781);
        return <path key={i} d={marks[seed%1<.48 ? 7 : Math.floor(seed)%7]}
          transform={`translate(${i%10*30+7} ${Math.floor(i/10)*29+6}) scale(.78)`} />;
      })}
    </pattern></defs>
    <rect width="100%" height="100%" fill="url(#vv-tools)"/>
  </svg>;
}

export function VisualVerseAboutCta(){
  const quote = /\/request-quote(?:\.html)?\/?$/.test(location.pathname);
  return <section id="lets-create" aria-labelledby="vv-cta-title">
    <PrintSky/>
    <div className="vv-cta-panel">
      <i aria-hidden="true"/><i aria-hidden="true"/>
      <h2 id="vv-cta-title">From first sketch<br/>to final cut.</h2>
      <a href={import.meta.env.BASE_URL+(quote?"contact.html":"request-quote.html")}>{quote?"Talk to us":"Start a project"} <ArrowUpRight size={16} aria-hidden="true"/></a>
    </div>
    <div className="vv-horizon" aria-hidden="true">
      <svg viewBox="0 0 900 120" preserveAspectRatio="none">
        <filter id="vv-clouds" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".012 .085" numOctaves="4" seed="12"/>
          <feColorMatrix values="0 0 0 0 .7  0 0 0 0 1  0 0 0 0 .94  3 0 0 0 -1.5"/>
        </filter>
        <rect width="100%" height="100%" filter="url(#vv-clouds)"/>
      </svg>
    </div>
  </section>;
}
