import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import BackgroundBoxesDemo from "./components/background-boxes-demo";

const mount = document.getElementById("vv-auth-background-boxes-root");
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <BackgroundBoxesDemo />
    </StrictMode>,
  );
}
