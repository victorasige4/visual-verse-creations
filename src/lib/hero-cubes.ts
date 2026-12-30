/**
 * Visual Verse hero-only isometric cubes.
 * Reuses the original Aceternity-inspired Canvas geometry and pointer wave
 * from index.html. No third-party runtime or React state per frame.
 * Home retains its established implementation; all other public heroes share
 * this renderer. Dark heroes keep their existing contrast.
 */
const heroSelector = [
  // About owns its canvas directly through React; never mount a duplicate.
  ".vv-sv-hero--impractical",
  ".vv-sv-hero--potadot",
  ".vv-detail-hero",
  ".vvx-hero",
  ".vv-pj-hero",
  ".vv-inner-hero",
].join(",");

type Tile = {x:number;y:number;a:number;b:number};
type Point = [number,number];

export type HeroCubesOptions={dark?:boolean;transparent?:boolean};

export function attachHeroCubes(hero:HTMLElement,ownedCanvas?:HTMLCanvasElement,options:HeroCubesOptions={}):()=>void {
  const dark=options.dark??hero.matches(".vvx-hero,.vv-contact-signal-hero");
  const transparent=options.transparent??false;
  const home=ownedCanvas?.id==="vvHeroCubes";
  hero.classList.add("vv-has-hero-cubes");
  hero.dataset.vvHeroCubes="ready";
  const canvas=ownedCanvas??document.createElement("canvas");
  // Preserve the About-owned canvas class so its full-landing CSS stays active.
  canvas.classList.add("vv-shared-hero-cubes");
  canvas.setAttribute("aria-hidden","true");
  if(!ownedCanvas)hero.prepend(canvas);
  const ctx=canvas.getContext("2d",{alpha:true});
  const remove=()=>{if(!ownedCanvas)canvas.remove();else delete canvas.dataset.vvPainted;hero.classList.remove("vv-has-hero-cubes");delete hero.dataset.vvHeroCubes;};
  if(!ctx)return remove;
  const base=document.createElement("canvas");
  const baseCtx=base.getContext("2d",{alpha:transparent});
  if(!baseCtx)return remove;
  const color=dark
    ? {top:"#10495d",topLit:"#2ec4b6",left:"#0a3b51",right:"#062f46",edge:"rgba(137,224,211,.34)"}
    : {top:"#ffffff",topLit:"#2ec4b6",left:"#ebf9f6",right:"#d8f2ef",edge:home?"rgba(0,63,92,.16)":"rgba(0,63,92,.23)"};
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse=window.matchMedia("(pointer: coarse)");
  let width=0,height=0,dpr=1,tiles:Tile[]=[],frame=0,visible=false,lastDraw=0;
  if(home){canvas.dataset.vvCubeRenderer="november-canvas";canvas.dataset.vvCubeWave="rest";}
  const ground=dark?"#06394c":"#f8fbf9";
  let pointer={x:0,y:0,targetX:0,targetY:0,clientX:0,clientY:0,active:false,energy:0,dirty:false,initialized:false};
  type Patch={x:number;y:number;w:number;h:number};
  let previousPatch:Patch|null=null;
  // Cache colours so the moving wave does not repeatedly parse hex strings.
  function palette(a:string,b:string,multiplier:number){
    const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16);
    return Array.from({length:101},(_,i)=>{
      const t=i/100*multiplier;
      const channel=(shift:number)=>(((x>>shift)&255)*(1-t)+((y>>shift)&255)*t)|0;
      return "rgb("+channel(16)+","+channel(8)+","+channel(0)+")";
    });
  }
  const left=palette(color.left,color.topLit,.40);
  const right=palette(color.right,color.topLit,.33);
  const top=palette(color.top,color.topLit,.95);
  function poly(context:CanvasRenderingContext2D,points:Point[],fill:string){
    context.beginPath();context.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)context.lineTo(points[i][0],points[i][1]);
    context.closePath();context.fillStyle=fill;context.fill();
  }
  function tile(context:CanvasRenderingContext2D,t:Tile,wave:number){
    const index=Math.round(wave*100),depth=3+wave*13;
    const x=t.x,y=t.y-wave*23,a=t.a,b=t.b;
    const L:Point=[x-a,y],T:Point=[x,y-b],R:Point=[x+a,y],B:Point=[x,y+b];
    poly(context,[L,B,[B[0],B[1]+depth],[L[0],L[1]+depth]],left[index]);
    poly(context,[B,R,[R[0],R[1]+depth],[B[0],B[1]+depth]],right[index]);
    poly(context,[L,T,R,B],top[index]);
    context.beginPath();context.moveTo(L[0],L[1]);context.lineTo(T[0],T[1]);context.lineTo(R[0],R[1]);
    context.strokeStyle=color.edge;context.lineWidth=.55;context.stroke();
  }
  function restore(patch:Patch|null=null){
    // Work in physical pixels to keep the cached image perfectly aligned.
    ctx!.setTransform(1,0,0,1,0,0);
    if(transparent && patch)ctx!.clearRect(patch.x,patch.y,patch.w,patch.h);
    if(patch)ctx!.drawImage(base,patch.x,patch.y,patch.w,patch.h,patch.x,patch.y,patch.w,patch.h);
    else ctx!.drawImage(base,0,0);
    ctx!.setTransform(dpr,0,0,dpr,0,0);
  }
  function resize(){
    const w=Math.round(hero.clientWidth),h=Math.round(hero.clientHeight);
    if(w<2||h<2)return;
    // Bound the backing buffers on taller About landings and high-DPI phones.
    const ratio=Math.min(window.devicePixelRatio||1,coarse.matches?1:1.4,Math.sqrt((coarse.matches?850000:3200000)/(w*h)));
    if(w===width&&h===height&&ratio===dpr&&tiles.length)return;
    width=w;height=h;dpr=ratio;
    const bw=Math.max(1,Math.round(width*dpr)),bh=Math.max(1,Math.round(height*dpr));
    base.width=bw;base.height=bh;
    baseCtx!.setTransform(1,0,0,1,0,0);
    if(transparent)baseCtx!.clearRect(0,0,bw,bh);else{baseCtx!.fillStyle=ground;baseCtx!.fillRect(0,0,bw,bh);}
    baseCtx!.setTransform(dpr,0,0,dpr,0,0);
    const half=Math.max(32,Math.min(58,Math.floor(width/21)));
    const halfH=half*.47;
    tiles=[];
    for(let row=-2;row<Math.ceil(height/halfH)+3;row++){
      for(let col=-2;col<Math.ceil(width/(half*2))+3;col++){
        tiles.push({x:col*half*2+(row%2?half:0),y:row*halfH,a:half,b:halfH});
      }
    }
    for(const t of tiles)tile(baseCtx!,t,0);
    // Prepare the cache before resizing the visible canvas. No blank frame.
    canvas.width=bw;canvas.height=bh;
    previousPatch=null;pointer.dirty=true;
    restore();
    canvas.dataset.vvPainted="true";
  }
  function draw(now:number){
    if(previousPatch)restore(previousPatch);
    previousPatch=null;
    if(pointer.energy<.005)return;
    if(home)canvas.dataset.vvCubeWave="active";
    const radius=500,margin=105;
    const leftPx=Math.max(0,Math.floor((pointer.x-radius)*dpr));
    const topPx=Math.max(0,Math.floor((pointer.y-radius)*dpr));
    const rightPx=Math.min(canvas.width,Math.ceil((pointer.x+radius)*dpr));
    const bottomPx=Math.min(canvas.height,Math.ceil((pointer.y+radius)*dpr));
    if(rightPx<=leftPx||bottomPx<=topPx)return;
    const patch={x:leftPx,y:topPx,w:rightPx-leftPx,h:bottomPx-topPx};
    const x=patch.x/dpr,y=patch.y/dpr,w=patch.w/dpr,h=patch.h/dpr;
    ctx!.save();
    ctx!.beginPath();ctx!.rect(x,y,w,h);ctx!.clip();
    // An opaque base avoids transparent gaps between lifted cube faces.
    if(transparent)ctx!.clearRect(x,y,w,h);else{ctx!.fillStyle=ground;ctx!.fillRect(x,y,w,h);}
    for(const t of tiles){
      const dx=t.x-pointer.x,dy=t.y-pointer.y;
      if(t.x+t.a<x-margin||t.x-t.a>x+w+margin||t.y+t.b<y-margin||t.y-t.b>y+h+margin)continue;
      const distance=Math.hypot(dx,dy);
      const edge=Math.max(0,Math.min(1,(radius-margin-distance)/90));
      const fade=edge*edge*(3-2*edge);
      const wave=Math.max(0,Math.min(1,pointer.energy*Math.exp(-distance/230)*(.45+.55*Math.cos(distance*.026-now*.007))*fade));
      tile(ctx!,t,wave);
    }
    ctx!.restore();
    previousPatch=patch;
  }
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;lastDraw=0;}
  function tick(now:number){
    frame=0;
    if(!visible||reduced.matches||document.hidden)return;
    const interval=coarse.matches?1000/30:1000/40;
    if(lastDraw&&now-lastDraw<interval-1){frame=requestAnimationFrame(tick);return;}
    const elapsed=lastDraw?now-lastDraw:interval;
    const dt=Math.min(80,elapsed);lastDraw=now;
    if(pointer.dirty){
      const rect=hero.getBoundingClientRect();
      pointer.targetX=pointer.clientX-rect.left;pointer.targetY=pointer.clientY-rect.top;
      if(pointer.targetX<0||pointer.targetY<0||pointer.targetX>rect.width||pointer.targetY>rect.height)pointer.active=false;
      if(!pointer.initialized){pointer.x=pointer.targetX;pointer.y=pointer.targetY;pointer.initialized=true;}
      pointer.dirty=false;
    }
    if(pointer.active){const blend=1-Math.exp(-dt/55);pointer.x+=(pointer.targetX-pointer.x)*blend;pointer.y+=(pointer.targetY-pointer.y)*blend;}
    pointer.energy+=(Number(pointer.active)-pointer.energy)*(1-Math.exp(-dt/(pointer.active?150:180)));
    if(!pointer.active&&pointer.energy<.005){pointer.energy=0;if(previousPatch)restore(previousPatch);previousPatch=null;pointer.initialized=false;lastDraw=0;if(home)canvas.dataset.vvCubeWave="rest";return;}
    draw(now);
    frame=requestAnimationFrame(tick);
  }
  function start(){
    if(!frame&&visible&&!document.hidden&&!reduced.matches&&(pointer.active||pointer.energy>=.005))frame=requestAnimationFrame(tick);
  }
  function move(event:PointerEvent){
    if(reduced.matches||document.documentElement.hasAttribute("data-vv-boot")||(event.pointerType==="touch"&&event.type==="pointermove"))return;
    // A quick mobile tap can end before the next animation frame. Seed a
    // real ripple on touch down so it is visible without intercepting scroll.
    if(event.pointerType==="touch"&&event.type==="pointerdown")pointer.energy=Math.max(pointer.energy,.55);
    pointer.clientX=event.clientX;pointer.clientY=event.clientY;pointer.dirty=true;pointer.active=true;start();
  }
  function leave(){pointer.active=false;start();}
  function up(event:PointerEvent){if(event.pointerType!=="mouse")leave();}
  function hide(){pointer.active=false;pointer.energy=0;pointer.initialized=false;stop();if(previousPatch)restore(previousPatch);previousPatch=null;if(home)canvas.dataset.vvCubeWave="rest";}
  function onVisibility(){if(document.hidden)hide();else start();}
  function onPreference(){if(reduced.matches)hide();}
  function onScroll(){if(pointer.active){pointer.dirty=true;start();}}
  hero.addEventListener("pointermove",move,{passive:true});
  hero.addEventListener("pointerdown",move,{passive:true});
  hero.addEventListener("pointerleave",leave,{passive:true});
  hero.addEventListener("pointerup",up,{passive:true});
  hero.addEventListener("pointercancel",hide,{passive:true});
  window.addEventListener("blur",hide);
  window.addEventListener("scroll",onScroll,{passive:true});
  document.addEventListener("visibilitychange",onVisibility);
  reduced.addEventListener("change",onPreference);
  const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)start();else hide();
  },{threshold:.01}):null;
  if(observer)observer.observe(hero);else visible=true;
  const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
  if(resizeObserver)resizeObserver.observe(hero);else window.addEventListener("resize",resize,{passive:true});
  resize();
  return ()=>{
    stop();observer?.disconnect();resizeObserver?.disconnect();
    hero.removeEventListener("pointermove",move);hero.removeEventListener("pointerdown",move);
    hero.removeEventListener("pointerleave",leave);hero.removeEventListener("pointerup",up);hero.removeEventListener("pointercancel",hide);
    window.removeEventListener("blur",hide);window.removeEventListener("scroll",onScroll);window.removeEventListener("resize",resize);
    document.removeEventListener("visibilitychange",onVisibility);reduced.removeEventListener("change",onPreference);
    remove();
  };
}

let rescanHero: (()=>void)|null=null;

export function mountHeroCubes(){
  // The static homepage already owns exactly this effect. Do not double mount.
  if(document.getElementById("vvHeroCubes"))return;
  if(rescanHero){rescanHero();return;}
  const style=document.createElement("style");
  style.id="vv-shared-hero-cube-styles";
  // Explicit positive stacking for artwork and text. A visible repeating SVG
  // fallback remains on the canvas even if the 2D context is unavailable.
  function fallback(dark:boolean){
    const top=dark?"#10495d":"#ffffff",left=dark?"#0a3b51":"#ebf9f6",right=dark?"#062f46":"#d8f2ef",edge=dark?"#3d8290":"#b8d5d4";
    const cube=(x:number,y:number)=>`<g transform="translate(${x} ${y})"><path d="M-52 0 0 24.4 0 27.4 -52 3Z" fill="${left}"/><path d="M0 24.4 52 0 52 3 0 27.4Z" fill="${right}"/><path d="M-52 0 0 -24.4 52 0 0 24.4Z" fill="${top}"/><path d="M-52 0 0 -24.4 52 0" fill="none" stroke="${edge}" stroke-width=".65"/></g>`;
    let shapes="";
    for(let row=-2;row<5;row++)for(let col=-1;col<3;col++)shapes+=cube(col*104+(row%2?52:0),row*24.4);
    return "url(\"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="104" height="48.8" viewBox="0 0 104 48.8">'+shapes+"</svg>")+'\")';
  }
  style.textContent=`
    .vv-has-hero-cubes{position:relative!important;isolation:isolate!important;overflow:hidden}
    .vv-has-hero-cubes>canvas.vv-shared-hero-cubes{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;z-index:0!important;display:block!important;visibility:visible!important;pointer-events:none!important;user-select:none;opacity:.97!important;background-image:${fallback(false)};background-size:104px 48.8px;background-repeat:repeat}
    .vv-has-hero-cubes>canvas[data-vv-painted="true"]{background-image:none}
    .vv-has-hero-cubes>:is(.vv-about-container,.vv-sv-container,.vvx-hero-inner,.vvx-hero-footer,.vv-pj-hero-grid,.vv-pj-hero-foot,.vv-inner-hero-inner,.vv-inner-hero-bottom){position:relative;z-index:1}
    .vvx-hero.vv-has-hero-cubes>canvas.vv-shared-hero-cubes,.vv-contact-signal-hero.vv-has-hero-cubes>canvas.vv-shared-hero-cubes{opacity:.84!important;background-image:${fallback(true)}}
    .vvx-hero.vv-has-hero-cubes>canvas[data-vv-painted="true"],.vv-contact-signal-hero.vv-has-hero-cubes>canvas[data-vv-painted="true"]{background-image:none}
    .vv-sv-hero--impractical.vv-has-hero-cubes::before,.vv-contact-signal-hero.vv-has-hero-cubes::before,.vv-pj-hero.vv-has-hero-cubes::before,.vvx-hero.vv-has-hero-cubes>.vvx-hero-grid{display:none}
    @media(max-width:760px){.vv-has-hero-cubes>canvas.vv-shared-hero-cubes{opacity:.90!important}.vvx-hero.vv-has-hero-cubes>canvas.vv-shared-hero-cubes,.vv-contact-signal-hero.vv-has-hero-cubes>canvas.vv-shared-hero-cubes{opacity:.80!important}}
  `;
  document.head.appendChild(style);
  let attached:HTMLElement|null=null,cleanup:(()=>void)|null=null,scanFrame=0;
  const scan=()=>{
    scanFrame=0;
    const hero=document.querySelector<HTMLElement>(heroSelector);
    if(hero===attached&&(!hero||hero.querySelector(":scope > .vv-shared-hero-cubes")))return;
    cleanup?.();attached=hero;cleanup=hero?attachHeroCubes(hero):null;
  };
  rescanHero=scan;
  const observer=new MutationObserver(records=>{
    if(attached&&(!attached.isConnected||!attached.querySelector(":scope > .vv-shared-hero-cubes"))||records.some(record=>[...record.addedNodes].some(node=>node instanceof HTMLElement&&(node.matches(heroSelector)||node.querySelector(heroSelector))))){
      if(!scanFrame)scanFrame=requestAnimationFrame(scan);
    }
  });
  observer.observe(document.body,{childList:true,subtree:true});
  scan();
}
