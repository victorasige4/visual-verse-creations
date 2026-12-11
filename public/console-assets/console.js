import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm";
const SUPABASE_URL="https://jajkrkeaatksmleohzif.supabase.co";
const PUBLISHABLE="sb_publishable_PTHazoDBGgz9Jnjil1SyVQ_XZpvFpsG";
const baseUrl=new URL("./console-preview.html",location.href).href;
let inviteLink=location.hash.includes("type=invite");
let recovering=location.hash.includes("type=recovery");
// Keep console sessions in this tab only. Previous long-lived browser sessions must authenticate again.
const supabase=createClient(SUPABASE_URL,PUBLISHABLE,{auth:{flowType:"implicit",detectSessionInUrl:true,persistSession:true,autoRefreshToken:true,storage:window.sessionStorage,storageKey:"vv-studio-console-session-v2"}});
const $=(id)=>document.getElementById(id);
// Console appearance is local to this browser; no account or auth details are stored.
const THEME_KEY="vv-console-theme";
function applyConsoleTheme(mode,save=true){
  const next=mode==="dark"?"dark":"light";
  document.documentElement.dataset.consoleTheme=next;
  document.querySelectorAll(".console-theme-toggle").forEach(button=>{
    button.setAttribute("aria-pressed",String(next==="dark"));
    button.setAttribute("aria-label",next==="dark"?"Switch to light mode":"Switch to dark mode");
    button.title=next==="dark"?"Switch to light mode":"Switch to dark mode";
  });
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=next==="dark"?"#0b1720":"#003f5c";
  if(save){try{localStorage.setItem(THEME_KEY,next);}catch{}}
  document.dispatchEvent(new Event("vv:console-dock-theme"));
}
document.querySelectorAll(".console-theme-toggle").forEach(button=>{
  button.addEventListener("click",()=>applyConsoleTheme(document.documentElement.dataset.consoleTheme==="dark"?"light":"dark"));
});
applyConsoleTheme(document.documentElement.dataset.consoleTheme,false);

const esc=(value)=>String(value??"").replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const state={user:null,membership:null,view:"overview",taskView:"board",projectView:"portfolio",clients:[],projects:[],tasks:[],documents:[],members:[],requests:[],requestsError:"",requestTarget:null,clientTarget:null};
const nice=(s)=>String(s??"").replaceAll("_"," ").replace(/\b\w/g,(c)=>c.toUpperCase());
const isAdmin=()=>["super_admin","admin"].includes(state.membership?.role);
const canEdit=()=>["super_admin","admin","project_manager"].includes(state.membership?.role);
const canUpload=()=>["super_admin","admin","project_manager","creative"].includes(state.membership?.role);
const findProject=(id)=>state.projects.find((p)=>p.id===id)?.name??"Unassigned project";
const findClient=(id)=>state.clients.find((c)=>c.id===id)?.name??"Private client";
const tag=(value)=>'<span class="badge '+(value==="suspended"?"suspended":"")+'">'+esc(nice(value))+"</span>";
let toastTimer;
function notify(message){const el=$("notice");el.className="notice-toast";el.textContent=message;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,6000);}
// Enforce a seven-minute inactivity limit inside this tab, including page reloads.
const IDLE_LIMIT_MS=7*60*1000;
const IDLE_STAMP_KEY="vv-studio-last-user-activity-v1";
const AUTH_SESSION_KEY="vv-studio-console-session-v2";
let idleTracking=false;
let idleSigningOut=false;
let lastIdleWrite=0;
function readLastActivity(){try{return Number(sessionStorage.getItem(IDLE_STAMP_KEY)||0);}catch{return 0;}}
function writeLastActivity(now=Date.now()){
  if(!idleTracking||now-lastIdleWrite<1000)return;
  lastIdleWrite=now;
  try{sessionStorage.setItem(IDLE_STAMP_KEY,String(now));}catch{}
}
function clearIdleTracking(){idleTracking=false;try{sessionStorage.removeItem(IDLE_STAMP_KEY);}catch{}}
function isPastIdleDeadline(now=Date.now()){
  const last=readLastActivity();
  return !last||!Number.isFinite(last)||now-last>=IDLE_LIMIT_MS||last>now+60000;
}
async function enforceIdleLogout(){
  if(idleSigningOut||!idleTracking)return;
  idleSigningOut=true;
  clearIdleTracking();
  state.user=null;state.membership=null;state.clients=[];state.projects=[];state.tasks=[];state.documents=[];state.members=[];state.requests=[];state.requestsError="";
  $("login-password").value="";
  document.dispatchEvent(new Event("vv:unmount-upload"));
  state.uploadFiles=[];
  $("modal-overlay").hidden=true;
  $("modal-form").innerHTML="";
  showLogin("login");
  notify("Signed out after 7 minutes without activity. Please sign in again.");
  try{await supabase.auth.signOut({scope:"local"});}catch{}
  finally{try{sessionStorage.removeItem(AUTH_SESSION_KEY);}catch{}idleSigningOut=false;}
}
function startIdleTracking(){
  idleTracking=true;
  const last=readLastActivity();
  if(!last){clearIdleTracking();return false;}
  if(isPastIdleDeadline()){void enforceIdleLogout();return false;}
  return true;
}
function recordStudioActivity(){
  if(!idleTracking||$("workspace").hidden||idleSigningOut)return;
  if(isPastIdleDeadline()){void enforceIdleLogout();return;}
  if(document.visibilityState==="visible")writeLastActivity();
}
for(const eventName of ["pointerdown","keydown","touchstart","wheel"]){
  document.addEventListener(eventName,recordStudioActivity,{passive:true,capture:true});
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)recordStudioActivity();});
window.addEventListener("focus",recordStudioActivity);
setInterval(()=>{if(idleTracking&&isPastIdleDeadline())void enforceIdleLogout();},10000);
let completingPasswordSetup=false;
function setAuthLoading(active,label="Preparing your workspace"){const overlay=$("auth-loading-overlay");if(!overlay)return;overlay.hidden=!active;$("auth-loading-label").textContent=label;$("auth-screen").setAttribute("aria-busy",String(active));}
function showLogin(mode="email"){
  $("workspace").hidden=true;$("auth-screen").hidden=false;
  $("setup-email-form").hidden=mode!=="email";
  $("setup-email-sent").hidden=mode!=="sent";
  $("login-form").hidden=mode!=="login";
  $("set-password-form").hidden=mode!=="password";
  $("setup-complete").hidden=mode!=="complete";
  $("mfa-login-form").hidden=mode!=="mfa";
  const headings={email:"Set up your console access.",sent:"Check your email.",login:"Welcome back.",password:"Create your password.",complete:"Password set successfully.",mfa:"One more secure step.","mfa-setup":"STEP 04 / AUTHENTICATOR REQUIRED"};
  const descriptions={
    email:"Enter the email address where you received your invitation.",
    sent:"Open the secure email link to choose and confirm your password.",
    login:"Sign in with your Visual Verse team account.",
    password:"Choose and confirm a strong password to complete your console access.",
    complete:"Your password is saved. You can now sign in securely to your console.",
    mfa:"Enter the six-digit code from your authenticator app.","mfa-setup":"Set up your authenticator before entering the private workspace."
  };
  const steps={email:"STEP 01 / YOUR EMAIL",sent:"CHECK YOUR INBOX",login:"EXISTING TEAM MEMBER",password:"STEP 02 / CREATE PASSWORD",complete:"STEP 03 / SIGN IN",mfa:"VERIFY YOUR IDENTITY","mfa-setup":"STEP 04 / AUTHENTICATOR REQUIRED"};
  $("auth-heading").textContent=headings[mode]??headings.email;
  $("auth-description").textContent=descriptions[mode]??descriptions.email;
  $("auth-step").textContent=steps[mode]??steps.email;
}
// An invitation/recovery token grants only password-setup access, not a normal signed-in session.
// Server-side RLS independently checks the Auth JWT method before returning private data.
function passwordWasEnteredForSession(session){
  try{
    const payload=session?.access_token?.split(".")[1];
    if(!payload)return false;
    const base64=payload.replace(/-/g,"+").replace(/_/g,"/");
    const jwt=JSON.parse(atob(base64.padEnd(Math.ceil(base64.length/4)*4,"=")));
    return Array.isArray(jwt.amr)&&jwt.amr.some(factor=>factor.method==="password");
  }catch{return false;}
}
async function loadSession(){
  setAuthLoading(true,"Preparing your workspace");
  try{
  const {data:{session},error}=await supabase.auth.getSession();
  if(error||!session){showLogin("email");return;}
  const {data:{user},error:identityError}=await supabase.auth.getUser();
  if(identityError||!user){showLogin("email");return;}
  state.user=user;
  // Auth can establish a temporary session when an invitation or recovery email is opened.
  // Require the user to create a password, then sign out and sign in with that password.
  if(inviteLink||recovering||!passwordWasEnteredForSession(session)){
    showLogin("password");
    return;
  }
  const assurance=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if(assurance.error){showLogin();notify(assurance.error.message);return;}
  state.mfaAal=assurance.data?.currentLevel??"aal1";
  const factors=await supabase.auth.mfa.listFactors();
  if(factors.error){showLogin();notify(factors.error.message);return;}
  const verifiedFactor=factors.data?.totp?.find(f=>f.status==="verified");
  if(!verifiedFactor){
    for(const pending of (factors.data?.totp||[]).filter(f=>f.status==="unverified")){
      const removed=await supabase.auth.mfa.unenroll({factorId:pending.id});
      if(removed.error){showLogin();notify("Could not restart authenticator setup. "+removed.error.message);return;}
    }
    const enrollment=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"Visual Verse Console"});
    if(enrollment.error){showLogin();notify("Authenticator setup is required. "+enrollment.error.message);return;}
    state.mfaPending=enrollment.data.id;state.mfaQr=enrollment.data.totp.qr_code;state.mfaSecret=enrollment.data.totp.secret;
    showLogin("mfa-setup");openModal("mfa");return;
  }
  if(assurance.data?.currentLevel==="aal1"&&assurance.data?.nextLevel==="aal2"){
    showLogin("mfa");return;
  }
  const {data:member,error:memberError}=await supabase.from("team_memberships").select("role,status,user_id").eq("user_id",user.id).maybeSingle();
  if(memberError||!member||member.status!=="active"){
    await supabase.auth.signOut();showLogin();
    notify("Your account is not authorized for this workspace. Contact the Visual Verse Console owner.");
    return;
  }
  state.membership=member;
  if(!startIdleTracking()){
    if(!idleSigningOut){await supabase.auth.signOut({scope:"local"});showLogin("login");notify("Please sign in again to open your workspace.");}
    return;
  }
  $("auth-screen").hidden=true;$("workspace").hidden=false;
  $("signed-in-email").textContent=user.email??"";
  $("profile-circle").textContent=(user.email??"VV").slice(0,2).toUpperCase();
  await refresh();
  }finally{setAuthLoading(false);}
}
async function refresh(){
  const [clients,projects,tasks,documents]=await Promise.all([
    supabase.from("clients").select("id,name,email,phone,notes,relationship_status,follow_up_date,follow_up_note,client_source,created_at").order("created_at",{ascending:false}),
    supabase.from("projects").select("id,name,client_id,status,due_date,planned_start_date,project_type,budget,health_status,created_at").order("created_at",{ascending:false}),
    supabase.from("tasks").select("id,title,project_id,status,start_date,due_date,priority,estimated_hours,actual_hours,assigned_to,created_at").order("created_at",{ascending:false}),
    supabase.from("documents").select("id,file_name,storage_path,project_id,client_id,website_request_id,document_category,created_at,size_bytes").order("created_at",{ascending:false}),
  ]);
  for(const [name,result] of [["Clients",clients],["Projects",projects],["Tasks",tasks],["Documents",documents]])if(result.error)notify(name+": "+result.error.message);
  state.clients=clients.data??[];state.projects=projects.data??[];state.tasks=tasks.data??[];state.documents=documents.data??[];
  state.requests=[];state.requestsError="";
  if(isAdmin()){
    const inbox=await supabase.from("website_requests").select("id,created_at,source,channel,name,email,subject,brief,status").order("created_at",{ascending:false}).limit(200);
    if(inbox.error){state.requestsError="Could not load website requests. Please refresh.";notify(state.requestsError);}else state.requests=inbox.data??[];
    const result=await supabase.functions.invoke("studio-team",{body:{action:"members"}});
    state.members=(!result.error&&result.data?.ok)?result.data.members:[];
  }
  render();
}
function heading(kicker,title,description,button=""){return '<div class="page-heading"><div><span class="page-eyebrow">'+esc(kicker)+'</span><h1 class="page-title">'+esc(title)+'</h1><p class="page-copy">'+esc(description)+'</p></div>'+button+'</div>';}
function addButton(label,what){return '<button class="btn primary" type="button" data-create="'+esc(what)+'">'+esc(label)+'</button>';}
function empty(title,copy){return '<div class="empty"><strong>'+esc(title)+'</strong>'+esc(copy)+'</div>';}
function item(title,detail,status){return '<div class="item"><div class="item-main"><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small></div>'+(status?tag(status):"")+'</div>';}
function renderOverview(){
  const now=new Date(),parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Nairobi",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);
  const p=t=>parts.find(x=>x.type===t)?.value??"",todayIso=p("year")+"-"+p("month")+"-"+p("day");
  const today=new Intl.DateTimeFormat("en-KE",{dateStyle:"long",timeZone:"Africa/Nairobi"}).format(now);
  const hour=Number(new Intl.DateTimeFormat("en-GB",{hour:"2-digit",hour12:false,timeZone:"Africa/Nairobi"}).format(now));
  const greeting=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
  const activeClients=state.clients.filter(c=>(c.relationship_status||"active")==="active").length;
  const activeProjects=state.projects.filter(p=>!["delivered","cancelled"].includes(p.status)).length;
  const open=state.tasks.filter(t=>t.status!=="done"),done=state.tasks.length-open.length;
  const overdue=open.filter(t=>t.due_date&&t.due_date<todayIso).length;
  const rate=state.tasks.length?Math.round(done/state.tasks.length*100):0;
  const soon=open.filter(t=>t.due_date).sort((a,b)=>a.due_date.localeCompare(b.due_date)).slice(0,5);
  const reminders=state.clients.filter(c=>c.relationship_status==="active"&&c.follow_up_date).sort((a,b)=>a.follow_up_date.localeCompare(b.follow_up_date)).slice(0,4);
  const actions=isAdmin()?'<button class="hero-action" type="button" data-create="project">+ New project</button><button class="hero-action" type="button" data-create="client">+ Add client</button>':canEdit()?'<button class="hero-action" type="button" data-create="task">+ New task</button>':"";
  return '<section class="vv-dashboard-hero"><div class="vv-dashboard-hero-copy"><span class="eyebrow">VISUAL VERSE / creative workspace</span><h2 id="studio-welcome">'+esc(greeting)+'.<br/><em>Let’s make something matter.</em></h2><p>Your creative headquarters. A clear view of the people, projects and details moving the studio forward.</p><div class="studio-hero-actions">'+actions+'<button class="hero-action" type="button" data-nav="projects">Explore projects</button></div></div><div class="vv-dashboard-orbit" aria-hidden="true"><span class="vv-orbit-ring ring-one"></span><span class="vv-orbit-ring ring-two"></span><span class="vv-orbit-core">VV</span><span class="vv-orbit-chip chip-one">IDEAS</span><span class="vv-orbit-chip chip-two">IN MOTION</span></div><div class="vv-dashboard-date"><span>STUDIO DATE</span><strong>'+esc(today)+'</strong></div></section>'+
  '<div class="vv-dashboard-section-head"><div><span class="page-eyebrow">THE STUDIO AT A GLANCE</span><h3>Workspace pulse</h3></div><span>Live workspace data</span></div>'+
  '<div class="vv-dashboard-kpis"><article class="vv-dashboard-kpi"><span class="vv-kpi-label">Active relationships</span><strong>'+activeClients+'</strong><small>Clients to stay connected with</small><i class="vv-kpi-decoration"></i></article><article class="vv-dashboard-kpi accent"><span class="vv-kpi-label">Projects in motion</span><strong>'+activeProjects+'</strong><small>Across the studio portfolio</small><i class="vv-kpi-decoration"></i></article><article class="vv-dashboard-kpi"><span class="vv-kpi-label">Open tasks</span><strong>'+open.length+'</strong><small>'+(overdue?overdue+" need attention":"Work in the pipeline")+'</small><i class="vv-kpi-decoration"></i></article><article class="vv-dashboard-kpi gold"><span class="vv-kpi-label">Delivery progress</span><strong>'+rate+'%</strong><small>'+done+' of '+state.tasks.length+' tasks completed</small><div class="vv-kpi-progress"><i style="width:'+rate+'%"></i></div></article></div>'+
  (isAdmin()?renderRequests(true):"")+
  '<div class="vv-dashboard-section-head"><div><span class="page-eyebrow">THE BIG PICTURE</span><h3>Studio activity</h3></div><button class="panel-link" type="button" data-nav="reports">Explore reports</button></div>'+renderAnalytics()+
  '<div class="vv-dashboard-lower"><section class="vv-dashboard-feature"><div class="vv-dashboard-feature-head"><div><span class="page-eyebrow">DELIVERY RADAR</span><h3>What needs your attention</h3><p>Upcoming task deadlines, ordered by date.</p></div><button class="panel-link" type="button" data-nav="tasks">View tasks</button></div><div class="vv-dashboard-list">'+(soon.length?soon.map(t=>'<div class="vv-dashboard-list-row"><span class="vv-dashboard-list-mark"></span><div><strong>'+esc(t.title)+'</strong><small>'+esc(findProject(t.project_id))+'</small></div><time>'+esc(t.due_date)+'</time></div>').join(""):empty("Nothing pressing right now","Upcoming work with deadlines appears here."))+'</div></section>'+
  '<section class="vv-dashboard-feature vv-dashboard-follow"><div class="vv-dashboard-feature-head"><div><span class="page-eyebrow">RELATIONSHIP CARE</span><h3>People to reconnect with</h3><p>Keep good relationships moving.</p></div><button class="panel-link" type="button" data-nav="relationships">Open relationships</button></div><div class="vv-dashboard-list">'+(reminders.length?reminders.map(c=>'<div class="vv-dashboard-list-row"><span class="vv-dashboard-client-mark">'+esc((c.name||"C").slice(0,1).toUpperCase())+'</span><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.follow_up_note||"Check in with this client")+'</small></div><time>'+esc(c.follow_up_date)+'</time></div>').join(""):empty("No reach-outs scheduled","Set a follow-up date from the Clients page."))+'</div></section></div>'+
  '<div class="vv-dashboard-section-head"><div><span class="page-eyebrow">IN THE WORKSPACE</span><h3>Latest project movement</h3></div><button class="panel-link" type="button" data-nav="projects">All projects</button></div>'+
  '<div class="vv-dashboard-projects">'+(state.projects.length?state.projects.slice(0,4).map(p=>'<article class="vv-dashboard-project"><span class="vv-project-monogram">'+esc((p.name||"P").slice(0,1).toUpperCase())+'</span><div><strong>'+esc(p.name)+'</strong><small>'+esc(findClient(p.client_id))+'</small></div><span class="vv-os-pill">'+esc(nice(p.status==="planning"?"to do":p.status))+'</span></article>').join(""):empty("A fresh canvas for what comes next","Add a client and project to get started."))+'</div>';
}
function renderClients(){
  const statusLabel={active:"Active",inactive:"Inactive",one_time:"One-time"};
  const followups=state.clients.filter(c=>c.relationship_status==="active"&&c.follow_up_date).sort((a,b)=>a.follow_up_date.localeCompare(b.follow_up_date));
  const cards=state.clients.map(c=>{
    const projects=state.projects.filter(p=>p.client_id===c.id).length;
    return '<article class="vv-client-card"><div class="vv-client-card-head"><span class="vv-client-avatar">'+esc((c.name||"C").trim().slice(0,1).toUpperCase())+'</span><div class="vv-client-identity"><strong>'+esc(c.name)+'</strong><small>'+esc(c.email||"No email added")+' · '+esc(c.phone||"No phone added")+'</small></div><span class="vv-client-project-count">'+projects+' projects</span></div><div class="vv-client-controls">'+(isAdmin()?'<label>Relationship status<select data-client-status="'+esc(c.id)+'">'+["active","inactive","one_time"].map(v=>'<option value="'+v+'" '+((c.relationship_status||"active")===v?"selected":"")+'>'+statusLabel[v]+'</option>').join("")+'</select></label><label>Next reach-out<input type="date" data-client-followup="'+esc(c.id)+'" value="'+esc(c.follow_up_date||"")+'"></label>':'<span class="vv-os-pill">'+statusLabel[c.relationship_status||"active"]+'</span><span>Next reach-out: '+esc(c.follow_up_date||"Not scheduled")+'</span>')+'</div><div class="vv-client-card-foot"><span>'+esc(c.follow_up_note||"Keep the relationship warm.")+'</span>'+(isAdmin()?'<button type="button" class="vv-text-action" data-client-note="'+esc(c.id)+'">Add note</button>':"")+'</div></article>';
  }).join("");
  const reminders=followups.length?followups.map(c=>'<div class="vv-reminder-row"><div class="vv-reminder-date"><strong>'+esc(new Date(c.follow_up_date+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit"}))+'</strong><small>'+esc(new Date(c.follow_up_date+"T12:00:00").toLocaleDateString("en-GB",{month:"short"}))+'</small></div><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.follow_up_note||"Reach out and check in.")+'</small></div><a href="'+(c.email?'mailto:'+esc(c.email):'tel:'+esc(c.phone||''))+'" class="vv-text-action">Reach out</a></div>').join(""):empty("No reach-outs scheduled","Set a next contact date on an active client to build your follow-up list.");
  return heading("THE PEOPLE BEHIND THE WORK","Clients","A clear view of who the studio serves, who needs attention and when to reconnect.",isAdmin()?addButton("Add client","client"):"")+'<div class="vv-client-summary"><article><span>Active clients</span><strong>'+state.clients.filter(c=>(c.relationship_status||"active")==="active").length+'</strong></article><article><span>Inactive</span><strong>'+state.clients.filter(c=>c.relationship_status==="inactive").length+'</strong></article><article><span>One-time</span><strong>'+state.clients.filter(c=>c.relationship_status==="one_time").length+'</strong></article><article><span>Follow-ups due</span><strong>'+followups.filter(c=>c.follow_up_date<=new Date().toISOString().slice(0,10)).length+'</strong></article></div><section class="vv-client-followups"><div class="vv-section-title"><div><span class="page-eyebrow">STAY IN TOUCH</span><h3>Reach-out reminders</h3><p>Plan the next conversation, then open an email or call directly.</p></div><span class="vv-reminder-count">'+followups.length+' scheduled</span></div>'+reminders+'</section><div class="vv-section-title vv-client-list-title"><div><span class="page-eyebrow">YOUR CLIENT BOOK</span><h3>Every relationship</h3><p>Update client status or set the next follow-up date from each card.</p></div></div><div class="vv-client-grid">'+(cards||empty("No clients yet","Add your first client to begin building the studio relationship book."))+'</div>';
}
function renderRequests(compact=false){
  const pending=state.requests.filter(r=>r.status==="new").length;
  const rows=compact?state.requests.filter(r=>r.status==="new").slice(0,4):state.requests;
  const refreshButton='<button class="panel-link" type="button" data-refresh-requests>Refresh requests</button>';
  return '<section class="panel vv-request-panel"><div class="panel-head"><div><span class="page-eyebrow">INBOUND ENQUIRIES</span><h3>Website requests · '+pending+' new</h3></div><div class="page-actions">'+(compact?'<button class="panel-link" type="button" data-nav="projects">View inbox</button>':"")+refreshButton+'</div></div><p class="panel-subtitle">Contact and Let’s Talk enquiries. These are leads, not confirmed projects.</p>'+(state.requestsError?empty("Inbox unavailable",state.requestsError):rows.length?rows.map(r=>'<details class="vv-request-item"><summary><strong>'+esc(r.subject)+'</strong><span>'+esc(r.name)+'</span>'+tag(r.status)+'</summary><div class="vv-request-detail"><p class="page-copy">'+esc(r.source==="quote"?"Let’s Talk / Quote":"Contact")+' · '+esc(nice(r.channel))+' · '+esc(new Date(r.created_at).toLocaleString("en-KE",{timeZone:"Africa/Nairobi"}))+' · VV-'+esc(r.id.slice(0,8).toUpperCase())+'</p><p class="page-copy">Reply to: '+esc(r.email)+'</p><pre>'+esc(r.brief)+'</pre><div class="page-actions"><button class="btn secondary" type="button" data-request-id="'+esc(r.id)+'" data-request-status="reviewed">Mark reviewed</button><button class="btn secondary" type="button" data-request-id="'+esc(r.id)+'" data-request-status="closed">Close request</button><button class="btn minimal" type="button" data-request-id="'+esc(r.id)+'" data-request-status="new">Reopen</button><a class="btn secondary" href="mailto:'+esc(encodeURIComponent(r.email))+'?subject='+esc(encodeURIComponent("Re: "+r.subject))+'">Reply by email</a></div></div></details>').join(""):empty("No "+(compact?"new ":"")+"website requests","New enquiries submitted through the website will appear here."))+'</section>';
}
function pieCard(title,subtitle,segments){
  const total=segments.reduce((n,x)=>n+x.value,0);
  let cursor=0;
  const stops=segments.map(x=>{
    const from=cursor,span=total?x.value/total*100:0;
    cursor+=span;
    const gap=Math.min(.42,span*.16);
    return x.color+" "+from+"% "+Math.max(from,cursor-gap)+"%, transparent "+Math.max(from,cursor-gap)+"% "+cursor+"%";
  });
  return '<section class="panel vv-chart-panel"><div class="panel-head"><h3>'+esc(title)+'</h3><span class="vv-chart-total">'+total+' <small>IN TOTAL</small></span></div><p class="panel-subtitle">'+esc(subtitle)+'</p><div class="vv-pie-layout"><div class="vv-pie-wrap"><div class="vv-pie" role="img" aria-label="'+esc(title)+': '+segments.map(x=>x.label+" "+x.value).join(", ")+'" style="--pie-stops:'+(total?stops.join(","):"#e5efed 0% 100%")+'"><div class="vv-pie-hole"><strong>'+total+'</strong><small>ITEMS</small></div></div><span class="vv-pie-orbit vv-pie-orbit-one"></span><span class="vv-pie-orbit vv-pie-orbit-two"></span></div><div class="vv-pie-legend">'+segments.map(x=>'<div class="vv-legend-row"><i style="--legend-color:'+x.color+'"></i><span>'+esc(x.label)+'</span><strong>'+x.value+'<small>'+(total?Math.round(x.value/total*100):0)+'%</small></strong></div>').join("")+'</div></div></section>';
}
function renderAnalytics(){
  const projectStates=[["To Do","planning","#4f83f1"],["In Progress","in_progress","#19b9a5"],["In Review","in_review","#f0a34a"],["Delivered","delivered","#8a6de0"],["On Hold","on_hold","#6e9db1"],["Cancelled","cancelled","#d77c86"]].map(([label,key,color])=>({label,value:state.projects.filter(p=>p.status===key).length,color}));
  const taskStates=[["To Do","todo","#6e9db1"],["In Progress","in_progress","#19b9a5"],["In Review","in_review","#f0a34a"],["Delivered","done","#8a6de0"]].map(([label,key,color])=>({label,value:state.tasks.filter(t=>t.status===key).length,color}));
  return '<div class="vv-analytics-grid">'+pieCard("Project portfolio","A live breakdown of every project status.",projectStates)+pieCard("Task health","Where the studio’s work currently stands.",taskStates)+'</div>';
}
const projectStages=[["planning","To Do"],["in_progress","In Progress"],["in_review","In Review"],["delivered","Delivered"],["on_hold","On Hold"],["cancelled","Cancelled"]];
const taskStages=[["todo","To do"],["in_progress","In progress"],["in_review","In review"],["done","Done"]];
function viewTabs(kind,current,items){
  return '<div class="vv-view-tabs" role="group" aria-label="'+kind+' views">'+items.map(([id,label])=>'<button type="button" data-'+kind+'-view="'+id+'" class="'+(current===id?"active":"")+'" aria-pressed="'+(current===id)+'">'+label+'</button>').join("")+'</div>';
}
function dateValue(value,fallback){const d=value?new Date(value):new Date(fallback);return Number.isNaN(d.getTime())?new Date(fallback):d;}
function shortDate(d){return new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short"}).format(d);}
function renderGantt(rows,kind){
  const today=new Date();today.setHours(0,0,0,0);
  const start=new Date(today);start.setDate(start.getDate()-14);
  const finish=new Date(today);finish.setDate(finish.getDate()+70);
  const span=finish-start;
  const ticks=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i*14);return d;});
  const bars=rows.map(row=>{
    const created=dateValue(kind==="project"?row.planned_start_date:row.start_date,row.created_at||start),due=row.due_date?dateValue(row.due_date,created):new Date(created.getTime()+(kind==="project"?14:4)*86400000);
    const left=Math.max(0,Math.min(100,(created-start)/span*100));
    const right=Math.max(left+2,Math.min(100,(due-start)/span*100));
    const related=kind==="project"?state.tasks.filter(t=>t.project_id===row.id):[];
    const done=related.filter(t=>t.status==="done").length;
    const progress=related.length?Math.round(done/related.length*100):(row.status==="delivered"||row.status==="done"?100:0);
    return '<div class="vv-gantt-row"><div class="vv-gantt-label"><strong>'+esc(kind==="project"?row.name:row.title)+'</strong><small>'+esc(kind==="project"?findClient(row.client_id):findProject(row.project_id))+'</small></div><div class="vv-gantt-track"><div class="vv-gantt-bar '+(kind==="task"?"task-bar":"")+'" style="--bar-left:'+left+'%;--bar-width:'+(right-left)+'%;--bar-progress:'+progress+'%" title="'+progress+'% complete"><span></span></div><i class="vv-gantt-today" style="--today-pos:'+Math.max(0,Math.min(100,(today-start)/span*100))+'%"></i></div><div class="vv-gantt-date">'+(row.due_date?esc(shortDate(dateValue(row.due_date,today))):"No due date")+'</div></div>';
  }).join("");
  return '<div class="vv-gantt-wrap"><div class="vv-gantt-axis"><div>WORK ITEM</div><div class="vv-gantt-ticks">'+ticks.map(d=>'<span>'+esc(shortDate(d))+'</span>').join("")+'</div><div>DUE</div></div>'+(rows.length?bars:empty("No scheduled work yet.","Add projects or task deadlines to build your timeline."))+'</div>';
}
function renderProjectBoard(){
  return '<div class="vv-board-guide"><span class="vv-guide-number">01</span><div><strong>Move a project through its delivery journey</strong><p>Drag a project card into another stage, or use its status menu. Cards are stacked vertically in six stages, arranged from left to right.</p></div></div><div class="vv-kanban-scroll"><div class="vv-kanban vv-project-kanban">'+projectStages.map(([key,label])=>{
    const rows=state.projects.filter(p=>p.status===key);
    return '<section class="vv-kanban-column vv-project-column" data-drop-project-status="'+key+'"><header><span>'+label+'</span><b>'+rows.length+'</b></header><div class="vv-kanban-cards">'+(rows.length?rows.map(p=>'<article class="vv-kanban-card vv-project-card" draggable="'+isAdmin()+'" data-drag-project="'+esc(p.id)+'"><strong>'+esc(p.name)+'</strong><small>'+esc(findClient(p.client_id))+'</small><div class="vv-kanban-card-foot"><span>'+esc(p.project_type||"Creative project")+'</span><span>'+(p.due_date?esc(shortDate(dateValue(p.due_date,new Date()))):"No deadline")+'</span></div>'+(isAdmin()?'<label class="vv-task-move-label">Project status<select data-project-status="'+esc(p.id)+'">'+projectStages.map(([v,l])=>'<option value="'+v+'" '+(v===key?"selected":"")+'>'+l+'</option>').join("")+'</select></label><label class="vv-task-move-label">Deadline<input type="date" data-project-due="'+esc(p.id)+'" value="'+esc(p.due_date||"")+'"></label>':"")+'</article>').join(""):'<div class="vv-kanban-empty">Drop a project here</div>')+'</div></section>';
  }).join("")+'</div></div>';
}
function renderProjects(){
  const tabs=viewTabs("project",state.projectView,[["portfolio","Project overview"],["timeline","Gantt timeline"],["board","Kanban board"]]);
  let content="";
  if(state.projectView==="board")content=renderProjectBoard();
  else if(state.projectView==="timeline")content='<section class="panel vv-gantt-panel"><div class="panel-head"><div><h3>Project schedule</h3><p class="panel-subtitle">A Gantt chart maps the planned start and target deadline. If no start date has been set, the project creation date is used as a reference. The filled bar shows progress from completed tasks.</p></div><span class="vv-chart-total">'+state.projects.length+' PROJECTS</span></div><div class="vv-chart-key"><span><i class="vv-key-plan"></i> Scheduled work</span><span><i class="vv-key-progress"></i> Completed task progress</span><span><i class="vv-key-today"></i> Today</span></div>'+renderGantt(state.projects,"project")+'</section>';
  else content='<section class="vv-portfolio-intro"><div><span class="page-eyebrow">PROJECT REGISTER</span><h3>All studio projects</h3><p>This is the master list. Use it to scan client, current stage and deadline. Switch to Gantt to understand timing or Kanban to move work between stages.</p></div><div class="vv-portfolio-stats"><strong>'+state.projects.length+'</strong><span>projects in view</span></div></section><div class="vv-project-register">'+(state.projects.length?state.projects.map(p=>'<article class="vv-project-register-row"><div class="vv-project-register-main"><span class="vv-project-monogram">'+esc((p.name||"P").slice(0,1).toUpperCase())+'</span><div><strong>'+esc(p.name)+'</strong><small>'+esc(findClient(p.client_id))+' · '+esc(p.project_type||"Creative project")+'</small></div></div>'+(isAdmin()?'<label>Stage<select data-project-status="'+esc(p.id)+'">'+projectStages.map(([v,l])=>'<option value="'+v+'" '+(v===p.status?"selected":"")+'>'+l+'</option>').join("")+'</select></label><label>Deadline<input type="date" data-project-due="'+esc(p.id)+'" value="'+esc(p.due_date||"")+'"></label>':'<span>'+esc(nice(p.status))+'</span><span>'+esc(p.due_date||"No deadline")+'</span>')+'</article>').join(""):empty("No projects yet","Create your first project to see it in the register."))+'</div>';
  return heading("THE WORK IN MOTION","Projects","One clear project workspace: understand the register, timeline and delivery stages.",isAdmin()?'<div class="page-actions">'+addButton("New project","project")+addButton("Assign teammate","assign")+"</div>":"")+tabs+'<div class="vv-view-explainer">'+(state.projectView==="portfolio"?"Project overview · Your master register of every project and its current delivery stage.":state.projectView==="timeline"?"Gantt timeline · See when work is planned to start, how long it runs and when it is due.":"Kanban board · Move project cards from left to right as work progresses.")+'</div>'+content;
}
function renderTaskBoard(){
  return '<div class="vv-kanban-scroll"><div class="vv-kanban">'+taskStages.map(([key,label])=>{
    const rows=state.tasks.filter(t=>t.status===key);
    return '<section class="vv-kanban-column" data-drop-status="'+key+'"><header><span>'+label+'</span><b>'+rows.length+'</b></header><div class="vv-kanban-cards">'+(rows.length?rows.map(t=>'<article class="vv-kanban-card" draggable="'+canEdit()+'" data-drag-task="'+esc(t.id)+'"><div class="vv-kanban-card-top"><span class="vv-task-dot '+key+'"></span><small>'+esc(findProject(t.project_id))+'</small></div><strong>'+esc(t.title)+'</strong>'+(canEdit()?'<label class="vv-task-move-label">Deadline<input type="date" data-task-due="'+esc(t.id)+'" value="'+esc(t.due_date||"")+'"></label><label class="vv-task-move-label">Move to<select data-task-status="'+esc(t.id)+'" aria-label="Change status for '+esc(t.title)+'">'+taskStages.map(([v,l])=>'<option value="'+v+'" '+(v===key?"selected":"")+'>'+l+'</option>').join("")+'</select></label>':(t.due_date?'<small class="vv-kanban-due">Due '+esc(shortDate(dateValue(t.due_date,new Date())))+'</small>':""))+'</article>').join(""):'<div class="vv-kanban-empty">Drop tasks here</div>')+'</div></section>';
  }).join("")+'</div></div>';
}
function renderTasks(){
  const tabs=viewTabs("task",state.taskView,[["board","Kanban board"],["timeline","Gantt timeline"],["list","List view"]]);
  let content="";
  if(state.taskView==="board")content=renderTaskBoard();
  else if(state.taskView==="timeline")content='<section class="panel vv-gantt-panel"><div class="panel-head"><div><h3>Task delivery timeline</h3><p class="panel-subtitle">Uses a planned task start date where available, otherwise the task creation date, plotted against its target deadline.</p></div><span class="vv-chart-total">'+state.tasks.length+' TASKS</span></div>'+renderGantt(state.tasks,"task")+'</section>';
  else content='<div class="table-card"><div class="table-row heading"><span>Task</span><span>Project</span><span>Status</span><span></span></div>'+(state.tasks.length?state.tasks.map(t=>'<div class="table-row"><strong>'+esc(t.title)+'</strong><span>'+esc(findProject(t.project_id))+'</span><span>'+tag(t.status)+'</span>'+(canEdit()?'<button type="button" data-task="'+esc(t.id)+'">'+(t.status==="done"?"Reopen":"Mark done")+'</button>':"<span></span>")+'</div>').join(""):empty("No tasks yet.","Break a project down into achievable steps."))+'</div>';
  return heading("THE NEXT STEPS","Tasks & deadlines","Each task is a clear action assigned to a project. Move cards through the stages, or use the timeline to plan delivery.",canEdit()?addButton("New task","task"):"")+(state.taskView==="board"?'<div class="vv-board-guide"><span class="vv-guide-number">02</span><div><strong>How the task board works</strong><p>Each column is a task stage. Cards stack vertically; drag a card left or right to update its status. You can also use the status menu on each card.</p></div></div>':"")+tabs+content;
}
function renderDocuments(){
  const projectDocs=state.documents.filter(d=>d.document_category==="project"||!d.document_category);
  const clientDocs=state.documents.filter(d=>d.document_category==="sourced_client");
  const requestDocs=state.documents.filter(d=>d.document_category==="website_request");
  const rows=(items,context)=>items.length?items.map(d=>'<div class="vv-document-row"><div class="vv-document-icon">FILE</div><div><strong>'+esc(d.file_name)+'</strong><small>'+esc(context(d))+' · '+esc((d.created_at||"").slice(0,10))+'</small></div><button type="button" data-download="'+esc(d.id)+'">Open</button></div>').join(""):empty("Nothing filed here yet","Add documents to keep this client record complete.");
  const requests=isAdmin()?state.requests:[];
  return heading("THE STUDIO LIBRARY","Documents","A secure home for project files, sourced-client records and website enquiries.",canUpload()?addButton("Upload project file","upload"):"")+
    '<section class="vv-document-section"><div class="vv-document-section-head"><div><span class="page-eyebrow">01 / PROJECT FILES</span><h3>Project documents</h3><p>Briefs, references, working files and final handover assets.</p></div><span>'+projectDocs.length+' files</span></div>'+rows(projectDocs,d=>findProject(d.project_id))+'</section>'+
    '<section class="vv-document-section"><div class="vv-document-section-head"><div><span class="page-eyebrow">02 / SOURCED CLIENTS</span><h3>Client records</h3><p>Contracts, brand references, proposals and onboarding material for clients sourced by the studio.</p></div><span>'+clientDocs.length+' files</span></div>'+(canUpload()?'<div class="vv-document-upload-row"><select id="client-document-target"><option value="">Choose a sourced client</option>'+options(state.clients.filter(c=>c.client_source!=="website_request"),c=>c.name)+'</select><button class="btn secondary" type="button" data-upload-client>Upload client document</button></div>':"")+rows(clientDocs,d=>state.clients.find(c=>c.id===d.client_id)?.name||"Sourced client")+'</section>'+
    '<section class="vv-document-section"><div class="vv-document-section-head"><div><span class="page-eyebrow">03 / WEBSITE REQUESTS</span><h3>Website enquiry records</h3><p>Keep discovery notes, quotations and source documents alongside incoming website requests.</p></div><span>'+requestDocs.length+' files</span></div>'+
    (isAdmin()?'<div class="vv-request-document-list">'+(requests.length?requests.map(r=>'<div class="vv-request-document-row"><div><strong>'+esc(r.name)+' · '+esc(r.subject)+'</strong><small>'+esc(r.email)+' · '+esc(r.source==="quote"?"Let’s Talk / Quote":"Contact")+'</small></div><button type="button" class="btn secondary" data-upload-request="'+esc(r.id)+'">Add documents</button></div>').join(""):empty("No website enquiries yet","New website enquiries will appear here."))+'</div>':empty("Admin access required","Website enquiry documents are restricted to administrators."))+
    rows(requestDocs,d=>requests.find(r=>r.id===d.website_request_id)?.name||"Website request")+'</section>'+
    '<p class="secondary-note">Private storage · Up to 25 MB per file · Document access follows client, project and administrator permissions.</p>';
}
function renderSecurity(){
  return heading("PROTECT YOUR WORKSPACE","Security","Keep your workspace account and client information protected.")+
   '<div class="content-grid"><div class="panel"><h3>Authenticator protection</h3><p class="page-copy">Every team member must set up an authenticator before accessing the workspace. A verified second factor is required for all protected studio data.</p>'+
   '<p class="secondary-note">Current session: <strong>'+esc(state.mfaAal==="aal2"?"Two-factor verified":"Password verified")+'</strong></p>'+
   (state.mfaAal==="aal2"?'<span class="status">Two-factor authentication is active for this session.</span>':addButton("Set up authenticator","mfa"))+
   '</div><div class="panel"><h3>Private by design</h3><div class="item-list">'+
   item("Invitation-only membership","Access is assigned by an administrator","active")+
   item("Project-level permissions","Only assigned projects and documents are visible","active")+
   item("Private file storage","Your creative files are not publicly browsable","active")+
   '</div></div></div>';
}
function renderTeam(){
  if(!isAdmin())return empty("Restricted area","Only administrators can access the team directory.");
  const cards=state.members.map(m=>{
    const assigned=state.tasks.filter(t=>t.assigned_to===m.user_id&&t.status!=="done");
    const done=state.tasks.filter(t=>t.assigned_to===m.user_id&&t.status==="done").length;
    const initials=(m.display_name||m.email||"VV").split(/[\s@._-]+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();
    return '<article class="vv-team-card"><div class="vv-team-card-top"><span class="vv-team-avatar">'+esc(initials)+'</span><span class="vv-team-presence '+(m.status==="active"?"is-active":"")+'">'+esc(nice(m.status))+'</span></div><h3>'+esc(m.display_name||m.email||"Team member")+'</h3><p>'+esc(m.email||"")+'</p><span class="vv-team-role">'+esc(nice(m.role))+'</span><div class="vv-team-workload"><div><span>Open tasks</span><strong>'+assigned.length+'</strong></div><div><span>Completed</span><strong>'+done+'</strong></div></div><div class="vv-team-card-actions">'+(m.role==="super_admin"?"Workspace owner":'<button type="button" data-role="'+esc(m.user_id)+'">Manage role</button><button type="button" data-member="'+esc(m.user_id)+'" data-change="'+(m.status==="active"?"suspend":"reactivate")+'">'+(m.status==="active"?"Suspend access":"Restore access")+'</button>')+'</div></article>';
  }).join("");
  return heading("THE PEOPLE BEHIND THE WORK","creative team","Meet the people, understand each role and see how the workload is distributed.",addButton("Invite teammate","invite"))+
    '<div class="vv-team-overview"><div><span>STUDIO ROSTER</span><strong>'+state.members.filter(m=>m.status==="active").length+'</strong><small>active collaborators</small></div><div><span>OPEN WORK</span><strong>'+state.tasks.filter(t=>t.status!=="done").length+'</strong><small>tasks in progress</small></div><div><span>COMPLETED</span><strong>'+state.tasks.filter(t=>t.status==="done").length+'</strong><small>tasks delivered</small></div></div>'+
    '<div class="vv-team-grid">'+(cards||empty("Your team starts here","Invite trusted collaborators to bring the studio together."))+'</div>'+
    '<p class="secondary-note">Each person has individual credentials and authenticator protection. Suspended accounts lose access to protected project data immediately.</p>';
}
function render(){
  if($("workspace").hidden)return;
  const titles={overview:"Overview",clients:"Clients",projects:"Projects",tasks:"Tasks & deadlines",documents:"Documents",team:"Team & access",security:"Security",planning:"Planning",relationships:"Relationships",reports:"Reports",finance:"Finance"};
  $("page-crumb").textContent=(titles[state.view]??"Overview").toUpperCase();

  if(["planning","relationships","reports","finance"].includes(state.view)){
    const dock=$("vv-console-dock-root");if(dock){dock.dataset.view=state.view;dock.dataset.admin=String(isAdmin());dock.dataset.theme=document.documentElement.dataset.consoleTheme==="dark"?"dark":"light";}
    document.dispatchEvent(new CustomEvent("vv:console-dock-state",{detail:{view:state.view,admin:isAdmin(),theme:document.documentElement.dataset.consoleTheme==="dark"?"dark":"light"}}));
    document.dispatchEvent(new CustomEvent("vv:console-navigate",{detail:{section:state.view}}));
    return;
  }
  const pages={overview:renderOverview,clients:renderClients,projects:renderProjects,tasks:renderTasks,documents:renderDocuments,team:renderTeam,security:renderSecurity};
  $("screen-content").innerHTML=(pages[state.view]??renderOverview)();
  const dock=$("vv-console-dock-root");
  if(dock){dock.dataset.view=state.view;dock.dataset.admin=String(isAdmin());dock.dataset.theme=document.documentElement.dataset.consoleTheme==="dark"?"dark":"light";}
  document.dispatchEvent(new CustomEvent("vv:console-dock-state",{detail:{view:state.view,admin:isAdmin(),theme:document.documentElement.dataset.consoleTheme==="dark"?"dark":"light"}}));
}
function options(rows,mapper){return rows.map(r=>'<option value="'+esc(r.id)+'">'+esc(mapper(r))+'</option>').join("");}
function field(label,name,type="text",required=true){return '<label for="field-'+name+'">'+esc(label)+'</label><input id="field-'+name+'" name="'+name+'" type="'+type+'" '+(required?"required":"")+'/>';}
function selectField(label,name,opts){return '<label for="field-'+name+'">'+esc(label)+'</label><select id="field-'+name+'" name="'+name+'" required>'+opts+'</select>';}
function openModal(kind){
  let content="",name="";
  if(kind==="mfa"){
    if(!state.mfaPending){notify("Start authenticator setup first.");return;}
    name="Set up two-factor authentication";
    content='<p class="secondary-note">Scan this QR code with an authenticator app, or enter the setup key manually.</p>'+
      '<div class="mfa-setup"><img id="mfa-setup-qr" alt="Authenticator QR code"/><code>'+esc(state.mfaSecret||"")+'</code></div>'+
      field("Six-digit verification code","code");
  }else if(kind==="client"){
    name="Add client";content=field("Client or company name","name")+field("Email address","email","email",false)+field("Phone number","phone","tel",false)+selectField("Relationship status","relationship_status",'<option value="active">Active client</option><option value="inactive">Inactive client</option><option value="one_time">One-time client</option>')+field("Next reach-out date","follow_up_date","date",false)+field("Follow-up note","follow_up_note","text",false);
  }else if(kind==="project"){
    if(!state.clients.length){notify("Create a client first.");return;}
    name="Create project";content=field("Project name","name")+selectField("Client","client_id",options(state.clients,c=>c.name))+field("Project type","project_type","text",false)+selectField("Project status","status",projectStages.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join(""))+field("Planned start","planned_start_date","date",false)+field("Deadline","due_date","date",false)+field("Budget","budget","number",false)+selectField("Project health","health_status",'<option value="on_track">On track</option><option value="at_risk">At risk</option><option value="off_track">Off track</option>');
  }else if(kind==="task"){
    if(!state.projects.length){notify("Create a project first.");return;}
    name="Create task";content=field("Task title","title")+selectField("Project","project_id",options(state.projects,p=>p.name))+field("Start date","start_date","date",false)+field("Deadline","due_date","date",false)+selectField("Priority","priority",'<option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option><option value="low">Low</option>')+(isAdmin()&&state.members.length?selectField("Assign to","assigned_to",'<option value="">Unassigned</option>'+options(state.members,m=>m.email||m.display_name||m.user_id)):"");
  }else if(kind==="upload"||kind==="upload-client"||kind==="upload-request"){
    if(kind==="upload"&&!state.projects.length){notify("Create a project first.");return;}
    if(kind==="upload-client"&&!state.clientTarget){notify("Choose a sourced client first.");return;}
    if(kind==="upload-request"&&!state.requestTarget){notify("Choose a website request first.");return;}
    name=kind==="upload"?"Upload project document":kind==="upload-client"?"Upload sourced-client document":"Upload website enquiry documents";
    content=(kind==="upload"?selectField("Project","project_id",options(state.projects,p=>p.name)):kind==="upload-client"?'<p class="secondary-note">Client: '+esc(state.clients.find(c=>c.id===state.clientTarget)?.name||"Sourced client")+'</p>':'<p class="secondary-note">Website request: '+esc(state.requests.find(r=>r.id===state.requestTarget)?.name||"Website enquiry")+'</p>')+'<label>Choose a file (max 25 MB)</label><div id="vv-upload-mount"><input id="upload-file" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt,.zip" aria-label="Choose a document to upload"/></div><p class="secondary-note">Private studio storage · Only authorized team members can access these files.</p>';
  }else if(kind==="assign"){
    const candidates=state.members.filter(m=>m.role!=="super_admin"&&m.status==="active");
    if(!state.projects.length||!candidates.length){notify("Create a project and invite a teammate first.");return;}
    name="Assign teammate to project";
    content=selectField("Project","project_id",options(state.projects,p=>p.name))+
      selectField("Team member","user_id",candidates.map(m=>'<option value="'+esc(m.user_id)+'">'+esc(m.email||m.display_name||m.user_id)+" · "+esc(nice(m.role))+'</option>').join(""));
  }else if(kind==="role"){
    const member=state.members.find(m=>m.user_id===state.roleTarget);
    if(!member){notify("Select a teammate.");return;}
    const allowed=state.membership.role==="super_admin"?["admin","project_manager","creative","viewer"]:["project_manager","creative","viewer"];
    if(member.role==="super_admin"||(state.membership.role!=="super_admin"&&member.role==="admin")){notify("This role cannot be changed.");return;}
    name="Change team role";
    content='<p class="secondary-note">Update access for '+esc(member.email||member.display_name||"teammate")+'</p>'+
      selectField("New role","role",allowed.map(r=>'<option value="'+esc(r)+'" '+(r===member.role?"selected":"")+'>'+esc(nice(r))+'</option>').join(""));
  }else if(kind==="invite"){
    name="Invite a teammate";const allowed=state.membership.role==="super_admin"?["admin","project_manager","creative","viewer"]:["project_manager","creative","viewer"];
    content=field("Email address","email","email")+selectField("Team role","role",allowed.map(r=>'<option value="'+r+'">'+nice(r)+'</option>').join(""));
  }else return;
  $("modal-heading").textContent=name;
  const form=$("modal-form");form.innerHTML=content+'<button class="btn primary" type="submit">'+(kind==="invite"?"Send invitation":kind.startsWith("upload")?"Upload securely":"Save")+'</button>';form.dataset.kind=kind;
  $("modal-overlay").hidden=false;if(kind==="mfa")$("mfa-setup-qr").src=state.mfaQr;
  if(kind.startsWith("upload")){state.uploadFiles=[];document.dispatchEvent(new Event("vv:mount-upload"));}
  form.querySelector("select,input")?.focus();
}
function closeModal(){document.dispatchEvent(new Event("vv:unmount-upload"));state.uploadFiles=[];$("modal-overlay").hidden=true;$("modal-form").innerHTML="";}
async function submitModal(event){
  event.preventDefault();const form=$("modal-form"),kind=form.dataset.kind;
  const submit=form.querySelector("button[type=submit]");submit.disabled=true;
  try{
    const raw=Object.fromEntries(new FormData(form).entries());
    if(kind==="mfa"){
      const result=await supabase.auth.mfa.challengeAndVerify({factorId:state.mfaPending,code:String(raw.code??"").trim()});
      if(result.error)throw result.error;
      state.mfaPending=null;state.mfaSecret=null;state.mfaQr=null;
      closeModal();notify("Two-factor authentication enabled.");await loadSession();return;
    }else if(kind==="assign"){
      const result=await supabase.from("project_members").insert({project_id:raw.project_id,user_id:raw.user_id});
      if(result.error)throw result.error;
    }else if(kind==="role"){
      const result=await supabase.functions.invoke("studio-team",{body:{action:"change_role",user_id:state.roleTarget,role:raw.role}});
      if(result.error||!result.data?.ok)throw new Error(result.data?.error||result.error?.message||"Role update failed");
    }else if(kind==="invite"){
      const res=await supabase.functions.invoke("studio-team",{body:{action:"invite",email:raw.email,role:raw.role}});
      if(res.error||!res.data?.ok)throw new Error(res.data?.error||res.error?.message||"Invitation failed");
    }else if(kind==="upload"||kind==="upload-client"||kind==="upload-request"){
      const file=state.uploadFiles?.[0]??$("upload-file")?.files?.[0];
      if(!file||file.size<=0||file.size>26214400)throw new Error("Please choose a document under 25 MB.");
      if(!/\.(pdf|png|jpe?g|webp|docx?|pptx?|txt|zip)$/i.test(file.name))throw new Error("That file type is not supported.");
      const folder=kind==="upload"?(raw.project_id+"/"):kind==="upload-client"?("clients/"+state.clientTarget+"/"):("website-requests/"+state.requestTarget+"/");
      const path=folder+crypto.randomUUID()+"-"+file.name.replace(/[^A-Za-z0-9._-]/g,"_").slice(-100);
      const upload=await supabase.storage.from("studio-documents").upload(path,file,{upsert:false});
      if(upload.error)throw upload.error;
      const documentPayload={project_id:kind==="upload"?raw.project_id:null,client_id:kind==="upload-client"?state.clientTarget:null,website_request_id:kind==="upload-request"?state.requestTarget:null,document_category:kind==="upload"?"project":kind==="upload-client"?"sourced_client":"website_request",storage_path:path,file_name:file.name,content_type:file.type||"application/octet-stream",size_bytes:file.size,uploaded_by:state.user.id};
      const result=await supabase.from("documents").insert(documentPayload);
      if(result.error){await supabase.storage.from("studio-documents").remove([path]);throw result.error;}
    }else{
      const map={client:"clients",project:"projects",task:"tasks"};
      const table=map[kind];if(!table)throw new Error("Unknown action");
      const payload={...raw,created_by:state.user.id};
      for(const [key,value] of Object.entries(payload))if(value==="")payload[key]=null;
      
      const result=await supabase.from(table).insert(payload);
      if(result.error)throw result.error;
    }
    closeModal();notify(kind==="invite"?"Team invitation sent.":"Saved successfully.");await refresh();
  }catch(error){notify(error?.message||"Unable to save. Please try again.");}finally{submit.disabled=false;}
}
$("login-form").addEventListener("submit",async(e)=>{
  e.preventDefault();const b=e.currentTarget.querySelector("button[type=submit]");b.disabled=true;setAuthLoading(true,"Signing you in securely");
  try{
    const email=$("login-email").value.trim(),password=$("login-password").value;
    const result=await supabase.auth.signInWithPassword({email,password});
    if(result.error)throw result.error;
    idleTracking=true;writeLastActivity();
    await loadSession();
  }catch(error){setAuthLoading(false);notify(error?.message||"Unable to sign in. Please try again.");}
  finally{b.disabled=false;}
});
$("mfa-login-form").addEventListener("submit",async(e)=>{
  e.preventDefault();const btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;setAuthLoading(true,"Verifying your identity");
  try{
    const factors=await supabase.auth.mfa.listFactors();
    if(factors.error)throw factors.error;
    const factor=factors.data?.totp?.find(f=>f.status==="verified")??factors.data?.totp?.[0];
    if(!factor)throw new Error("No verified authenticator was found for this account.");
    const verified=await supabase.auth.mfa.challengeAndVerify({factorId:factor.id,code:$("mfa-login-code").value.trim()});
    if(verified.error)throw verified.error;
    idleTracking=true;writeLastActivity();
    await loadSession();
  }catch(error){notify(error.message||"Verification failed.");}finally{btn.disabled=false;setAuthLoading(false);}
});
$("mfa-logout").addEventListener("click",async()=>{await supabase.auth.signOut();showLogin();});
function openExistingLogin(){
  $("login-email").value=$("setup-email").value.trim()||$("login-email").value;
  showLogin("login");
}
$("open-login").addEventListener("click",openExistingLogin);
$("sent-login").addEventListener("click",openExistingLogin);
$("back-setup").addEventListener("click",()=>{
  $("setup-email").value=$("login-email").value.trim()||$("setup-email").value;
  showLogin("email");
});
$("return-setup").addEventListener("click",()=>showLogin("email"));
// Email delivery is rate-limited by the Auth provider, not by the browser.
// Keep the existing password and invitation flows intact; never create an account here.
const setupSubmit=$("setup-email-form").querySelector('button[type="submit"]');
const setupLabel=setupSubmit.innerHTML;
const setupFeedback=$("setup-email-feedback");
const COOLDOWN_KEY="vv-studio-email-setup-cooldown";
let emailCooldownUntil=0;
try{emailCooldownUntil=Number(sessionStorage.getItem(COOLDOWN_KEY)||0);}catch{}
function showSetupFeedback(message,kind="warning"){
  setupFeedback.textContent=message;
  setupFeedback.dataset.kind=kind;
  setupFeedback.hidden=false;
}
function renderEmailCooldown(){
  const seconds=Math.max(0,Math.ceil((emailCooldownUntil-Date.now())/1000));
  if(seconds){
    setupSubmit.disabled=true;
    const mm=Math.floor(seconds/60),ss=String(seconds%60).padStart(2,"0");
    setupSubmit.textContent="Retry available in "+mm+":"+ss;
  }else{
    setupSubmit.disabled=false;
    setupSubmit.innerHTML=setupLabel;
  }
}
function limitEmailRetries(seconds){
  emailCooldownUntil=Date.now()+seconds*1000;
  try{sessionStorage.setItem(COOLDOWN_KEY,String(emailCooldownUntil));}catch{}
  renderEmailCooldown();
}
renderEmailCooldown();
setInterval(renderEmailCooldown,1000);
$("setup-email-form").addEventListener("submit",async(e)=>{
  e.preventDefault();
  if(Date.now()<emailCooldownUntil)return;
  const email=$("setup-email").value.trim();
  if(!email)return;
  setupFeedback.hidden=true;
  setupSubmit.disabled=true;
  setupSubmit.textContent="Requesting secure email…";setAuthLoading(true,"Preparing your secure invitation link");
  try{
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:baseUrl});
    if(error)throw error;
    $("login-email").value=email;
    // A successful API request may be intentionally generic for unknown emails.
    limitEmailRetries(75);
    showLogin("sent");
  }catch(error){
    const code=String(error?.code||"");
    const message=String(error?.message||"");
    if(error?.status===429||code==="over_email_send_rate_limit"||/email rate limit|too many requests/i.test(message)){
      showSetupFeedback("Supabase's email-sending limit has been reached. No new link was sent. Wait until the email quota resets (which may take about an hour), or contact the account administrator to configure a custom SMTP email provider.");
      limitEmailRetries(300);
    }else if(code==="email_address_not_authorized"||/email address not authorized/i.test(message)){
      showSetupFeedback("Supabase's default email service only sends to authorized organization addresses. An account administrator must configure custom SMTP before sending setup links to other teammates.");
      limitEmailRetries(90);
    }else{
      showSetupFeedback("We could not request your setup link. "+(message||"Please try again later or contact the account administrator."));
      renderEmailCooldown();
    }
  }finally{renderEmailCooldown();setAuthLoading(false);}
});
$("continue-signin").addEventListener("click",()=>{
  completingPasswordSetup=false;
  $("login-email").value=$("setup-email").value.trim()||state.user?.email||$("login-email").value;
  $("login-password").value="";
  showLogin("login");
});
$("set-password-form").addEventListener("submit",async(e)=>{
  e.preventDefault();const a=$("new-password").value,b=$("confirm-password").value;
  if(a.length<12||a!==b){notify("Passwords must match and contain at least 12 characters.");return;}
  setAuthLoading(true,"Securing your new password");
  try{
    const result=await supabase.auth.updateUser({password:a});
    if(result.error)throw result.error;
    const registeredEmail=state.user?.email??"";
    $("login-email").value=registeredEmail||$("login-email").value;
    $("setup-email").value=registeredEmail||$("setup-email").value;
    inviteLink=false;recovering=false;history.replaceState(null,"",baseUrl);
    completingPasswordSetup=true;
    const logout=await supabase.auth.signOut();
    if(logout.error){completingPasswordSetup=false;notify("Password saved. Please sign out before signing in again.");showLogin("login");return;}
    clearIdleTracking();state.user=null;state.membership=null;
    showLogin("complete");
  }catch(error){notify(error?.message||"Could not update your password.");}
  finally{setAuthLoading(false);}
});
async function signOut(){clearIdleTracking();closeModal();state.user=null;state.membership=null;showLogin("login");await supabase.auth.signOut({scope:"local"});}
// The React FloatingDock is the single navigation and account-control surface.
document.addEventListener("vv:console-sign-out",()=>{void signOut();});
document.addEventListener("vv:console-toggle-theme",()=>{
  applyConsoleTheme(document.documentElement.dataset.consoleTheme==="dark"?"light":"dark");
});
document.addEventListener("vv:console-navigate",(event)=>{
  if($("workspace").hidden||!state.membership)return;
  const section=event.detail?.section;
  const allowed=["overview","clients","projects","tasks","documents","team","security","planning","relationships","reports","finance"];
  if(!allowed.includes(section)||(["team","finance"].includes(section)&&!isAdmin()))return;
  state.view=section;
  if(["planning","relationships","reports","finance"].includes(section)){
    $("page-crumb").textContent=section.toUpperCase();
    const dock=$("vv-console-dock-root");if(dock)dock.dataset.view=section;
    document.dispatchEvent(new CustomEvent("vv:console-dock-state",{detail:{view:section,admin:isAdmin(),theme:document.documentElement.dataset.consoleTheme==="dark"?"dark":"light"}}));
    return;
  }
  render();
  window.scrollTo({top:0,behavior:"auto"});
});
$("screen-content").addEventListener("click",async(e)=>{
  const jump=e.target.closest("[data-nav]");
  if(jump){const page=jump.dataset.nav;if(["planning","relationships","reports","finance"].includes(page)){document.dispatchEvent(new CustomEvent("vv:console-navigate",{detail:{section:page}}));return;}if(["overview","clients","projects","tasks","documents","security","team"].includes(page)&&(page!=="team"||isAdmin())){state.view=page;render();window.scrollTo({top:0,behavior:"auto"});}return;}
  if(e.target.closest("[data-refresh-requests]")&&isAdmin()){await refresh();return;}
  const request=e.target.closest("[data-request-id]");
  if(request&&isAdmin()){
    const row=state.requests.find(r=>r.id===request.dataset.requestId),status=request.dataset.requestStatus;
    if(!row||!["new","reviewed","closed"].includes(status))return;
    request.disabled=true;
    const result=await supabase.from("website_requests").update({status}).eq("id",row.id).select("id").maybeSingle();
    if(result.error||!result.data){notify("Unable to update request.");request.disabled=false;}else{notify("Request "+nice(status)+".");await refresh();}return;
  }
  const pv=e.target.closest("[data-project-view]");
  if(pv){state.projectView=pv.dataset.projectView;render();return;}
  const tv=e.target.closest("[data-task-view]");
  if(tv){state.taskView=tv.dataset.taskView;render();return;}
  const create=e.target.closest("[data-create]");
  if(create){
    if(create.dataset.create==="mfa"){
      const factor=await supabase.auth.mfa.enroll({factorType:"totp",friendlyName:"Visual Verse Console"});
      if(factor.error){notify(factor.error.message);return;}
      state.mfaPending=factor.data.id;state.mfaQr=factor.data.totp.qr_code;state.mfaSecret=factor.data.totp.secret;openModal("mfa");
    }else openModal(create.dataset.create);
    return;
  }
  const task=e.target.closest("[data-task]");
  if(task){const t=state.tasks.find(x=>x.id===task.dataset.task);if(!t)return;const status=t.status==="done"?"todo":"done";
    const res=await supabase.from("tasks").update({status}).eq("id",t.id);if(res.error)notify(res.error.message);else{notify("Task updated.");await refresh();}return;}
  const uploadClient=e.target.closest("[data-upload-client]");
  if(uploadClient){state.clientTarget=$("client-document-target")?.value||null;if(!state.clientTarget){notify("Choose a sourced client first.");return;}openModal("upload-client");return;}
  const uploadRequest=e.target.closest("[data-upload-request]");
  if(uploadRequest){state.requestTarget=uploadRequest.dataset.uploadRequest;openModal("upload-request");return;}
  const clientNote=e.target.closest("[data-client-note]");
  if(clientNote){const client=state.clients.find(c=>c.id===clientNote.dataset.clientNote);if(!client)return;const note=prompt("Add a follow-up note for "+client.name,client.follow_up_note||"");if(note===null)return;const result=await supabase.from("clients").update({follow_up_note:note}).eq("id",client.id);if(result.error)notify(result.error.message);else await refresh();return;}
  const download=e.target.closest("[data-download]");
  if(download){const d=state.documents.find(x=>x.id===download.dataset.download);if(!d)return;
    const res=await supabase.storage.from("studio-documents").createSignedUrl(d.storage_path,60);
    if(res.error)notify(res.error.message);else window.open(res.data.signedUrl,"_blank","noopener,noreferrer");return;}
  const role=e.target.closest("[data-role]");if(role){state.roleTarget=role.dataset.role;openModal("role");return;}
  const member=e.target.closest("[data-member]");
  if(member){const action=member.dataset.change;if(!confirm(action==="suspend"?"Suspend this teammate?":"Reactivate this teammate?"))return;
    const res=await supabase.functions.invoke("studio-team",{body:{action,user_id:member.dataset.member}});
    if(res.error||!res.data?.ok)notify(res.data?.error||res.error?.message||"Update failed");else{notify("Team updated.");await refresh();}}
});

$( "screen-content" ).addEventListener("change",async(e)=>{
  const select=e.target.closest("[data-task-status]");
  if(!select||!canEdit())return;
  const task=state.tasks.find(t=>t.id===select.dataset.taskStatus);
  const next=select.value;
  if(!task||!taskStages.some(([v])=>v===next))return;
  select.disabled=true;
  const result=await supabase.from("tasks").update({status:next}).eq("id",task.id);
  if(result.error){notify(result.error.message);select.disabled=false;}else{notify("Task moved to "+nice(next)+".");await refresh();}
});
$("screen-content").addEventListener("dragstart",(e)=>{
  const card=e.target.closest("[data-drag-task]");
  if(!card||!canEdit())return;
  e.dataTransfer.setData("text/plain",card.dataset.dragTask);
  e.dataTransfer.effectAllowed="move";
  card.classList.add("is-dragging");
});
$("screen-content").addEventListener("dragend",(e)=>e.target.closest("[data-drag-task]")?.classList.remove("is-dragging"));
$("screen-content").addEventListener("dragover",(e)=>{
  const column=e.target.closest("[data-drop-status]");
  if(column&&canEdit()){e.preventDefault();column.classList.add("is-drop-target");}
});
$("screen-content").addEventListener("dragleave",(e)=>{
  const column=e.target.closest("[data-drop-status]");
  if(column&&!column.contains(e.relatedTarget))column.classList.remove("is-drop-target");
});
$("screen-content").addEventListener("drop",async(e)=>{
  const column=e.target.closest("[data-drop-status]");
  if(!column||!canEdit())return;
  e.preventDefault();column.classList.remove("is-drop-target");
  const id=e.dataTransfer.getData("text/plain"),task=state.tasks.find(t=>t.id===id),next=column.dataset.dropStatus;
  if(!task||task.status===next||!taskStages.some(([v])=>v===next))return;
  const result=await supabase.from("tasks").update({status:next}).eq("id",id);
  if(result.error)notify(result.error.message);else{notify("Task moved to "+nice(next)+".");await refresh();}
});

$("screen-content").addEventListener("change",async(e)=>{
  const status=e.target.closest("[data-client-status]"),follow=e.target.closest("[data-client-followup]"),pstatus=e.target.closest("[data-project-status]"),pdue=e.target.closest("[data-project-due]"),tdue=e.target.closest("[data-task-due]");
  if(status){const result=await supabase.from("clients").update({relationship_status:status.value}).eq("id",status.dataset.clientStatus);if(result.error){notify(result.error.message);return;}notify("Client status updated.");await refresh();return;}
  if(follow){const result=await supabase.from("clients").update({follow_up_date:follow.value||null}).eq("id",follow.dataset.clientFollowup);if(result.error){notify(result.error.message);return;}notify("Client follow-up reminder saved.");await refresh();return;}
  if(pstatus){if(!isAdmin())return;const result=await supabase.from("projects").update({status:pstatus.value}).eq("id",pstatus.dataset.projectStatus);if(result.error){notify(result.error.message);return;}notify("Project stage updated.");await refresh();return;}
  if(pdue){if(!isAdmin())return;const result=await supabase.from("projects").update({due_date:pdue.value||null}).eq("id",pdue.dataset.projectDue);if(result.error){notify(result.error.message);return;}notify("Project deadline updated.");await refresh();return;}
  if(tdue){if(!canEdit())return;const result=await supabase.from("tasks").update({due_date:tdue.value||null}).eq("id",tdue.dataset.taskDue);if(result.error){notify(result.error.message);return;}notify("Task deadline updated.");await refresh();return;}
});
$("screen-content").addEventListener("dragstart",(e)=>{const card=e.target.closest("[data-drag-project]");if(!card||!isAdmin())return;e.dataTransfer.setData("text/plain",card.dataset.dragProject);e.dataTransfer.effectAllowed="move";card.classList.add("is-dragging");});
$("screen-content").addEventListener("dragend",(e)=>e.target.closest("[data-drag-project]")?.classList.remove("is-dragging"));
$("screen-content").addEventListener("dragover",(e)=>{const col=e.target.closest("[data-drop-project-status]");if(col&&isAdmin()){e.preventDefault();col.classList.add("is-drop-target");}});
$("screen-content").addEventListener("dragleave",(e)=>{const col=e.target.closest("[data-drop-project-status]");if(col&&!col.contains(e.relatedTarget))col.classList.remove("is-drop-target");});
$("screen-content").addEventListener("drop",async(e)=>{const col=e.target.closest("[data-drop-project-status]");if(!col||!isAdmin())return;e.preventDefault();col.classList.remove("is-drop-target");const id=e.dataTransfer.getData("text/plain"),project=state.projects.find(p=>p.id===id),next=col.dataset.dropProjectStatus;if(!project||project.status===next||!projectStages.some(([v])=>v===next))return;const result=await supabase.from("projects").update({status:next}).eq("id",id);if(result.error)notify(result.error.message);else{notify("Project moved to "+nice(next)+".");await refresh();}});
document.addEventListener("click",(e)=>{const show=e.target.closest("[data-password-toggle]");if(show){const input=$(show.dataset.passwordToggle);if(!input)return;input.type=input.type==="password"?"text":"password";show.textContent=input.type==="password"?"Show":"Hide";}});
document.addEventListener("input",(e)=>{if(e.target.id==="new-password"){const n=e.target.value.length,meter=$("password-strength-fill"),label=$("password-strength-label");if(meter)meter.style.width=Math.min(100,n/16*100)+"%";if(label)label.textContent=n<12?"Use at least 12 characters":n<16?"Good password length":"Strong password length";}});

document.addEventListener("vv:upload-selection",(event)=>{state.uploadFiles=Array.from(event.detail?.files??[]);});
$("modal-form").addEventListener("submit",submitModal);
$("modal-close").addEventListener("click",closeModal);
$("modal-overlay").addEventListener("click",(e)=>{if(e.target===$("modal-overlay"))closeModal();});
document.addEventListener("keydown",(e)=>{if(e.key==="Escape")closeModal();});
supabase.auth.onAuthStateChange((event)=>{
  if(event==="PASSWORD_RECOVERY")setTimeout(()=>showLogin("password"),0);
  if(event==="SIGNED_OUT"&&!completingPasswordSetup)setTimeout(()=>showLogin("login"),0);
});
loadSession().catch((err)=>{setAuthLoading(false);showLogin();notify("Could not load the console: "+(err?.message||"network error"));});
