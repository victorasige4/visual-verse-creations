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
  let previous = 0, elapsed = 0, count = 0, frame = 0;
  function tick(now) {
    if (document.hidden) return;
    if (previous) elapsed += now - previous;
    previous = now;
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
      document.removeEventListener("visibilitychange", resume);
      root.dataset.vvDecrypted = "true";
      window.dispatchEvent(new Event("vv-startup-resume"));
    }
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (!document.hidden) frame = requestAnimationFrame(tick);
  }
  document.addEventListener("visibilitychange", resume);
  resume();
})();
