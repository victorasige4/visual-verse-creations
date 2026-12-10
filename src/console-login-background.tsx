import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BackgroundCubesGrid } from "./components/ui/background-cubes-grid";

const mount = document.getElementById("vv-auth-cubes-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <BackgroundCubesGrid
        className="vv-auth-cubes-effect"
        cellSize={62}
        gap={0.14}
        topColor="#b9f1e7"
        leftColor="#2ec4b6"
        rightColor="#07566b"
        amplitude={0.58}
        speed={2.1}
        glowColor="#8cf5df"
        idleRipples
      />
    </StrictMode>,
  );
}
