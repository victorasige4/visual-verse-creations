import { createRoot } from "react-dom/client";
import BackgroundBoxesDemo from "@/components/background-boxes-demo";
import { revealPublicPage } from "@/lib/public-page-startup";

// The typewriter and progress bar already run from the first HTML paint.
// Only mount the interactive grid if the intro is still visible.
const host = document.getElementById("vv-loader-react-root");
const root = document.documentElement;
if (host && root.hasAttribute("data-vv-boot") && !root.dataset.vvDecrypted) {
  const grid = createRoot(host);
  grid.render(<BackgroundBoxesDemo className="vv-boot-boxes" />);
  window.addEventListener("vv-page-revealed", () => {
    window.setTimeout(() => grid.unmount(), 100);
  }, { once: true });
}
window.addEventListener("vv-startup-resume", revealPublicPage);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) revealPublicPage();
});
window.addEventListener("pageshow", revealPublicPage);
revealPublicPage();
