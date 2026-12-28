import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight, Sparkles, Building2, Rocket, Camera,
  RefreshCw, Play, Globe2, Clapperboard, Heart, CircleDot,
  Film, Aperture, Zap, MousePointerClick, Pause
} from "lucide-react";
import "../audiences-creative.css";

type Kind = "brands" | "business" | "creators" | "events";
// Each audience gets time to play its own animations before the next world enters.
const AUDIENCE_ROTATION_MS = 11000;
const categories = [
  { kind:"brands" as const, title:"Growing brands", line:"Identity with a pulse.", Icon:Sparkles, number:"01" },
  { kind:"business" as const, title:"Businesses & teams", line:"One story. Every channel.", Icon:Building2, number:"02" },
  { kind:"creators" as const, title:"Creators & founders", line:"Big ideas, brought to life.", Icon:Rocket, number:"03" },
  { kind:"events" as const, title:"People & events", line:"The moment, forever.", Icon:Camera, number:"04" }
];

const brandMoods = [
  { label:"BOLD", bg:"#003f5c", fg:"#a3f4d8", accent:"#2ec4b6", word:"UNMISSABLE.", sub:"Built to turn heads." },
  { label:"PLAYFUL", bg:"#e8dafa", fg:"#4e296d", accent:"#e76194", word:"DIFFERENT.", sub:"Made to be remembered." },
  { label:"ELECTRIC", bg:"#f6d56b", fg:"#283e46", accent:"#f36d42", word:"FEARLESS.", sub:"A little louder. A lot more you." }
];

function BrandUniverse({active}:{active:boolean}) {
  const [mood,setMood]=useState(0);
  const [remix,setRemix]=useState(0);
  const m=brandMoods[mood];
  useEffect(()=>{ if(!active)return; const id=window.setInterval(()=>setRemix(v=>v+1),4200);return ()=>clearInterval(id);},[active]);
  return <div className="vvcr-brand vvcr-scene" style={{"--scene-bg":m.bg,"--scene-fg":m.fg,"--scene-accent":m.accent} as CSSProperties}>
    <div className="vvcr-brand-grid" aria-hidden="true"/>
    <div className="vvcr-scene-top"><span className="vvcr-live"><i/> IDENTITY EXPERIMENT / LIVE</span><span>CREATIVE LAB / LIVE</span></div>
    <div className="vvcr-brand-orbit" aria-hidden="true"><span/><span/><span/><b><Sparkles size={24} strokeWidth={1.6}/></b></div>
    <div className="vvcr-brand-cross vvcr-brand-cross-one" aria-hidden="true"><Sparkles size={22} strokeWidth={1.7}/></div>
    <div className="vvcr-brand-cross vvcr-brand-cross-two" aria-hidden="true"><Sparkles size={22} strokeWidth={1.7}/></div>
    <div className="vvcr-brand-content">
      <div className="vvcr-brand-tiny">YOUR BRAND, BUT WITH FEELING. <span><ArrowUpRight size={16} aria-hidden="true"/></span></div>
      <div className="vvcr-brand-word-wrap"><AnimatePresence mode="wait"><motion.strong key={mood+"-"+remix} className="vvcr-brand-word" initial={{y:75,opacity:0,rotate:-5,filter:"blur(12px)"}} animate={{y:0,opacity:1,rotate:0,filter:"blur(0px)"}} exit={{y:-65,opacity:0,rotate:5,filter:"blur(10px)"}} transition={{duration:.67,ease:[.2,.95,.2,1]}}>{m.word}</motion.strong></AnimatePresence></div>
      <span className="vvcr-brand-underline"/><p>{m.sub}</p>
      <div className="vvcr-brand-stamp" aria-hidden="true">GOOD IDEAS<br/>LOOK GOOD<br/>ON YOU. <Sparkles size={22}/></div>
    </div>
    <div className="vvcr-brand-toolbar">
      <div><small>CHANGE THE VIBE</small><div className="vvcr-brand-swatches" role="group" aria-label="Choose a brand design palette">{brandMoods.map((s,i)=><button type="button" key={s.label} className={"vvcr-brand-swatch"+(mood===i?" active":"")} style={{background:s.bg,color:s.fg}} aria-label={s.label+" colour palette"} aria-pressed={mood===i} onClick={()=>{setMood(i);setRemix(v=>v+1)}}><span>{s.label.slice(0,1)}</span></button>)}</div></div>
      <button type="button" className="vvcr-scene-btn vvcr-brand-remix" onClick={()=>{setMood(v=>(v+1)%brandMoods.length);setRemix(v=>v+1)}}><RefreshCw size={15}/> REMIX IDENTITY</button>
    </div>
  </div>;
}

const signals = [
  {label:"Brand", detail:"A distinctive voice", Icon:Sparkles},
  {label:"Digital", detail:"An experience that connects", Icon:Globe2},
  {label:"Campaigns", detail:"Creative that travels", Icon:Zap},
  {label:"Film", detail:"Stories people feel", Icon:Clapperboard}
];
function BusinessUniverse({active}:{active:boolean}) {
  const [focus,setFocus]=useState(0);
  const [playing,setPlaying]=useState(true);
  useEffect(()=>{if(!active||!playing)return;const id=window.setInterval(()=>setFocus(v=>(v+1)%4),2800);return ()=>clearInterval(id);},[active,playing]);
  return <div className="vvcr-business vvcr-scene">
    <div className="vvcr-business-grid" aria-hidden="true"/>
    <div className="vvcr-scene-top"><span className="vvcr-live"><i/> THE CREATIVE ECOSYSTEM / LIVE</span><span>CONNECTED BY DESIGN</span></div>
    <div className="vvcr-business-head"><span>ONE STRONG STORY.</span><strong>EVERYWHERE<br/><em>IT MATTERS.</em></strong></div>
    <div className="vvcr-business-network" aria-label="Interactive creative network. Select each touchpoint to explore it.">
      <svg viewBox="0 0 640 350" className="vvcr-business-lines" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><path d="M320 175 L100 80 M320 175 L548 86 M320 175 L110 292 M320 175 L535 286"/><path className="vvcr-business-running" d="M320 175 L100 80 M320 175 L548 86 M320 175 L110 292 M320 175 L535 286"/></svg>
      <div className="vvcr-business-core"><span className="vvcr-business-spin"/><span className="vvcr-business-spin second"/><span className="vvcr-business-logo-wrap"><img className="vvcr-business-logo" src={import.meta.env.BASE_URL+"logo-mark.png"} alt="Visual Verse Creations brand mark"/></span></div>
      {signals.map((s,i)=>{const I=s.Icon;return <button type="button" key={s.label} onClick={()=>{setFocus(i);setPlaying(false)}} className={"vvcr-signal vvcr-signal-"+i+(focus===i?" active":"")} aria-pressed={focus===i}><span className="vvcr-signal-icon"><I size={20}/></span><span>{s.label}</span><i/></button>})}
    </div>
    <div className="vvcr-business-footer"><div><small>NOW EXPLORING</small><AnimatePresence mode="wait"><motion.strong key={focus} initial={{opacity:0,x:18}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-18}} transition={{duration:.22}}>{signals[focus].detail}</motion.strong></AnimatePresence></div><button type="button" onClick={()=>setPlaying(v=>!v)}><CircleDot size={15}/> {playing?"PAUSE THE TOUR":"RESUME THE TOUR"}</button></div>
  </div>;
}

const buildModes = ["IDEA", "PROTOTYPE", "LAUNCH"] as const;
function CreatorsUniverse({active}:{active:boolean}) {
  const [screen,setScreen]=useState(0);
  const [saved,setSaved]=useState(false);
  useEffect(()=>{if(!active)return;const id=window.setInterval(()=>setScreen(v=>(v+1)%3),5000);return ()=>clearInterval(id);},[active]);
  return <div className="vvcr-creators vvcr-scene">
    <div className="vvcr-scene-top"><span className="vvcr-live"><i/> THE IDEA PLAYGROUND / LIVE</span><span>DRAG IDEAS INTO REALITY <ArrowUpRight size={14} aria-hidden="true"/></span></div>
    <div className="vvcr-creators-grid" aria-hidden="true"/>
    <div className="vvcr-creators-word" aria-hidden="true">WHAT<br/>IF?</div>
    <div className="vvcr-creators-scribble" aria-hidden="true"><ArrowUpRight size={34} strokeWidth={1.4}/></div>
    <div className="vvcr-creators-sticker vvcr-creators-sticker-one"><Sparkles size={14}/> MAKE SOMETHING NEW</div>
    <div className="vvcr-creators-sticker vvcr-creators-sticker-two">IDEA <ArrowUpRight size={14} aria-hidden="true"/> INTERNET <Rocket size={15}/></div>
    <div className="vvcr-creators-phone">
      <div className="vvcr-creators-phone-top"><span><svg width="2.6em" height="1em" viewBox="0 0 36 12" fill="currentColor" aria-hidden="true" style={{display:"inline-block",verticalAlign:"middle"}}><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="30" cy="6" r="3"/></svg></span><span>VISUAL VERSE / LAB</span><span><svg width="2.6em" height="1em" viewBox="0 0 36 12" fill="currentColor" aria-hidden="true" style={{display:"inline-block",verticalAlign:"middle"}}><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="30" cy="6" r="3"/></svg></span></div>
      <AnimatePresence mode="wait"><motion.div key={screen} className="vvcr-creators-screen" initial={{opacity:0,y:30,scale:.91}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-23,scale:.95}} transition={{duration:.42,ease:[.16,1,.3,1]}}>
        {screen===0?<><div className="vvcr-phone-tag"><Sparkles size={13} aria-hidden="true"/> YOUR NEXT BIG IDEA</div><h3>Make it<br/><em>happen.</em></h3><div className="vvcr-phone-doodle"><span/><span/><span/><i><Sparkles size={17} aria-hidden="true"/></i></div><p>Every great thing starts somewhere.</p><button type="button" onClick={()=>setScreen(1)}>START BUILDING <ArrowUpRight size={13}/></button></>:
        screen===1?<><div className="vvcr-phone-tag"><CircleDot size={13} aria-hidden="true"/> WORK IN PROGRESS</div><h3>Watch it<br/><em>come alive.</em></h3><div className="vvcr-phone-wireframe"><div/><section><span/><span/><span/></section><small/><small/></div><p>Shapes, screens and a little magic.</p><button type="button" onClick={()=>setScreen(2)}>PREVIEW THE IDEA <ArrowUpRight size={13}/></button></>:
        <><div className="vvcr-phone-tag"><ArrowUpRight size={13} aria-hidden="true"/> READY FOR THE WORLD</div><h3>It’s<br/><em>alive!</em></h3><div className="vvcr-phone-success"><Rocket size={37}/><div className="vvcr-phone-success-orbit"/></div><p>{saved?"Saved to your inspiration board.":"This is what possible looks like."}</p><button type="button" onClick={()=>setSaved(v=>!v)}><Heart size={13} fill={saved?"currentColor":"none"}/> {saved?"SAVED TO YOUR BOARD":"SAVE THIS IDEA"}</button></>}
      </motion.div></AnimatePresence>
      <div className="vvcr-creators-home-indicator"/>
    </div>
    <div className="vvcr-creators-toolbar" role="group" aria-label="Prototype journey">{buildModes.map((m,i)=><button key={m} type="button" className={i===screen?"active":""} aria-pressed={i===screen} onClick={()=>setScreen(i)}><span>{String(i+1).padStart(2,"0")}</span>{m}</button>)}</div>
  </div>;
}

const memories=[
  { title:"THE BIG DAY.", sub:"The joy you could feel.", tone:"gold" },
  { title:"WE WERE HERE.", sub:"The people who made it.", tone:"peach" },
  { title:"WHAT A NIGHT.", sub:"The moments that stay.", tone:"indigo" },
  { title:"FOREVER YOURS.", sub:"Made to remember.", tone:"mint" }
];
function EventUniverse({active}:{active:boolean}) {
  const [scene,setScene]=useState(0);
  const [captured,setCaptured]=useState<number[]>([]);
  const [flash,setFlash]=useState(false);
  const [play,setPlay]=useState(true);
  useEffect(()=>{if(!active||!play)return;const id=window.setInterval(()=>setScene(v=>(v+1)%memories.length),4100);return ()=>clearInterval(id);},[active,play]);
  const capture=()=>{setFlash(true);setCaptured(list=>[scene,...list].slice(0,3));window.setTimeout(()=>setFlash(false),360);};
  const m=memories[scene];
  return <div className={"vvcr-events vvcr-scene vvcr-events-"+m.tone}>
    <div className="vvcr-scene-top"><span className="vvcr-live"><i/> ROLL CAMERA / LIVE</span><span>REC <span className="vvcr-rec-dot"><svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor" aria-hidden="true" style={{display:"inline-block",verticalAlign:"middle"}}><circle cx="4" cy="4" r="3"/></svg></span> 00:0{scene+1}:28</span></div>
    <div className="vvcr-events-lights" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/></div>
    <div className="vvcr-event-film">
      <div className="vvcr-event-film-inner">
        <div className="vvcr-event-curtain" aria-hidden="true"/><div className="vvcr-event-sun" aria-hidden="true"/>
        <div className="vvcr-event-person vvcr-event-person-a" aria-hidden="true"><i/><b/></div><div className="vvcr-event-person vvcr-event-person-b" aria-hidden="true"><i/><b/></div><div className="vvcr-event-person vvcr-event-person-c" aria-hidden="true"><i/><b/></div>
        <div className="vvcr-event-viewfinder"><i/><i/><i/><i/></div>
        <div className="vvcr-event-caption"><AnimatePresence mode="wait"><motion.div key={scene} initial={{opacity:0,y:25}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-15}} transition={{duration:.45}}><small>A VISUAL VERSE MEMORY / 0{scene+1}</small><h3>{m.title}</h3><p>{m.sub}</p></motion.div></AnimatePresence></div>
        {flash&&<div className="vvcr-event-flash" aria-hidden="true"/>}
      </div>
    </div>
    <div className="vvcr-event-filmstrip">{memories.map((v,i)=><button type="button" aria-label={"Show scene "+(i+1)} aria-pressed={scene===i} key={v.title} onClick={()=>{setScene(i);setPlay(false)}} className={"vvcr-event-thumb vvcr-event-thumb-"+v.tone+(scene===i?" active":"")}><span>0{i+1}</span></button>)}</div>
    <div className="vvcr-event-controls"><div className="vvcr-event-control-label"><Film size={17}/><span>{captured.length?captured.length+" MOMENT"+(captured.length>1?"S":"")+" CAPTURED":"EVERY FRAME TELLS A STORY"}</span></div><button type="button" className="vvcr-event-play" onClick={()=>setPlay(v=>!v)} aria-label={play?"Pause scene rotation":"Resume scene rotation"}><Play size={15} fill={play?"currentColor":"none"}/>{play?"AUTO SCENES":"PAUSED"}</button><button type="button" className="vvcr-shutter" onClick={capture} aria-label="Capture this moment"><Aperture size={21}/> CAPTURE MOMENT</button></div>
    {captured.length>0&&<div className="vvcr-event-memories" aria-label="Your captured moments">{captured.map((s,i)=><motion.div key={i+"-"+s} initial={{y:-45,opacity:0,rotate:-25}} animate={{y:0,opacity:1,rotate:i===0?8:i%2?-9:4}} transition={{type:"spring",stiffness:210,damping:16}} className={"vvcr-memory vvcr-memory-"+memories[s].tone}><span><Sparkles size={13} aria-hidden="true"/></span><small>{memories[s].title}</small></motion.div>)}</div>}
  </div>;
}

export function VisualVerseAudiences(){
  const reduced=useReducedMotion();
  const [selected,setSelected]=useState<Kind>("brands");
  const [visible,setVisible]=useState(false);
  const [pageActive,setPageActive]=useState(()=>!document.hidden);
  const [autoPlay,setAutoPlay]=useState(true);
  const [cycle,setCycle]=useState(0);
  const sectionRef=useRef<HTMLDivElement>(null);

  useEffect(()=>{
    const el=sectionRef.current;
    if(!el)return;
    const observer=new IntersectionObserver(entries=>setVisible(Boolean(entries[0]?.isIntersecting)),{rootMargin:"80px",threshold:.02});
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const handleVisibility=()=>setPageActive(!document.hidden);
    document.addEventListener("visibilitychange",handleVisibility);
    return ()=>document.removeEventListener("visibilitychange",handleVisibility);
  },[]);
  // The stage remains interactive throughout: hovering does not stop the rotation.
  // Pausing, leaving the viewport, or switching browser tabs also pauses the timer.
  useEffect(()=>{
    if(!visible||!pageActive||!autoPlay||reduced)return;
    const timer=window.setTimeout(()=>{
      setSelected(current=>categories[(categories.findIndex(item=>item.kind===current)+1)%categories.length].kind);
      setCycle(current=>current+1);
    },AUDIENCE_ROTATION_MS);
    return ()=>window.clearTimeout(timer);
  },[selected,cycle,visible,pageActive,autoPlay,reduced]);
  const chooseAudience=(kind:Kind)=>{
    setSelected(kind);
    setCycle(current=>current+1); // Reset the progress bar even when selecting the current tab.
  };
  
  const rotationRunning=autoPlay&&visible&&pageActive&&!reduced;
  const stageActive=visible&&pageActive&&!reduced;
  return <div className="vvcr-root" ref={sectionRef}>
    <div className="vvcr-intro"><span className="vv-label"><span className="vvcr-intro-spark"><Sparkles size={17} aria-hidden="true"/></span> THE PEOPLE WE CREATE WITH</span><h2 className="vvcr-title">Every story<br/>has its <br className="vv-break-narrow"/><em>people.</em></h2><p>Different ambitions. Different worlds. One creative obsession: making your story impossible to ignore.</p><div className="vvcr-small-instruction"><MousePointerClick size={15}/> Pick a world, or watch them come alive.</div></div>
    <div className="vvcr-experience">
      <div className="vvcr-selector" role="group" aria-label="Explore four creative audiences; switches automatically every 11 seconds">{categories.map(({kind,title,line,Icon})=><button key={kind} type="button" className={"vvcr-category"+(selected===kind?" active":"")} onClick={()=>chooseAudience(kind)} aria-pressed={selected===kind}><span className="vvcr-category-icon"><Icon size={20} strokeWidth={1.6}/></span><span className="vvcr-category-text"><strong>{title}</strong><small>{line}</small></span><span className="vvcr-category-arrow"><ArrowUpRight size={18}/></span>{selected===kind&&<span className="vvcr-category-progress-track" aria-hidden="true">{rotationRunning&&<motion.span key={kind+"-"+cycle} className="vvcr-category-progress-fill" initial={{scaleX:0}} animate={{scaleX:1}} transition={{duration:AUDIENCE_ROTATION_MS/1000,ease:"linear"}}/>}</span>}</button>)}</div>
      <div className="vvcr-stage-wrap"><div className="vvcr-stage-caption"><span>VISUAL VERSE / CREATIVE UNIVERSES</span><span>EXPLORE THE WORLDS <span className="vvcr-caption-arrow"><ArrowUpRight size={15} aria-hidden="true"/></span></span></div><AnimatePresence mode="wait">
        <motion.div key={selected} className="vvcr-transition" initial={reduced?false:{opacity:0,y:20,scale:.97}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-17,scale:1.015}} transition={{duration:reduced?0:.44,ease:[.22,1,.36,1]}} onPointerMove={e=>{if(e.pointerType!=="mouse")return;const b=e.currentTarget.getBoundingClientRect();e.currentTarget.style.setProperty("--vvcr-x",String((e.clientX-b.left)/b.width-.5));e.currentTarget.style.setProperty("--vvcr-y",String((e.clientY-b.top)/b.height-.5));}}>
          {selected==="brands"?<BrandUniverse active={stageActive}/>:selected==="business"?<BusinessUniverse active={stageActive}/>:selected==="creators"?<CreatorsUniverse active={stageActive}/>:<EventUniverse active={stageActive}/>}
        </motion.div>
      </AnimatePresence><div className="vvcr-stage-bottom"><span><span className="vvcr-bottom-dot"/> FOUR WORLDS. ENDLESS POSSIBILITIES.</span><button type="button" className="vvcr-autoplay-toggle" onClick={()=>{setAutoPlay(value=>!value);setCycle(value=>value+1);}} aria-label={autoPlay?"Pause automatic audience switching":"Resume automatic audience switching"} aria-pressed={autoPlay}>{autoPlay?<Pause size={12}/>:<Play size={12}/>} {autoPlay?"AUTO ROTATE ON":"AUTO ROTATE PAUSED"}</button><a href="/who-we-serve.html#industries">MEET THE PEOPLE WE CREATE WITH <ArrowUpRight size={15}/></a></div></div>
    </div>
  </div>
}
