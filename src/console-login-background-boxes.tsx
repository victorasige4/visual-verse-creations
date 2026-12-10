import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import BackgroundBoxesDemo from "./components/background-boxes-demo";
import { attachHeroCubes } from "./lib/hero-cubes";

const hero = document.querySelector<HTMLElement>("#auth-screen .auth-left");
if (hero) attachHeroCubes(hero, undefined, { dark: false, transparent: true });

const mount = document.getElementById("vv-auth-background-boxes-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <BackgroundBoxesDemo />
    </StrictMode>,
  );
}
