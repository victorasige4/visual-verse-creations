import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Boxes } from "@/components/ui/background-boxes";
import { EncryptedText } from "@/components/ui/encrypted-text";
import { revealPublicPage } from "@/lib/public-page-startup";

// Count only time in a visible, painted document. A warm cache, background
// tab or busy mobile main thread must not finish the intro before it is seen.
function afterVisiblePaint(duration: number, complete: () => void) {
  let frame = 0, painted = 0, elapsed = 0, previous = 0;
  const resetClock = () => { previous = 0; };
  const tick = (now: number) => {
    if (document.hidden) { previous = 0; frame = requestAnimationFrame(tick); return; }
    if (painted < 2) { painted++; previous = now; frame = requestAnimationFrame(tick); return; }
    // Use actual foreground time. A busy frame must not stretch the intended
    // reading pause by counting only a fraction of the time already elapsed.
    elapsed += previous ? now - previous : 0;
    previous = now;
    if (elapsed >= duration) {
      document.removeEventListener("visibilitychange", resetClock);
      complete();
    }
    else frame = requestAnimationFrame(tick);
  };
  document.addEventListener("visibilitychange", resetClock);
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", resetClock);
  };
}

// Keep the full welcome for the first public page in this tab.
function hasVisited() {
  try { return sessionStorage.getItem("vv:intro") === "seen"; }
  catch { return !!document.referrer && new URL(document.referrer).origin === location.origin; }
}
const returning = hasVisited();

function PublicPreloader({ message }: { message: string }) {
  const [progress, setProgress] = useState(0);
  const completed = useRef(false);
  const cancelHold = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelHold.current?.(), []);
  const onComplete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    document.documentElement.dataset.vvTextComplete = "true";
    const finish = () => {
      document.documentElement.dataset.vvDecrypted = "true";
      revealPublicPage();
    };
    cancelHold.current = afterVisiblePaint(returning ? 350 : 1200, finish);
  }, []);
  return <>
    <Boxes className="vv-boot-boxes" />
    <div className="vv-boot-watermark" aria-hidden="true" />
    <div className="vv-boot-inner" role="status" aria-label={message}>
      <div className="vv-boot-label" aria-hidden="true"><span className="vv-boot-dot" />{progress === 1 ? "Signal acquired" : "Incoming transmission"}</div>
      <div className="vv-boot-message" data-message={message}>
        <EncryptedText text={message} revealDelayMs={(returning ? 400 : 1250) / message.length} flipDelayMs={45}
          encryptedClassName="vv-boot-scrambled" onComplete={onComplete} onProgress={setProgress} />
      </div>
      <div className="vv-boot-track" aria-hidden="true"><span className="vv-boot-track-fill" style={{ transform: `scaleX(${progress})` }} /></div>
    </div>
    <div className="vv-boot-coordinate" aria-hidden="true">Visual Verse / Creative universe</div>
  </>;
}

let loader: Root | null = null;
function mountPublicPreloader() {
  const mount = document.getElementById("vv-loader-react-root");
  const root = document.documentElement;
  if (!mount || loader) return;
  if (!root.hasAttribute("data-vv-boot")) return;
  const navigation = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigation?.type === "back_forward") {
    root.dataset.vvDecrypted = "true";
    revealPublicPage();
    return;
  }
  loader = createRoot(mount);
  loader.render(<PublicPreloader message={root.dataset.vvMessage || "Welcome TO Our Universe..."} />);
}

window.addEventListener("vv-page-revealed", () => {
  try { sessionStorage.setItem("vv:intro", "seen"); } catch { /* Storage is optional. */ }
  const finished = loader;
  loader = null;
  if (finished) queueMicrotask(() => finished.unmount());
});
window.addEventListener("vv-startup-resume", revealPublicPage);
window.addEventListener("pageshow", revealPublicPage);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) revealPublicPage();
});
mountPublicPreloader();
