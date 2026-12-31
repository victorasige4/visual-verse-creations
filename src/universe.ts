// Keep the text in normal flow. Only brief phrases and two service sketches animate.
export function startUniverse() {
  const hero = document.querySelector<HTMLElement>(".vv-universe");
  if (!hero) return;
  const field = hero.querySelector<HTMLElement>(".vv-briefs")!;
  const sketches = Array.from(hero.querySelectorAll<HTMLElement>(".vv-constellations > div"));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const random = (limit: number) => Math.floor(Math.random() * limit);
  const phrase = /((?:poster|soft light|mobile shop|launch film|wordmark|social campaign|festival programme|black and white|website|sketch|brand identity|opening shot|last frame|graphic design|colour palette|art direction|portrait|web design|photography|motion graphics|storyboard|typeface|video edit|logo|digital marketing))/gi;
  const parts = (field.textContent || "").split(phrase);
  const fragment = document.createDocumentFragment();
  const words: HTMLElement[] = [];
  for (let i=0;i<24;i++) {
    parts.forEach((part,index)=>{
      if (!(index%2)) { fragment.append(part); return; }
      const word = document.createElement("mark");
      word.textContent = part;
      words.push(word);
      fragment.append(word);
    });
  }
  field.replaceChildren(fragment);
  type Box = {x:number;y:number;width:number;height:number};
  const meets = (a:Box,b:Box,space=10) =>
    a.x < b.x+b.width+space && a.x+a.width+space>b.x &&
    a.y < b.y+b.height+space && a.y+a.height+space>b.y;
  let active = false, visible = false, timer = 0, resize = 0;
  let phrases: {word:HTMLElement; box:Box}[] = [];
  let obstacles: Box[] = [];
  let width=0, height=0, top=0;
  const occupied = new Map<HTMLElement, Box>();
  const lit = new Map<HTMLElement, Box>();
  let order: HTMLElement[] = [];
  let last: HTMLElement | undefined;
  function measure() {
    const bounds = hero!.getBoundingClientRect();
    width=bounds.width;
    height=bounds.height;
    top=width<=900?77:100;
    const local = (r:DOMRect):Box=>({x:r.x-bounds.x,y:r.y-bounds.y,width:r.width,height:r.height});
    obstacles = Array.from(hero!.querySelectorAll("#vv-welcome span,#vv-welcome svg,.vv-signoff,.vv-welcome-copy p,.vv-hero-actions a,.vv-universe-scroll"),el=>local(el.getBoundingClientRect()));
    obstacles.push({x:width-195,y:height-90,width:195,height:90});
    if(width<=900) obstacles.push({x:0,y:height-90,width,height:90},{x:width-75,y:height-155,width:75,height:155});
    phrases=[];
    for(const word of words) {
      const box=local(word.getBoundingClientRect());
      if(box.y>height) break;
      if(box.x>6 && box.x+box.width<width-6 && box.y>top && box.y+box.height<height-10 && !obstacles.some(b=>meets(b,box,1))) phrases.push({word,box});
    }
  }
  function place() {
    if(!order.length) {
      order=[...sketches];
      for(let i=order.length-1;i>0;i--) {
        const other=random(i+1);
        [order[i],order[other]]=[order[other],order[i]];
      }
      if(order[0]===last) order.push(order.shift()!);
    }
    const sketch=order[0];
    const w=sketch.offsetWidth,h=sketch.offsetHeight;
    const blocked=[...obstacles,...occupied.values()];
    // Try open areas, keeping the complete label inside the viewport.
    for(let i=0;i<140;i++){
      const box={x:14+random(width-w-28),y:top+random(height-top-h-12),width:w,height:h};
      if(blocked.some(b=>meets(b,box,7))) continue;
      // Give sketches priority when a phone only has one open strip.
      if(i<90 && [...lit.values()].some(b=>meets(b,box,7))) continue;
      lit.forEach((bounds,word)=>{
        if(meets(bounds,box,7)){
          word.classList.remove("is-lit");
          lit.delete(word);
        }
      });
      order.shift();
      last=sketch;
      sketch.style.transform="translate("+box.x+"px,"+box.y+"px)";
      occupied.set(sketch,box);
      sketch.classList.add("is-drawing");
      return;
    }
  }
  function pulse() {
    const shown = new Set([...lit.keys()].map(el=>el.textContent));
    const busy=[...occupied.values(),...lit.values()];
    for(let i=0;i<phrases.length;i++) {
      const {word,box}=phrases[random(phrases.length)];
      if(shown.has(word.textContent) || busy.some(b=>meets(b,box))) continue;
      lit.set(word,box);
      word.classList.add("is-lit");
      break;
    }
  }
  hero.addEventListener("animationend",event=>{
    const el=event.target as HTMLElement;
    if(event.animationName==="vv-phrase"){lit.delete(el);el.classList.remove("is-lit");}
    if(event.animationName==="vv-sketch-life"){
      el.classList.remove("is-drawing");
      occupied.delete(el);
    }
  });
  let beat=0;
  function tick(){
    if((beat++%4===0 || !occupied.size) && occupied.size<2) place();
    pulse();
    timer=window.setTimeout(tick,450+random(230));
  }
  function sync(){
    clearTimeout(timer);
    occupied.clear();
    sketches.forEach(el=>el.classList.remove("is-drawing"));
    lit.forEach((_,word)=>word.classList.remove("is-lit"));
    lit.clear();
    active=visible && !document.hidden && !document.documentElement.hasAttribute("data-vv-boot");
    if(!active) return;
    measure();
    beat=0;
    if(reduce.matches){place();place();pulse();pulse();}
    else tick();
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(hero);
  const observer=new ResizeObserver(()=>{
    cancelAnimationFrame(resize);
    if(active) resize=requestAnimationFrame(sync);
  });
  observer.observe(hero);
  observer.observe(hero.querySelector(".vv-welcome-copy")!);
  window.addEventListener("vv-page-revealed",sync,{once:true});
  document.addEventListener("visibilitychange",sync);
  reduce.addEventListener("change",sync);
}
