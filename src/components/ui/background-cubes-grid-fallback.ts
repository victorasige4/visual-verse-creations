/** Canvas2D compatibility renderer for Aceternity's isometric cube grid.
 * Uses the same orthographic projection, Gaussian pointer brush, fixed-step
 * wave field, shading and settling as the registry WebGL implementation.
 * It works without graphics acceleration; a real height field, not a flat
 * cursor glow, forms crests and troughs on the canvas. */
const SIM_HZ=120, STEP=1/SIM_HZ, SPEED=7;
const C2=Math.min((SPEED/SIM_HZ)**2,.5);
const SQRT3=Math.sqrt(3);
type Tile={k:number;x:number;y:number};
type Point={x:number;z:number};

export function mountCanvasCubesGrid(hero:HTMLElement,canvas:HTMLCanvasElement):()=>void {
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)return()=>{};
  const base=document.createElement("canvas"),baseCtx=base.getContext("2d",{alpha:false});
  if(!baseCtx)return()=>{};
  const reduced=matchMedia("(prefers-reduced-motion: reduce)"),coarse=matchMedia("(pointer: coarse)");
  let width=0,height=0,dpr=1,cell=112,size=0,half=0;
  let heights=new Float32Array(0),vel=new Float32Array(0),glow=new Float32Array(0),tiles:Tile[]=[];
  let target:Point|null=null,brushAt:Point|null=null;
  let idle=0,accumulator=0,frame=0,last=0,visible=true,awake=false;
  const ground="#d7eeeb";
  // Cached face shades: the top glows gently; side faces accentuate height.
  function colours(from:string,to:string,amount:number){
    const a=parseInt(from.slice(1),16),b=parseInt(to.slice(1),16);
    return Array.from({length:201},(_,i)=>{const t=Math.min(1,i/200*amount),v=(shift:number)=>Math.round(((a>>shift)&255)*(1-t)+((b>>shift)&255)*t);return `rgb(${v(16)},${v(8)},${v(0)})`;});
  }
  const top=colours("#fafcfb","#2ec4b6",.38),left=colours("#d7eeeb","#2ec4b6",.72),right=colours("#c5e6e2","#279d9c",.72),trough=colours("#fafcfb","#d7eeeb",.85);
  function face(c:CanvasRenderingContext2D,fill:string,ax:number,ay:number,bx:number,by:number,cx:number,cy:number,dx:number,dy:number){
    c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(cx,cy);c.lineTo(dx,dy);c.closePath();c.fillStyle=fill;c.fill();
  }
  function draw(c:CanvasRenderingContext2D,flat=false){
    c.fillStyle=ground;c.fillRect(0,0,width,height);
    const a=cell*.5*.95,b=cell/(2*SQRT3)*.95,sideDepth=cell*2.5;
    for(const t of tiles){
      const raw=flat?0:heights[t.k];
      // Registry vertex-shader height mapping: soft crests and deep troughs.
      const m=Math.max(0,Math.min(1,(raw+.6)/1.2)),smooth=m*m*(3-2*m);
      const wave=Math.max(-1.05,Math.min(.9,(1-smooth)*raw*1.5+smooth*Math.tanh(raw)));
      const x=t.x,y=t.y-wave*.88*cell/SQRT3;
      const bottom=t.y+sideDepth;
      const energy=flat?0:Math.min(1,glow[t.k]*1.7),index=Math.round(energy*200);
      const sunk=Math.round(Math.min(1,Math.max(0,-wave))*200);
      // Tile painter order is back to front. Taller neighbouring tiles now
      // physically occlude lower columns, revealing real left/right faces.
      face(c,left[index],x-a,y,x,y+b,x,bottom+b,x-a,bottom);
      face(c,right[index],x,y+b,x+a,y,x+a,bottom,x,bottom+b);
      face(c,raw<-.03&&index<14?trough[sunk]:top[index],x-a,y,x,y-b,x+a,y,x,y+b);
      // A small seam stays visible at rest even on low-contrast displays.
      if(flat||index<10){c.beginPath();c.moveTo(x-a,y);c.lineTo(x,y-b);c.lineTo(x+a,y);c.strokeStyle="#99ceca";c.lineWidth=.65;c.stroke();}
    }
  }
  function rest(){ctx!.setTransform(1,0,0,1,0,0);ctx!.drawImage(base,0,0);ctx!.setTransform(dpr,0,0,dpr,0,0);canvas.dataset.vvCubeWave="rest";}
  function resize(){
    const w=Math.round(hero.clientWidth),h=Math.round(hero.clientHeight);if(w<2||h<2)return;
    const ratio=Math.min(devicePixelRatio||1,coarse.matches?1:1.3,Math.sqrt((coarse.matches?850000:2600000)/(w*h)));
    const nextCell=coarse.matches?72:112;
    if(w===width&&h===height&&ratio===dpr&&nextCell===cell&&tiles.length)return;
    width=w;height=h;dpr=ratio;cell=nextCell;
    size=Math.ceil(((w+h*2)/cell)*1.1)+6;half=(size-1)/2;
    heights=new Float32Array(size*size);vel=new Float32Array(size*size);glow=new Float32Array(size*size);
    tiles=[];
    // Orthographic camera on (1,1,1): grid X/Z project to diamond rows.
    // Sort by i+j so front cubes occlude distant column faces correctly.
    for(let row=0;row<=2*(size-1);row++)for(let i=Math.max(0,row-size+1);i<=Math.min(size-1,row);i++){
      const j=row-i,x=w/2+(i-j)*cell/2,y=h/2+(i+j-2*half)*cell/(2*SQRT3);
      if(x < -cell || x > w+cell || y < -cell*3.5 || y > h+cell*2)continue;
      tiles.push({k:i*size+j,x,y});
    }
    canvas.width=base.width=Math.max(1,Math.round(w*dpr));canvas.height=base.height=Math.max(1,Math.round(h*dpr));
    ctx!.setTransform(dpr,0,0,dpr,0,0);baseCtx!.setTransform(dpr,0,0,dpr,0,0);
    draw(baseCtx!,true);rest();target=null;brushAt=null;awake=false;cancelAnimationFrame(frame);frame=0;last=0;
    canvas.dataset.vvPainted="true";
  }
  function brush(x:number,z:number,strength:number,radius=1.1){
    const reach=Math.ceil(radius*3),inv=1/(2*radius*radius),ci=Math.round(x),cj=Math.round(z);
    for(let i=Math.max(1,ci-reach);i<=Math.min(size-2,ci+reach);i++)for(let j=Math.max(1,cj-reach);j<=Math.min(size-2,cj+reach);j++){
      const dx=i-x,dz=j-z;vel[i*size+j]-=strength*Math.exp(-(dx*dx+dz*dz)*inv);
    }
    awake=true;
  }
  function applyPointer(){
    if(!target)return;
    if(!brushAt){brushAt={...target};brush(target.x,target.z,.24);return;}
    const dx=target.x-brushAt.x,dz=target.z-brushAt.z,distance=Math.hypot(dx,dz);if(distance<.01)return;
    const samples=Math.ceil(distance/.35),push=Math.min(distance,3)*.16/samples;
    for(let s=1;s<=samples;s++)brush(brushAt.x+dx*s/samples,brushAt.z+dz*s/samples,push);
    brushAt={...target};
  }
  function step(){
    const ramp=Math.min(1,Math.max(0,(idle-.15)/.8)),s=ramp*ramp*(3-2*ramp);
    const keep=Math.exp(-(-Math.log(.08)+(-Math.log(.02)+Math.log(.08))*s)/SIM_HZ),relax=Math.exp(-(.8+(3.5-.8)*s)/SIM_HZ);
    for(let i=1;i<size-1;i++)for(let j=1;j<size-1;j++){
      const k=i*size+j,edges=heights[k-1]+heights[k+1]+heights[k-size]+heights[k+size],corners=heights[k-size-1]+heights[k-size+1]+heights[k+size-1]+heights[k+size+1];
      vel[k]=(vel[k]+C2*(4*edges+corners-20*heights[k])/6)*keep;
    }
    for(let k=0;k<heights.length;k++)heights[k]=(heights[k]+vel[k])*relax;
    for(let i=1;i<size-1;i++)for(let j=1;j<size-1;j++){
      const k=i*size+j,energy=(Math.abs(heights[k])*4+Math.abs(heights[k-1])+Math.abs(heights[k+1])+Math.abs(heights[k-size])+Math.abs(heights[k+size]))/8;
      glow[k]+=(energy-glow[k])*(energy>glow[k] ? .08 : .015);
    }
  }
  function reset(){cancelAnimationFrame(frame);frame=0;last=0;awake=false;target=null;brushAt=null;heights.fill(0);vel.fill(0);glow.fill(0);accumulator=0;if(tiles.length)rest();}
  function tick(now:number){
    frame=0;if(!visible||reduced.matches||document.hidden||!awake){last=0;return;}
    const interval=coarse.matches?1000/30:1000/40;
    if(last&&now-last<interval-1){frame=requestAnimationFrame(tick);return;}
    const dt=Math.min(last?(now-last)/1000:1/60,.2);last=now;idle+=dt;applyPointer();
    accumulator=Math.min(accumulator+dt,STEP*24);while(accumulator>=STEP){step();accumulator-=STEP;}
    let wave=0,light=0;for(let k=0;k<heights.length;k++){wave=Math.max(wave,Math.abs(heights[k]),Math.abs(vel[k])*20);light=Math.max(light,glow[k]);}
    if(wave<.001&&light<.001&&idle>.4){reset();return;}
    draw(ctx!);const state=wave>.004?"active":"rest";if(canvas.dataset.vvCubeWave!==state)canvas.dataset.vvCubeWave=state;
    frame=requestAnimationFrame(tick);
  }
  function wake(){if(!frame&&visible&&!reduced.matches&&!document.hidden&&awake)frame=requestAnimationFrame(tick);}
  function point(e:PointerEvent):Point|null{
    const r=hero.getBoundingClientRect(),x=e.clientX-r.left-width/2,y=e.clientY-r.top-height/2;
    if(x < -width/2||x>width/2||y < -height/2||y>height/2)return null;
    return{x:half+(x/(cell/2)+y/(cell/(2*SQRT3)))/2,z:half+(-x/(cell/2)+y/(cell/(2*SQRT3)))/2};
  }
  function move(e:PointerEvent){if(reduced.matches||document.documentElement.hasAttribute("data-vv-boot")||e.pointerType==="touch")return;target=point(e);if(!target){brushAt=null;return;}idle=0;awake=true;wake();}
  function down(e:PointerEvent){if(reduced.matches||document.documentElement.hasAttribute("data-vv-boot"))return;const p=point(e);if(!p)return;idle=0;brush(p.x,p.z,.36);if(e.pointerType!=="touch"){target=p;brushAt=p;}wake();}
  function leave(){target=null;brushAt=null;}
  const visibility=()=>{if(document.hidden)reset();else wake();};
  const preference=()=>{if(reduced.matches)reset();};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(!visible)reset();else wake();},{threshold:.01});observer.observe(hero);
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(hero);resize();
  window.addEventListener("pointermove",move,{passive:true});hero.addEventListener("pointerdown",down,{passive:true});hero.addEventListener("pointerleave",leave);window.addEventListener("blur",leave);document.addEventListener("visibilitychange",visibility);reduced.addEventListener("change",preference);
  canvas.dataset.vvCubeRenderer="canvas-fallback";
  return()=>{reset();observer.disconnect();resizeObserver.disconnect();window.removeEventListener("pointermove",move);hero.removeEventListener("pointerdown",down);hero.removeEventListener("pointerleave",leave);window.removeEventListener("blur",leave);document.removeEventListener("visibilitychange",visibility);reduced.removeEventListener("change",preference);};
}
