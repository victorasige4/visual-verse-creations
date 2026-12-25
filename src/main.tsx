import "./preloader";
import { StrictMode } from "react";
import { PublicPageReady } from "./components/PublicPageReady";
import { createRoot } from "react-dom/client";
import { VisualVerseCursor } from "./components/VisualVerseCursor";
import { VisualVerseNavbar } from "./components/VisualVerseNavbar";
import { VisualVerseWhoWeAre } from "./components/VisualVerseWhoWeAre";
import { VisualVerseServices } from "./components/VisualVerseServices";
import { VisualVerseAudiences } from "./components/VisualVerseAudiences";
import { VisualVersePortfolio } from "./components/VisualVersePortfolio";
import { VisualVerseWhyUs } from "./components/VisualVerseWhyUs";
import { WhatsAppFloating } from "./components/VisualVersePolicies";
import { VisualVerseMarquee, VisualVerseWhereWeServe, VisualVerseFaq, VisualVerseCTA, VisualVerseFooter } from "./components/VisualVerseClosingSections";
import "./styles.css";
import "./showcases.css";
import "./portfolio.css";
import "./why-us.css";
import "./closing-sections.css";
import "./nav-cleanup.css";
import "./visual-workspaces.css";
import "./policies.css";
import "./site-cleanup.css";
import { enhanceStaticActions } from "./lib/public-site-ui";
import { mountCanvasCubesGrid } from "./components/ui/background-cubes-grid-fallback";

enhanceStaticActions();
// The homepage never depends on WebGL being available. Detect support
// before importing Three.js; the matching 2D height-field renderer is ready
// on browsers and devices with graphics acceleration disabled.
const cubeHero = document.querySelector<HTMLElement>(".vv-hero");
const cubeCanvas = document.querySelector<HTMLCanvasElement>("#vvHeroCubes");
if (cubeHero && cubeCanvas) {
  const probe = document.createElement("canvas");
  let supported = false;
  try {
    const gl = probe.getContext("webgl2");
    supported = !!gl;
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch { /* Canvas2D works without graphics acceleration. */ }
  if (!supported) mountCanvasCubesGrid(cubeHero, cubeCanvas);
  else void import("./components/ui/background-cubes-grid").then(({ mountHomeBackgroundCubesGrid }) => {
    mountHomeBackgroundCubesGrid();
  }).catch(() => mountCanvasCubesGrid(cubeHero, cubeCanvas));
}


const mount = document.getElementById("vv-react-nav-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <VisualVerseNavbar />
      <PublicPageReady />
    </StrictMode>,
  );
}

const aboutMount = document.getElementById("vv-about-pixel-root");
if (aboutMount) {
  createRoot(aboutMount).render(
    <StrictMode>
      <VisualVerseWhoWeAre />
    </StrictMode>,
  );
}

const servicesMount = document.getElementById("vv-services-root");
if (servicesMount) {
  createRoot(servicesMount).render(
    <StrictMode>
      <VisualVerseServices />
    </StrictMode>,
  );
}

const audiencesMount = document.getElementById("vv-audiences-root");
if (audiencesMount) {
  createRoot(audiencesMount).render(
    <StrictMode>
      <VisualVerseAudiences />
    </StrictMode>,
  );
}

const portfolioMount = document.getElementById("vv-portfolio-root");
if (portfolioMount) {
  createRoot(portfolioMount).render(
    <StrictMode>
      <VisualVersePortfolio />
    </StrictMode>,
  );
}

const whyMount = document.getElementById("vv-why-root");
if (whyMount) {
  createRoot(whyMount).render(
    <StrictMode>
      <VisualVerseWhyUs />
    </StrictMode>,
  );
}

const closingSections = [
  ["vv-marquee-root", VisualVerseMarquee],
  ["vv-location-root", VisualVerseWhereWeServe],
  ["vv-faq-root", VisualVerseFaq],
  ["vv-cta-root", VisualVerseCTA],
  ["vv-footer-root", VisualVerseFooter],
] as const;
for (const [id, Component] of closingSections) {
  const element = document.getElementById(id);
  if (element) {
    createRoot(element).render(
      <StrictMode>
        <Component />
      </StrictMode>,
    );
  }
}

const waRoot = document.createElement("div");
waRoot.id = "vv-whatsapp-root";
document.body.appendChild(waRoot);
createRoot(waRoot).render(<WhatsAppFloating />);

import "./resizable-navbar.css";
import "./tt-travels.css";
import "./who-we-are-scroll.css";

// A single accessible custom cursor island for mouse/trackpad visitors.
const vvCursorMount = document.createElement("div");
vvCursorMount.id = "vv-cursor-root";
document.body.appendChild(vvCursorMount);
createRoot(vvCursorMount).render(<VisualVerseCursor />);
