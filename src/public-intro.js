// Inlined in the HTML so the intro runs while the page modules download.
(() => {
  const root = document.documentElement;
  const message = root.dataset.vvMessage || "Welcome To Our Universe...";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const text = document.getElementById("vv-boot-static-text");
  const label = document.getElementById("vv-boot-status");
  const fill = document.getElementById("vv-boot-progress");
  text.parentElement.setAttribute("aria-label", message);
  const line = document.createElement("span");
  line.className = "vv-boot-encrypted";
  const letters = [];
  for (const word of message.split(" ")) {
    if (letters.length) line.append(" ");
    const group = document.createElement("span");
    group.className = "vv-boot-word";
    for (const char of word) {
      const letter = document.createElement("span");
      letter.className = "vv-boot-letter";
      letter.textContent = char;
      letter.style.visibility = "hidden";
      group.append(letter);
      letters.push(letter);
    }
    line.append(group);
  }
  text.replaceChildren(line);
  // Start at the head marker, even when WebKit delays body scripts or frames.
  const start = performance.getEntriesByName("vv-intro-start")[0]?.startTime ?? performance.now();
  let count = 0, frame = 0, deadline = 0;
  function tick(now) {
    if (document.hidden) return;
    const elapsed = Math.max(0, now - start);
    const next = reduced ? letters.length : Math.min(letters.length, Math.ceil(letters.length * elapsed / 1250));
    if (count < next) {
      if (count) letters[count - 1].classList.remove("vv-boot-caret");
      while (count < next) letters[count++].style.visibility = "visible";
      if (!reduced) letters[count - 1].classList.add("vv-boot-caret");
      if (count === letters.length) {
        root.dataset.vvTextComplete = "true";
        label.textContent = "Signal acquired";
      }
    }
    if (!reduced) fill.style.transform = "scaleX(" + Math.min(1, elapsed / 3000) + ")";
    if (elapsed < 3000) frame = requestAnimationFrame(tick);
    else {
      clearTimeout(deadline);
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", resume);
      root.dataset.vvDecrypted = "true";
      window.dispatchEvent(new Event("vv-startup-resume"));
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    if (document.hidden) return;
    // Keep the reveal independent of throttled requestAnimationFrame callbacks.
    deadline = setTimeout(() => {
      cancelAnimationFrame(frame);
      tick(performance.now());
    }, Math.max(0, start + 3001 - performance.now()));
    tick(performance.now());
  }
  document.addEventListener("visibilitychange", resume);
  resume();
})();
