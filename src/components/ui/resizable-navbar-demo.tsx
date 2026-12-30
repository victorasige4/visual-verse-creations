import { SERVICE_CATALOG, type PublicServiceId } from "../../data/services";
import { VisualVerseActionContent } from "../VisualVerseAction";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight, ChevronDown, Camera, Clapperboard, Palette,
  PenTool, MonitorSmartphone, Share2, Rocket, UsersRound,
  Building2, CalendarDays, Sparkles, House, Orbit, Shapes, GalleryHorizontalEnd, Send, X
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Navbar, NavBody } from "./resizable-navbar";

type MenuName = "services" | "audiences";
type MenuEntry = {name:string;details:string;href:string;Icon:LucideIcon};

const serviceMenu:Record<PublicServiceId,{details:string;Icon:LucideIcon}> = {
  "graphic-design": { details:"Campaigns · Digital · Print", Icon:PenTool },
  "photography": { details:"Portraits · Events · Product", Icon:Camera },
  "web-ui-ux": { details:"Websites · Apps · Interfaces", Icon:MonitorSmartphone },
  "videography": { details:"Brand films · Motion · Stories", Icon:Clapperboard },
  "branding": { details:"Identity · Direction · Strategy", Icon:Palette },
  "social-media": { details:"Content · Campaigns · Growth", Icon:Share2 },
};
const services:MenuEntry[] = SERVICE_CATALOG.map(({id,name})=>({name,href:"/services.html?service="+id,...serviceMenu[id]}));
const audiences:MenuEntry[] = [
  {name:"Growing brands",details:"From a first impression to a clear identity",href:"/who-we-serve.html#explore",Icon:Rocket},
  {name:"Businesses & teams",details:"Communication that feels joined up",href:"/who-we-serve.html#explore",Icon:Building2},
  {name:"Creators & founders",details:"From your big idea to a confident launch",href:"/who-we-serve.html#explore",Icon:UsersRound},
  {name:"People & events",details:"The moments and stories worth keeping",href:"/who-we-serve.html#explore",Icon:CalendarDays},
];
const dockItems = [
  {key:"home", name:"Home", href:"/#top", Icon:House},
  {key:"about", name:"About", href:"/about.html", Icon:Orbit},
  {key:"services", name:"Services", href:"/services.html", Icon:Shapes},
  {key:"audiences", name:"Who We Serve", href:"/who-we-serve.html", Icon:UsersRound},
  {key:"projects", name:"Projects", href:"/projects.html", Icon:GalleryHorizontalEnd},
  {key:"contact", name:"Contact", href:"/contact.html", Icon:Send},
] as const;

function MobileDock({page}:{page:string}) {
  const [panel,setPanel] = useState<MenuName|null>(null);
  const dock = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const selected = dockItems.findIndex(item=>item.key===(panel ?? page));
  const current = panel && dockItems.find(item=>item.key===panel);
  const dismiss = () => {
    dock.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus({preventScroll:true});
    setPanel(null);
  };
  useEffect(()=>{
    if (!panel) return;
    close.current?.focus({preventScroll:true});
    const escape = (e:KeyboardEvent) => { if(e.key==="Escape") dismiss(); };
    document.addEventListener("keydown",escape);
    return ()=>document.removeEventListener("keydown",escape);
  },[panel]);

  return <nav ref={dock} className="vv-pocket" aria-label="Main navigation"
    onBlur={e=>{if(e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))setPanel(null);}}>
    {current && <>
      <div className="vv-pocket-shade" aria-hidden="true" onClick={dismiss}/>
      <section className="vv-pocket-panel" id="vv-pocket-panel" aria-label={current.name} key={panel}>
        <header><div><small>VISUAL VERSE</small><h2>{current.name}</h2></div>
          <button type="button" ref={close} aria-label="Close navigation panel" onClick={dismiss}><X size={20}/></button>
        </header>
        <div className="vv-pocket-options">
          {(panel==="services"?services:audiences).map(({name,href,Icon,details})=>
            <a key={name} href={href} onClick={()=>setPanel(null)}>
              <Icon size={19} aria-hidden="true"/>
              <span><strong>{name}</strong><small>{details}</small></span>
              <ArrowUpRight size={16} aria-hidden="true"/>
            </a>)}
        </div>
        <a className="vv-pocket-all" href={current.href} onClick={()=>setPanel(null)}>
          {panel==="services"?"Explore all services":"Explore who we serve"} <ArrowUpRight size={17}/>
        </a>
      </section>
    </>}
    <div className="vv-pocket-bar">
      <span className="vv-pocket-glow" aria-hidden="true" style={{transform:`translateX(${100*Math.max(0,selected)}%)`,opacity:selected<0?0:1}}/>
      {dockItems.map(({key,name,href,Icon},i)=>{
        const content=<><Icon size={20} strokeWidth={1.8} aria-hidden="true"/><span>{name}</span></>;
        const props = {className:"vv-pocket-item"+(selected===i?" is-lit":""),"aria-current":page===key?"page" as const:undefined};
        return key==="services"||key==="audiences"
          ? <button key={key} type="button" {...props} aria-expanded={panel===key} aria-controls={panel===key?"vv-pocket-panel":undefined}
              onClick={()=>setPanel(panel===key?null:key)}>{content}</button>
          : <a key={key} href={href} {...props} onClick={()=>setPanel(null)}>{content}</a>;
      })}
    </div>
  </nav>;
}
function currentPage():string {
  if(typeof window==="undefined")return "home";
  const p=window.location.pathname;
  if(p.includes("about"))return "about";
  if(p.includes("services"))return "services";
  if(p.includes("who-we-serve"))return "audiences";
  if(p.includes("projects")||p.includes("portfolio"))return "projects";
  if(p.includes("contact"))return "contact";
  if(p.includes("request-quote"))return "quote";
  return "home";
}

export function ResizableNavbarDemo() {
  const [compact,setCompact]=useState(()=>typeof window!=="undefined" && window.scrollY>70);
  const [mobile,setMobile]=useState(()=>matchMedia("(max-width: 900px)").matches);
  useEffect(()=>{
    const query=matchMedia("(max-width: 900px)");
    const update=()=>{setMobile(query.matches); setOpen(null);};
    query.addEventListener("change",update);
    return ()=>query.removeEventListener("change",update);
  },[]);
  const [page,setPage]=useState(currentPage);
  const [open,setOpen]=useState<MenuName|null>(null);
  const [preview,setPreview]=useState(0);
  const headerRef=useRef<HTMLDivElement>(null);
  const reduced=useReducedMotion();

  useEffect(()=>{
    document.documentElement.classList.add("vv-react-nav-ready");
    setPage(currentPage());
    let frame=0;
    const measure=()=>{
      frame=0;
      // Hysteresis prevents oscillation when hovering around the threshold.
      setCompact(old=>window.scrollY>(old?49:90));
    };
    const onScroll=()=>{if(!frame)frame=requestAnimationFrame(measure)};
    measure();
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",onScroll,{passive:true});
    return()=>{
      document.documentElement.classList.remove("vv-react-nav-ready");
      if(frame)cancelAnimationFrame(frame);
      window.removeEventListener("scroll",onScroll);
      window.removeEventListener("resize",onScroll);
    };
  },[]);

  useEffect(()=>{
    const dismiss=(event:PointerEvent)=>{
      if(headerRef.current && !headerRef.current.contains(event.target as Node))setOpen(null);
    };
    const esc=(event:KeyboardEvent)=>{if(event.key==="Escape" && open){
      const button=headerRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]');
      if(headerRef.current?.contains(document.activeElement))button?.focus({preventScroll:true});
      setOpen(null);
    }};
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",esc);
    return()=>{document.removeEventListener("pointerdown",dismiss);document.removeEventListener("keydown",esc)};
  },[open]);

  const chooseMenu=(menu:MenuName)=>{
    setPreview(0);
    setOpen(old=>old===menu?null:menu);
  };
  const options=open==="audiences"?audiences:services;
  const picked=options[Math.min(preview,options.length-1)];
  const PickedIcon=picked.Icon;

  const group=(name:MenuName,label:string,href:string)=>(
    <div className={"vv-nav-resize-group"+(open===name?" is-open":"")}
      onPointerEnter={event=>{if(event.pointerType==="mouse"){setPreview(0);setOpen(name)}}}>
      <a aria-current={page===name?"page":undefined} href={href} className={"vv-nav-resize-link"+(page===name?" is-active":"")}>
        {label}
      </a>
      <button type="button"
        className="vv-nav-resize-chevron"
        aria-label={open===name?"Close "+label+" menu":"Open "+label+" menu"}
        aria-expanded={open===name}
        aria-controls="vv-nav-mega"
        onClick={()=>chooseMenu(name)}
        onKeyDown={event=>{
          if(open===name && (event.key==="ArrowDown" || (event.key==="Tab" && !event.shiftKey))){
            const first=headerRef.current?.querySelector<HTMLAnchorElement>("#vv-nav-mega a");
            if(first){event.preventDefault();first.focus();}
          }
        }}>
        <ChevronDown size={14} strokeWidth={2.3} aria-hidden="true"/>
      </button>
    </div>
  );

  return <div ref={headerRef} className="vv-resize-nav-anchor"
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(null)}}
    onPointerLeave={event=>{if(event.pointerType==="mouse" && !event.currentTarget.querySelector("#vv-nav-mega :focus"))setOpen(null)}}>
    <Navbar compact={compact}>
      <NavBody>
        <a className="vv-nav2-logo vv-nav-resize-logo" href="/#top" aria-label="Visual Verse Creations — Home">
          <img src="/brand-wordmark.png" alt="Visual Verse Creations" width={197} height={52}/>
        </a>
        <nav className="vv-nav2-links vv-nav-resize-links" aria-label="Main navigation — all links remain accessible">
          <a aria-current={page==="home"?"page":undefined} className={"vv-nav-resize-link"+(page==="home"?" is-active":"")} href="/#top">Home</a>
          <a aria-current={page==="about"?"page":undefined} className={"vv-nav-resize-link"+(page==="about"?" is-active":"")} href="/about.html">About</a>
          {group("services","Services","/services.html")}
          {group("audiences","Who We Serve","/who-we-serve.html")}
          <a aria-current={page==="projects"?"page":undefined} className={"vv-nav-resize-link"+(page==="projects"?" is-active":"")} href="/projects.html">Projects</a>
          <a aria-current={page==="contact"?"page":undefined} className={"vv-nav-resize-link"+(page==="contact"?" is-active":"")} href="/contact.html">Contact</a>
        </nav>
        <div className="vv-nav2-actions vv-nav-resize-actions">
          <a aria-current={page==="quote"?"page":undefined} href="/request-quote.html" className="vv-nav2-cta vv-nav-resize-cta vv-motion-action vv-action-primary"><VisualVerseActionContent Icon={ArrowUpRight}>Let's talk</VisualVerseActionContent></a>
        </div>
      </NavBody>
      <AnimatePresence>
        {open && <motion.div id="vv-nav-mega" key={open}
          className="vv-nav-resize-mega"
          role="group" aria-label={open==="services"?"Visual Verse services":"Who Visual Verse serves"}
          initial={reduced?false:{opacity:0,y:-14,scale:.98}}
          animate={{opacity:1,y:0,scale:1}}
          exit={{opacity:0,y:-10,scale:.985}}
          transition={{duration:reduced?0:.24,ease:[.22,1,.36,1]}}>
          <div className="vv-nav-resize-mega-heading">
            <div><span>{open==="services"?"WHAT WE DO / 06 CREATIVE DISCIPLINES":"WHO WE CREATE WITH / 04 AUDIENCES"}</span>
              <h2>{open==="services"?"One creative partner. Many ways to create.":"Creative work, made around you."}</h2></div>
            <a href={open==="services"?"/services.html":"/who-we-serve.html"} onClick={()=>setOpen(null)}>
              Explore all <ArrowUpRight size={15} aria-hidden="true"/>
            </a>
          </div>
          <div className="vv-nav-resize-mega-grid">
            <div className="vv-nav-resize-mega-list">
              {options.map((item,i)=>{
                const Icon=item.Icon;
                return <a key={item.name} className={"vv-nav-resize-mega-item"+(preview===i?" is-preview":"")}
                  href={item.href}
                  onPointerEnter={event=>{if(event.pointerType==="mouse")setPreview(i)}}
                  onFocus={()=>setPreview(i)}
                  onClick={()=>setOpen(null)}>
                  <span className="vv-nav-resize-mega-number">{String(i+1).padStart(2,"0")}</span>
                  <span className="vv-nav-resize-mega-item-copy"><strong>{item.name}</strong><small>{item.details}</small></span>
                  <Icon size={18} strokeWidth={1.8}/>
                </a>
              })}
            </div>
            <div className="vv-nav-resize-preview" aria-live="polite">
              <div className="vv-nav-resize-preview-top"><span>VISUAL VERSE / CREATIVE WORKSPACE</span><Sparkles size={17}/></div>
              <AnimatePresence mode="wait" initial={false}>
                <motion.div className="vv-nav-resize-preview-content" key={picked.name}
                  initial={reduced?false:{opacity:0,y:12,rotate:-2}}
                  animate={{opacity:1,y:0,rotate:0}}
                  exit={{opacity:0,y:-9}}
                  transition={{duration:reduced?0:.23}}>
                  <div className="vv-nav-resize-preview-canvas">
                    <div className="vv-nav-resize-preview-orbit"><PickedIcon size={60} strokeWidth={1.1}/></div>
                    <span className="vv-nav-resize-preview-chip vv-chip-one"/><span className="vv-nav-resize-preview-chip vv-chip-two"/>
                    <span className="vv-nav-resize-preview-gridlines"/>
                  </div>
                  <span className="vv-nav-resize-preview-tag">SELECTED / {String(preview+1).padStart(2,"0")}</span>
                  <h3>{picked.name}</h3><p>{picked.details}</p>
                </motion.div>
              </AnimatePresence>
              <span className="vv-nav-resize-preview-bottom">IMAGINE. CREATE. CONNECT. <ArrowUpRight size={14}/></span>
            </div>
          </div>
        </motion.div>}
      </AnimatePresence>
    </Navbar>
    {mobile && <MobileDock page={page}/>}
  </div>;
}

