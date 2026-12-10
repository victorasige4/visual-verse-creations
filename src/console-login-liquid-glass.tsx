import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import LiquidGlassDemo from "./components/liquid-glass-demo";

const mount = document.getElementById("vv-auth-liquid-glass-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <LiquidGlassDemo compact showCopy={false} />
    </StrictMode>,
  );
}
