import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { existsSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath, URL } from "node:url";

/**
 * The first phase of the React migration preserves the original homepage's
 * HTML, CSS and particle canvases. Its brand assets live in the repo root.
 * Copy only those assets when compiling the Vite application for Netlify.
 */
function copyVisualVerseAssets(): Plugin {
  return {
    name: "visual-verse-legacy-assets",
    apply: "build",
    closeBundle() {
      const dist = resolve(process.cwd(), "dist");
      mkdirSync(dist, { recursive: true });
      for (const filename of ["brand-logo.png", "brand-wordmark.png", "logo-mark.png", "favicon.ico"]) {
        const source = resolve(process.cwd(), filename);
        if (existsSync(source)) copyFileSync(source, join(dist, filename));
      }
    },
  };
}

/** First-paint gate: display the transmission before either public bundle or
 * route content can paint. React closes it only after BOTH readiness signals. */
function publicPageStartup(): Plugin {
  // Include the same grid on first paint, even while the route JS downloads.
  const introCss = ["components/ui/background-boxes.css", "preloader.css"]
    .map(file => readFileSync(new URL("./src/" + file, import.meta.url), "utf8")).join("\n");
  return {
    name: "visual-verse-page-startup",
    transformIndexHtml() {
      return [
        { tag: "script", attrs: { id: "vv-page-recovery-script" }, injectTo: "head-prepend", children: `(function () {
          var root = document.documentElement;
          var retryKey = 'vv-reconnect';
          var reconnecting = false;
          function reconnect(manual) {
            if (reconnecting || !root.hasAttribute('data-vv-boot') ||
                (!manual && root.getAttribute('data-vv-page-ready') === 'true')) return;
            var url = new URL(location.href);
            if (!manual && url.searchParams.has(retryKey)) {
              root.setAttribute('data-vv-boot', 'error');
              return;
            }
            reconnecting = true;
            url.searchParams.set(retryKey, Date.now().toString(36));
            location.replace(url.href);
          }
          window.addEventListener('vite:preloadError', function (event) {
            if (root.hasAttribute('data-vv-boot') && root.getAttribute('data-vv-page-ready') !== 'true') {
              event.preventDefault();
              reconnect(false);
            }
          });
          window.addEventListener('error', function (event) {
            var target = event.target;
            if (target && target.tagName === 'SCRIPT' && target.type === 'module') reconnect(false);
          }, true);
          document.addEventListener('click', function (event) {
            if (event.target instanceof Element && event.target.closest('#vv-page-loading .vv-boot-error a')) {
              event.preventDefault();
              reconnect(true);
            }
          });
          window.addEventListener('vv-page-revealed', function () {
            var url = new URL(location.href);
            if (url.searchParams.has(retryKey)) {
              url.searchParams.delete(retryKey);
              history.replaceState(history.state, '', url.href);
            }
          });
          window.setTimeout(function checkReady() {
            if (!root.hasAttribute('data-vv-boot')) return;
            if (document.hidden) { window.setTimeout(checkReady, 15000); return; }
            if (root.getAttribute('data-vv-page-ready') === 'true') {
              root.setAttribute('data-vv-decrypted', 'true');
              window.dispatchEvent(new Event('vv-startup-resume'));
            } else if (root.getAttribute('data-vv-boot') === 'pending') {
              reconnect(false);
            }
          }, 20000);
        })();` },
        { tag: "style", attrs: { id: "vv-page-startup-style" }, injectTo: "head-prepend", children: introCss + "\n#vv-page-loading{display:none}\nhtml[data-vv-boot]{background:var(--vv-brand-navy-deep,#002a40)!important;scroll-behavior:auto!important;overflow-anchor:none}\nhtml[data-vv-boot] body>:not(#vv-page-loading):not(script):not(style):not(link){visibility:hidden!important;opacity:0!important;pointer-events:none!important}\nhtml[data-vv-boot] #vv-page-loading{display:grid;place-items:center;position:fixed;inset:0;z-index:2147483647;isolation:isolate;overflow:hidden;background:var(--vv-brand-navy-deep,#002a40);color:var(--vv-paper,#fafcfa);font-family:var(--vv-typeface,Arial,sans-serif);cursor:default}\n#vv-page-loading .vv-boot-wait,#vv-loader-react-root{position:absolute;inset:0;display:grid;place-items:center;isolation:isolate}\n#vv-page-loading .vv-boot-watermark{position:absolute;inset:0;z-index:0;pointer-events:none;background:url('./logo-mark.png') center/ min(64vw,640px) auto no-repeat;opacity:.085;filter:brightness(0) invert(1)}\n\n#vv-page-loading .vv-boot-inner{position:relative;z-index:2;text-align:center;width:min(1040px,86vw);margin:auto;display:grid;gap:clamp(18px,3vh,32px);justify-items:center}\n#vv-page-loading .vv-boot-label{display:flex;align-items:center;justify-content:center;gap:10px;color:#a5e3dc;font-size:clamp(10px,1.3vw,13px);letter-spacing:.22em;font-weight:700;text-transform:uppercase}\n#vv-page-loading .vv-boot-dot{width:8px;height:8px;flex:none;border-radius:50%;background:#2ec4b6;box-shadow:0 0 14px #2ec4b6;animation:vv-boot-signal .8s ease-in-out infinite alternate}\n#vv-page-loading .vv-boot-message{min-height:2.16em;display:flex;align-items:center;justify-content:center;margin:0;font-size:clamp(24px,3vw,44px);font-weight:800;line-height:1.08;letter-spacing:var(--vv-tracking-readable, 0em);text-wrap:balance;color:#fafcfa}\n#vv-page-loading .vv-boot-encrypted{display:inline;white-space:normal}\n#vv-page-loading .vv-boot-word{display:inline-block;white-space:nowrap}\n#vv-page-loading .vv-boot-letter{display:inline-grid;grid-template-columns:auto;grid-template-rows:auto;vertical-align:baseline;position:relative}\n#vv-page-loading .vv-boot-letter-base{grid-area:1/1;visibility:hidden}\n#vv-page-loading .vv-boot-letter-display{grid-area:1/1;position:absolute;inset:0;text-align:center;white-space:nowrap;overflow:visible}\n#vv-page-loading .vv-boot-scrambled{color:#79d8ce;opacity:.8}\n#vv-page-loading .vv-boot-track{height:2px;overflow:hidden;width:min(240px,60vw);background:#ffffff22;border-radius:5px}\n#vv-page-loading .vv-boot-track-fill{display:block;height:100%;background:#2ec4b6;transform-origin:left;transform:scaleX(0);box-shadow:0 0 12px #2ec4b6}\n#vv-page-loading .vv-boot-coordinate{position:absolute;inset:auto 0 max(28px,env(safe-area-inset-bottom)) 0;text-align:center;z-index:2;font-size:10px;letter-spacing:.19em;font-weight:600;color:#a5e3dc;text-transform:uppercase}\n#vv-page-loading .vv-boot-error{display:none;position:relative;z-index:4;text-align:center;width:min(520px,85vw);font-size:16px;line-height:1.6}\n#vv-page-loading a{color:#a5e3dc;text-decoration:underline}\nhtml[data-vv-boot=\"error\"] #vv-page-loading .vv-boot-wait{display:none}\nhtml[data-vv-boot=\"error\"] #vv-page-loading .vv-boot-error{display:block}\n@keyframes vv-boot-signal{from{opacity:.55}to{opacity:1}}\n@media(max-width:600px){#vv-page-loading .vv-boot-watermark{background-size:88vw auto}#vv-page-loading .vv-boot-message{font-size:clamp(24px,4.5vw,26px);min-height:3.24em}}\n@media(prefers-reduced-motion:reduce){#vv-page-loading .vv-boot-dot{animation:none}#vv-page-loading .vv-boot-track-fill{transform:scaleX(1)}}" },
        { tag: "script", attrs: { id: "vv-page-startup-script" }, injectTo: "head-prepend", children: "(function () {\n  var root = document.documentElement;\n  var messages = {\"index\":\"Welcome To Our Universe...\",\"about\":\"Meet the minds behind the orbit...\",\"services\":\"Choose your creative constellation...\",\"who-we-serve\":\"Every orbit has a story...\",\"projects\":\"A galaxy of ideas awaits...\",\"contact\":\"Establishing first contact...\",\"request-quote\":\"Plotting your next mission...\",\"graphic-design\":\"Transmitting a new visual language...\",\"photography\":\"Capturing light-years of memories...\",\"web-ui-ux\":\"Launching your digital universe...\",\"videography\":\"Putting stars in motion...\",\"branding\":\"Finding your own constellation...\",\"social-media\":\"Sending your signal across the galaxy...\"};\n  var key = location.pathname.split('/').pop().replace(/\\.html$/, '') || 'index';\n  if (key === 'services') {\n    var service = new URLSearchParams(location.search).get('service');\n    if (service && Object.prototype.hasOwnProperty.call(messages, service)) key = service;\n  }\n  root.setAttribute('data-vv-message', Object.prototype.hasOwnProperty.call(messages,key) ? messages[key] : messages.index);\n  performance.mark('vv-intro-start'); root.setAttribute('data-vv-boot', 'pending');\n  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';\n  var navigation = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];\n  var reload = navigation ? navigation.type === 'reload' : performance.navigation && performance.navigation.type === 1;\n  if (reload && location.hash) {\n    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (_) {}\n  }\n  if (!location.hash) window.scrollTo(0, 0);\n  window.setTimeout(function checkStartup() {\n    if (root.getAttribute('data-vv-boot') !== 'pending') return;\n    if (document.hidden || (root.getAttribute('data-vv-page-ready') === 'true' && document.querySelector('.vv-boot-encrypted'))) {\n      window.setTimeout(checkStartup, 15000);\n      return;\n    }\n    root.setAttribute('data-vv-boot', 'error');\n  }, 15000);\n  window.addEventListener('pageshow', function (event) {\n    if (event.persisted && !location.hash) {\n      var old = root.style.scrollBehavior;\n      root.style.scrollBehavior = 'auto';\n      window.scrollTo(0, 0);\n      root.style.scrollBehavior = old;\n    }\n  });\n})();" },
        { tag: "div", attrs: { id: "vv-page-loading" }, injectTo: "body-prepend", children: `
          <div class="vv-boot-wait">
            <div id="vv-loader-react-root"><div aria-hidden="true" class="vv-registry-boxes vv-boot-boxes"></div></div>
            <div class="vv-boot-watermark" aria-hidden="true"></div>
            <div class="vv-boot-inner" role="status">
              <div class="vv-boot-label" aria-hidden="true"><span class="vv-boot-dot"></span><span id="vv-boot-status">Incoming transmission</span></div>
              <div class="vv-boot-message" id="vv-boot-static-text" aria-hidden="true"></div>
              <div class="vv-boot-track" aria-hidden="true"><span class="vv-boot-track-fill" id="vv-boot-progress"></span></div>
            </div>
            <div class="vv-boot-coordinate" aria-hidden="true">Visual Verse / Creative universe</div>
          </div>
          <div class="vv-boot-error" role="alert">Signal interrupted. This page is taking longer than expected. <a href="">Reconnect</a></div>
          <script>${readFileSync(new URL("./src/public-intro.js", import.meta.url), "utf8")}</script>` },
      ];
    },
  };
}

// Only the production Pages build publishes the public site's search metadata.
function productionMetadata(): Plugin {
  return {
    name: "visual-verse-production-metadata",
    apply: "build",
    closeBundle() {
      if (process.env.CF_PAGES !== "1" || process.env.CF_PAGES_BRANCH !== "main") return;
      const origin = "https://visualversecreations.org";
      const dist = resolve(process.cwd(), "dist");
      const pages = ["index", "about", "services", "who-we-serve", "projects", "contact", "request-quote"];
      const entries = pages.map((page) => {
        const url = origin + "/" + (page === "index" ? "" : page);
        const file = join(dist, page + ".html");
        const html = readFileSync(file, "utf8")
          .replace("VisualVerse Creations — Animated Homepage Preview", "Visual Verse Creations | Creative Agency in Nairobi")
          .replace(/<meta name="robots" content="noindex,nofollow"\s*\/?>/gi, "")
          .replace('property="og:image" content="./brand-logo.png"', 'property="og:image" content="' + origin + '/brand-logo.png"')
          .replace("</head>", '<link rel="canonical" href="' + url + '"/><meta property="og:url" content="' + url + '"/></head>');
        writeFileSync(file, html);
        return "  <url><loc>" + url + "</loc></url>";
      });
      writeFileSync(join(dist, "sitemap.xml"), [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...entries, "</urlset>", ""
      ].join("\n"));
      writeFileSync(join(dist, "robots.txt"), "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n");
    },
  };
}

// Start the route-specific module graph and CSS with the HTML request.
// Keep unrelated routes out of the critical path and retain lazy React imports.
function preloadEditorial(): Plugin {
  return {
    name: "preload-editorial",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, { path, bundle }) {
        const name = path === "/about.html" ? "VisualVerseAboutEditorial"
          : path === "/services.html" ? "VisualVerseServicesEditorial"
          : path === "/contact.html" ? "ContactGlobe" : null;
        if (!name || !bundle) return html;
        const route = Object.values(bundle).find(item => item.type === "chunk" && item.name === name);
        if (!route) return html;
        const links = new Set<string>();
        const visit = (file: string) => {
          const item = bundle[file];
          if (!item || item.type !== "chunk" || links.has(file) || html.includes("/"+file+'"')) return;
          links.add(file);
          item.viteMetadata?.importedCss.forEach(css => links.add(css));
          item.imports.forEach(visit);
        };
        visit(route.fileName);
        const base = process.env.GITHUB_PAGES === "true" ? "/visual-verse-creations/" : "/";
        return Array.from(links, file => ({
          tag: "link",
          attrs: file.endsWith(".css")
            ? { rel:"preload", as:"style", crossorigin:true, href:base+file }
            : { rel:"modulepreload", crossorigin:true, href:base+file },
          injectTo: "head" as const,
        }));
      },
    },
  };
}

export default defineConfig({
  // GitHub Pages projects live under /<repository>/; Netlify keeps its root build.
  base: process.env.GITHUB_PAGES === "true" ? "/visual-verse-creations/" : "/",
  build: {
    rollupOptions: {
      input: {
        home: resolve(process.cwd(), "index.html"),
        projects: resolve(process.cwd(), "projects.html"),
        about: resolve(process.cwd(), "about.html"),
        services: resolve(process.cwd(), "services.html"),
        audiences: resolve(process.cwd(), "who-we-serve.html"),
        contact: resolve(process.cwd(), "contact.html"),
        quote: resolve(process.cwd(), "request-quote.html"),
        "console-uploader": resolve(process.cwd(), "src/console-file-upload.tsx"),
        "console-dock": resolve(process.cwd(), "src/console-floating-dock.tsx"),
        "console-background-boxes": resolve(process.cwd(), "src/console-login-background-boxes.tsx"),
      },
      output: {
        // Use a fresh asset namespace after restoring the December deployment.
        chunkFileNames: "assets/dec28-[name]-[hash].js",
        entryFileNames: (chunk) => chunk.name === "console-uploader"
          ? "console-assets/console-file-upload.js"
          : chunk.name === "console-dock"
            ? "console-assets/console-floating-dock.js"
            : chunk.name === "console-background-boxes"
              ? "console-assets/console-background-boxes.js"
              : "assets/dec28-[name]-[hash].js",
      },
    },
  },
  plugins: [react(), tailwindcss(), publicPageStartup(), preloadEditorial(), copyVisualVerseAssets(), productionMetadata()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
