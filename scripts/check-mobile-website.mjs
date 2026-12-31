/** Run against the Cloudflare production build: CF_PAGES=1 CF_PAGES_BRANCH=main npm run build.
 * Requires Playwright and Chromium, like check-page-startup.mjs.
 * CHROMIUM_PATH can point to an existing Chromium installation.
 */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");
const dist = resolve("dist");
const mime = { ".html":"text/html", ".js":"text/javascript", ".css":"text/css", ".svg":"image/svg+xml", ".webp":"image/webp", ".png":"image/png", ".jpg":"image/jpeg", ".woff2":"font/woff2", ".ico":"image/x-icon" };
const server = createServer(async (req,res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    let path = decodeURIComponent(url.pathname.slice(1)) || "index.html";
    if (!extname(path)) path += ".html";
    const file = resolve(dist,path);
    if (!file.startsWith(dist+"/")) throw new Error("Invalid path");
    res.setHeader("Content-Type",mime[extname(file)] || "application/octet-stream");
    res.end(await readFile(file));
  } catch { res.statusCode=404; res.end("Not found"); }
});
await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
const origin = `http://127.0.0.1:${server.address().port}`;

async function ready(page,path) {
  const result = await page.goto(origin+path,{waitUntil:"domcontentloaded"});
  assert.equal(result.status(),200,path);
  await page.waitForFunction(()=>!document.documentElement.hasAttribute("data-vv-boot"),null,{timeout:20000});
  assert.ok(await page.locator("h1").first().isVisible(),path+" has no revealed heading");
}
async function checkScroll(page,path) {
  // An intentionally scrollable gallery may overflow itself but never the page.
  const initial = await page.evaluate(()=>({
    width:document.documentElement.clientWidth, scroll:document.documentElement.scrollWidth,
    selected:document.querySelector(".vv-svc-slice.is-active")?.id ?? null,
  }));
  assert.ok(initial.scroll<=initial.width+1,`${path}: horizontal page overflow ${initial.scroll-initial.width}px`);
  const report = await page.evaluate(async initial=>{
    const root=document.documentElement;
    const results=[];
    const end=root.scrollHeight-innerHeight;
    for(let step=0;step<=16;step++){
      scrollTo({top:end*step/16,behavior:"instant"});
      await new Promise(requestAnimationFrame);
      if(root.scrollWidth>root.clientWidth+1)results.push("horizontal overflow");
      const selected=document.querySelector(".vv-svc-slice.is-active")?.id ?? null;
      if(selected!==initial.selected)results.push("service expanded while scrolling");
    }
    scrollTo({top:0,behavior:"instant"});
    return results;
  }, initial);
  assert.deepEqual(report,[],path);
}
let browser;
try {
  browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const widths = [320,390,430,1440];
  for (const width of widths) {
    const touch=width<900;
    const context=await browser.newContext({viewport:{width,height:width===320?568:844},deviceScaleFactor:touch?3:1,isMobile:touch,hasTouch:touch});
    const page=await context.newPage(),errors=[],missing=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("response",r=>{if(r.url().startsWith(origin)&&r.status()>=400)missing.push(r.url())});
    const routes=width===390 ? ["/","/about","/services","/who-we-serve","/projects","/contact","/request-quote","/services?service=social-media","/projects?collection=photography"] : ["/","/services","/request-quote"];
    for (const path of routes) {
      await ready(page,path);
      await checkScroll(page,path);
      if (touch && path==="/") {
        const nav=page.locator(".vv-pocket-bar");
        const chevron=nav.getByRole("button",{name:"Services",exact:true});
        await chevron.tap();
        await page.locator("#vv-pocket-panel").waitFor({state:"visible"});
        assert.ok(await page.locator("#vv-pocket-panel").getByRole("link",{name:/Graphic Design/}).first().isVisible(),"Services links must remain reachable on touch screens");
        await page.locator("#vv-pocket-panel").getByRole("link",{name:/Graphic Design/}).first().tap();
        await page.waitForURL(/service=graphic-design/);
        await page.waitForFunction(()=>!document.documentElement.hasAttribute("data-vv-boot"));
        await ready(page,"/");
      }
      if(touch&&path==="/projects?collection=photography") {
        const rail=page.locator(".vv-apple-scroller").first();
        await rail.waitFor({state:"visible"});
        await rail.dispatchEvent("touchstart");
        await page.locator(".vv-apple-carousel[data-autoplay=paused]").waitFor();
        await rail.evaluate(el=>el.scrollTo({left:0,behavior:"instant"}));
        await rail.dispatchEvent("touchend");
        await page.waitForTimeout(400);
        assert.equal(await rail.evaluate(el=>Math.round(el.scrollLeft)),0,"Touch gallery snapped to a different duplicate after a manual swipe");
      }
      console.log(`${width}px ${path}: layout and scroll passed`);
    }
    assert.deepEqual(errors,[],"JavaScript errors at "+width);
    assert.deepEqual(missing,[],"Broken local requests at "+width);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
}
