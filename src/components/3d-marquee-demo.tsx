"use client";
import { ThreeDMarquee } from "@/components/ui/3d-marquee";

import { useState } from "react";
import { Pause, Play, ArrowUpRight } from "lucide-react";
import { SOCIAL_PROFILES } from "../data/socials";
import "./orbit-marquee.css";

const images = [
  "who-we-serve-service.webp",
  "service-cover-videography.webp",
  "project-archive/graduation-portraits/top07077.webp",
  "audience-brands-creative.webp",
  "audience-founders-creative.webp",
  "selected-directions/campaigns.webp",
  "who-we-serve-toolbox-film.webp",
  "service-cover-web-ui-ux.webp",
  "who-we-serve-toolbox-web.webp",
  "project-archive/corporate-events.webp",
  "selected-directions/videography.webp",
  "selected-directions/photography.webp",
  "service-cover-graphic-design.webp",
  "audience-events-creative.webp",
  "project-archive/birthday-photos/amg_9595.webp",
  "selected-directions/branding.webp",
  "project-archive/graduations.webp",
  "service-cover-social-media.webp",
  "audience-creators-creative.webp",
  "service-cover-branding.webp",
  "project-archive/birthday-photos/amg_9255.webp",
  "audience-businesses-creative.webp",
  "selected-directions/digital.webp",
  "who-we-serve-creative-service.webp",
  "project-archive/social-design.webp",
  "selected-directions/graphic-design.webp",
  "project-archive/corporate-moment.webp",
  "service-cover-photography.webp",
  "project-archive/graduation-portraits/top07004.webp",
  "audience-digital-creative.webp",
  "project-archive/birthday-photos/amg_9356.webp",
  "who-we-serve-toolbox-design.webp",
].map(path => import.meta.env.BASE_URL + path);

export default function ThreeDMarqueeDemo() {
  const [paused, setPaused] = useState(false);
  return (
    <section id="socials" className="vv-orbit-section" aria-labelledby="vv-orbit-title">
      <ThreeDMarquee images={images} paused={paused} className="vv-orbit-wall" />
      <div className="vv-orbit-content">
        <h2 id="vv-orbit-title">Stay in our <em>orbit.</em></h2>
        <nav aria-label="Visual Verse social profiles">
          {SOCIAL_PROFILES.map(({name, url, Icon}) => (
            <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name+" (opens in a new tab)"}>
              <Icon size={19} aria-hidden="true"/>{name}<ArrowUpRight size={15} aria-hidden="true"/>
            </a>
          ))}
        </nav>
      </div>
      <button type="button" className="vv-orbit-pause" onClick={() => setPaused(!paused)}
        aria-label={paused ? "Play photo marquee" : "Pause photo marquee"}>
        {paused ? <Play size={18}/> : <Pause size={18}/>}
      </button>
    </section>
  );
}
