import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import BackgroundCubesGridDemo from "./components/background-cubes-grid-demo";

const mount = document.getElementById("vv-auth-cubes-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <BackgroundCubesGridDemo className="vv-auth-cubes-effect" />
    </StrictMode>,
  );
}
