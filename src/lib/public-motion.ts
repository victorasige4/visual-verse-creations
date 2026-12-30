import "../public-motion.css";

/** Only public marketing surfaces; no authenticated dashboard behavior. */
export function mountPublicMotion() {
  if (!("IntersectionObserver" in window)) return;
  const selector = "main section, body > section, .vv-preview-section, .vv-close-marquee-section, .vv-close-footer-wrap, .vvx-ribbon, .vvx-edge-marquees";
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) entry.target.classList.toggle("vv-motion-offscreen", !entry.isIntersecting);
  }, { rootMargin: "240px 0px" });

  // Separate early network requests from the more expensive decode step.
  const pending = new Set<HTMLImageElement>();
  let decoding = 0;
  function prepare() {
    while (decoding < 3 && pending.size && !document.hidden) {
      const image = pending.values().next().value!;
      pending.delete(image);
      if (!image.isConnected) continue;
      images.unobserve(image);
      image.decoding = "async";
      image.loading = "eager";
      if (typeof image.decode !== "function") continue;
      decoding++;
      image.decode().catch(() => {
        // The browser still owns rendering if a responsive source changed.
      }).finally(() => { decoding--; prepare(); });
    }
  }
  const saveData = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
  // WebKit can defer lazy requests until a fast swipe has already reached
  // the next section. Use the intro to fetch a bounded set of page artwork.
  const warm = !saveData && matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const requested = new Set<string>();
  function warmArtwork(img: HTMLImageElement) {
    if (!warm || img.complete || !img.src || img.closest("dialog, [hidden], .vv-photo-rail, .vv-apple-scroller")) return;
    if (requested.size >= 12 && !requested.has(img.src)) return;
    requested.add(img.src);
    img.decoding = "async";
    if (!img.hasAttribute("fetchpriority")) img.setAttribute("fetchpriority", "low");
    img.loading = "eager";
  }
  const ahead = saveData ? 400 : Math.min(2400, Math.max(1400, innerHeight * 2.5));
  const images = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const img = entry.target as HTMLImageElement;
      if (entry.isIntersecting) {
        if (requested.has(img.src) && img.getAttribute("fetchpriority") === "low") img.removeAttribute("fetchpriority");
        pending.add(img);
      }
      else pending.delete(img);
    }
    prepare();
  }, { rootMargin: `600px 320px ${ahead}px` });

  // Observe only new and removed subtrees, including lazy React islands.
  const candidates = selector + ',img[loading="lazy"]';
  function track(node: Element, added: boolean) {
    if (node instanceof HTMLImageElement) {
      if (added) { images.observe(node); warmArtwork(node); }
      else { pending.delete(node); images.unobserve(node); }
    } else if (added) observer.observe(node);
    else observer.unobserve(node);
  }
  function visit(node: Node, added: boolean) {
    if (!(node instanceof HTMLElement)) return;
    if (node.matches(candidates)) track(node, added);
    if (node.childElementCount) node.querySelectorAll(candidates).forEach(el => track(el, added));
  }
  visit(document.body, true);
  const mutations = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => visit(node, false));
      record.addedNodes.forEach(node => visit(node, true));
    }
  });
  mutations.observe(document.body, { childList: true, subtree: true });
  const visibility = () => {
    document.documentElement.toggleAttribute("data-vv-tab-hidden", document.hidden);
    if (!document.hidden) prepare();
  };
  document.addEventListener("visibilitychange", visibility);
  visibility();
}
