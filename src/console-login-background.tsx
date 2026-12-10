import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BackgroundCubesGrid } from "./components/ui/background-cubes-grid";

const mount = document.getElementById("vv-auth-cubes-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <BackgroundCubesGrid
        className="vv-auth-cubes-effect"
        cellSize={54}
        gap={0.12}
        topColor="#ffffff"
        leftColor="#ebf9f6"
        rightColor="#d8f2ef"
        amplitude={1}
        speed={7}
        glowColor="#2ec4b6"
      />
    </StrictMode>,
  );
}
