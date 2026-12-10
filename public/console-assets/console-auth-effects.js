const host=document.querySelector(".vv-auth-beams");
if(host){
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 696 316");
  svg.setAttribute("preserveAspectRatio","xMidYMid slice");
  svg.setAttribute("aria-hidden","true");
  const defs=document.createElementNS(ns,"defs");
  const fade=document.createElementNS(ns,"linearGradient");
  fade.id="vv-auth-beam-fade";
  fade.setAttribute("x1","0");fade.setAttribute("x2","0");fade.setAttribute("y1","0");fade.setAttribute("y2","1");
  [["0","0"],[".16","1"],[".84","1"],["1","0"]].forEach(([offset,opacity])=>{
    const stop=document.createElementNS(ns,"stop");stop.setAttribute("offset",offset);stop.setAttribute("stop-color","#fff");stop.setAttribute("stop-opacity",opacity);fade.append(stop);
  });
  const mask=document.createElementNS(ns,"mask");mask.id="vv-auth-beam-mask";
  const rect=document.createElementNS(ns,"rect");rect.setAttribute("width","696");rect.setAttribute("height","316");rect.setAttribute("fill","url(#vv-auth-beam-fade)");mask.append(rect);
  const accent=document.createElementNS(ns,"linearGradient");accent.id="vv-auth-beam-accent";
  accent.setAttribute("x1","0");accent.setAttribute("x2","1");accent.setAttribute("y1","0");accent.setAttribute("y2","1");
  [["0","#2ec4b6","0"],[".42","#2ec4b6","1"],[".65","#128b82","1"],["1","#003f5c","0"]].forEach(([offset,color,opacity])=>{
    const stop=document.createElementNS(ns,"stop");stop.setAttribute("offset",offset);stop.setAttribute("stop-color",color);stop.setAttribute("stop-opacity",opacity);accent.append(stop);
  });
  defs.append(fade,mask,accent);svg.append(defs);
  const paths=Array.from({length:58},(_,i)=>{
    const x=i*7,y=i*8;
    return "M"+(-380+x)+" "+(-189-y)+"C"+(-380+x)+" "+(-189-y)+" "+(-312+x)+" "+(216-y)+" "+(152+x)+" "+(343-y)+"C"+(616+x)+" "+(470-y)+" "+(684+x)+" "+(875-y)+" "+(684+x)+" "+(875-y);
  });
  const base=document.createElementNS(ns,"path");
  base.setAttribute("d",paths.join(""));base.setAttribute("fill","none");base.setAttribute("stroke","#128b82");base.setAttribute("stroke-opacity",".3");base.setAttribute("stroke-width",".7");base.setAttribute("mask","url(#vv-auth-beam-mask)");
  const moving=document.createElementNS(ns,"path");
  moving.setAttribute("d",paths.filter((_,i)=>i%12===1).join(""));moving.setAttribute("fill","none");moving.setAttribute("stroke","url(#vv-auth-beam-accent)");moving.setAttribute("stroke-opacity",".75");moving.setAttribute("stroke-width","1.1");moving.setAttribute("mask","url(#vv-auth-beam-mask)");moving.setAttribute("class","vv-auth-beam-accent");
  const group=document.createElementNS(ns,"g");group.append(base,moving);svg.append(group);host.append(svg);
}