/* Visual Verse Console — homepage hero cube animation.
   This intentionally mirrors the flat 2D canvas effect in index.html:
   the same isometric tile drawing, pointer lift and aqua highlight, with
   the login hero as the canvas host. */
(function(){
  const host=document.getElementById("vv-auth-cubes-root");
  const hero=host?.closest(".auth-left");
  if(!host||!hero||host.dataset.vvCubesReady==="true")return;
  host.dataset.vvCubesReady="true";
  const canvas=document.createElement("canvas");
  canvas.className="vv-home-cubes-canvas";
  canvas.setAttribute("aria-hidden","true");
  host.appendChild(canvas);
  const ctx=canvas.getContext("2d",{alpha:true});
  if(!ctx)return;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarse=window.matchMedia("(pointer: coarse)");
  let width=0,height=0,dpr=1,tiles=[],frame=0,running=false,visible=false,lastDraw=0;
  const pointer={x:0,y:0,active:false,energy:0};
  const color={top:"#ffffff",topLit:"#2ec4b6",left:"#ebf9f6",right:"#d8f2ef",edge:"rgba(0,63,92,.16)"};
  function mix(hexA,hexB,t){
    t=Math.max(0,Math.min(1,t));
    const a=parseInt(hexA.slice(1),16),b=parseInt(hexB.slice(1),16);
    const rgb=i=>(((a>>i)&255)*(1-t)+((b>>i)&255)*t)|0;
    return "rgb("+rgb(16)+","+rgb(8)+","+rgb(0)+")";
  }
  function resize(){
    const box=hero.getBoundingClientRect();
    width=Math.max(1,Math.round(box.width));height=Math.max(1,Math.round(box.height));
    dpr=Math.min(window.devicePixelRatio||1,coarse.matches?1:1.4,Math.sqrt((coarse.matches?850000:3200000)/(width*height)));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    canvas.style.width="100%";canvas.style.height="100%";
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const half=Math.max(32,Math.min(58,Math.floor(width/21)));
    const halfH=half*.47,rowGap=halfH,columnGap=half*2;
    tiles=[];
    for(let row=-2;row<Math.ceil(height/rowGap)+3;row++){
      const y=row*rowGap;
      for(let col=-2;col<Math.ceil(width/columnGap)+3;col++){
        tiles.push({x:col*columnGap+(row%2?half:0),y,a:half,b:halfH});
      }
    }
    draw(0);
  }
  function poly(points,fill){
    ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++)ctx.lineTo(points[i][0],points[i][1]);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function draw(now){
    ctx.clearRect(0,0,width,height);
    const sec=now/1000;
    pointer.energy+=(Number(pointer.active)-pointer.energy)*.085;
    for(const tile of tiles){
      const distPointer=Math.hypot(tile.x-pointer.x,tile.y-pointer.y);
      const interactive=pointer.energy*Math.exp(-distPointer/230)*(.45+.55*Math.cos(distPointer*.026-sec*7));
      const wave=Math.min(1,Math.max(0,interactive));
      const lift=wave*23,depth=3+wave*13;
      const x=tile.x,y=tile.y-lift,a=tile.a,b=tile.b;
      const L=[x-a,y],T=[x,y-b],R=[x+a,y],B=[x,y+b];
      poly([L,B,[B[0],B[1]+depth],[L[0],L[1]+depth]],mix(color.left,color.topLit,wave*.40));
      poly([B,R,[R[0],R[1]+depth],[B[0],B[1]+depth]],mix(color.right,color.topLit,wave*.33));
      poly([L,T,R,B],mix(color.top,color.topLit,wave*.95));
      ctx.beginPath();ctx.moveTo(L[0],L[1]);ctx.lineTo(T[0],T[1]);ctx.lineTo(R[0],R[1]);
      ctx.strokeStyle=color.edge;ctx.lineWidth=.55;ctx.stroke();
    }
  }
  function stop(){running=false;if(frame)cancelAnimationFrame(frame);frame=0;}
  function tick(now){
    if(!running)return;
    frame=requestAnimationFrame(tick);
    if(now-lastDraw<(coarse.matches?50:40))return;
    lastDraw=now;draw(now);
    if(!pointer.active&&pointer.energy<.005){pointer.energy=0;draw(0);stop();}
  }
  function start(){
    if(running||reduced.matches||!visible||document.hidden||(!pointer.active&&pointer.energy<.005))return;
    running=true;frame=requestAnimationFrame(tick);
  }
  function handlePointer(event){
    if(event.pointerType==="touch"&&event.type==="pointermove")return;
    const rect=hero.getBoundingClientRect();
    pointer.x=event.clientX-rect.left;pointer.y=event.clientY-rect.top;
    pointer.active=pointer.x>=0&&pointer.x<=rect.width&&pointer.y>=0&&pointer.y<=rect.height;
    start();
  }
  function leave(){pointer.active=false;start();}
  hero.addEventListener("pointermove",handlePointer,{passive:true});
  hero.addEventListener("pointerdown",handlePointer,{passive:true});
  hero.addEventListener("pointerleave",leave,{passive:true});
  hero.addEventListener("pointerup",leave,{passive:true});
  hero.addEventListener("pointercancel",()=>{pointer.active=false;pointer.energy=0;stop();draw(0);},{passive:true});
  const onVisibility=()=>{if(document.hidden)stop();else start();};
  const onBlur=()=>{pointer.active=false;stop();};
  window.addEventListener("blur",onBlur);
  document.addEventListener("visibilitychange",onVisibility);
  let observer=null;
  if("IntersectionObserver" in window){
    observer=new IntersectionObserver(entries=>{
      visible=!!entries[0]?.isIntersecting;
      if(visible)start();else stop();
    },{threshold:.01});
    observer.observe(hero);
  }else visible=true;
  let resizeObserver=null;
  if("ResizeObserver" in window){resizeObserver=new ResizeObserver(resize);resizeObserver.observe(hero);}
  else window.addEventListener("resize",resize,{passive:true});
  const onMotionPreference=()=>{
    if(reduced.matches){stop();pointer.active=false;pointer.energy=0;draw(0);}
    else start();
  };
  if(typeof reduced.addEventListener==="function")reduced.addEventListener("change",onMotionPreference);
  resize();
  if(reduced.matches)draw(0);
  window.addEventListener("pagehide",()=>{
    stop();observer?.disconnect();resizeObserver?.disconnect();
    hero.removeEventListener("pointermove",handlePointer);hero.removeEventListener("pointerdown",handlePointer);
    hero.removeEventListener("pointerleave",leave);hero.removeEventListener("pointerup",leave);
    window.removeEventListener("blur",onBlur);document.removeEventListener("visibilitychange",onVisibility);
    window.removeEventListener("resize",resize);
    if(typeof reduced.removeEventListener==="function")reduced.removeEventListener("change",onMotionPreference);
  },{once:true});
})();
