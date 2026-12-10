import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm";
const db=createClient("https://jajkrkeaatksmleohzif.supabase.co","sb_publishable_PTHazoDBGgz9Jnjil1SyVQ_XZpvFpsG",{auth:{persistSession:true,autoRefreshToken:true,storage:sessionStorage,storageKey:"vv-studio-console-session-v2",flowType:"implicit",detectSessionInUrl:true}});
const root=document.getElementById("screen-content"),dock=document.getElementById("vv-console-dock-root");
const S={user:null,role:"",projects:[],clients:[],tasks:[],milestones:[],touches:[],deliverables:[],times:[],members:[],page:""};
const pages=["planning","relationships","deliverables","reports"],admin=()=>["admin","super_admin"].includes(S.role),manager=()=>["admin","super_admin","project_manager"].includes(S.role);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nice=v=>String(v||"").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
const pn=id=>S.projects.find(x=>x.id===id)?.name||"Project",cn=id=>S.clients.find(x=>x.id===id)?.name||"Client";
const msg=t=>{const n=document.getElementById("notice");if(n){n.textContent=t;n.hidden=false;setTimeout(()=>n.hidden=true,4500)}};
const opts=(a,fn)=>a.map(x=>'<option value="'+esc(x.id)+'">'+esc(fn(x))+'</option>').join("");
const field=(label,name,type,required)=>'<label>'+label+'<input name="'+name+'" type="'+(type||"text")+'" '+(required?"required":"")+'></label>';
const panel=(title,body)=>'<section class="panel vv-agency-panel"><h3>'+title+'</h3>'+body+'</section>';
const empty=(a,b)=>'<div class="empty"><strong>'+a+'</strong>'+b+'</div>';
const stages=[["brief","Brief"],["in_production","In production"],["internal_review","Internal review"],["client_review","Client review"],["revision","Revision"],["approved","Approved"],["delivered","Delivered"]];
async function load(){
 const {data:{session}}=await db.auth.getSession();if(!session)throw Error("Session expired. Sign in again.");
 const {data:m}=await db.from("team_memberships").select("role,status").eq("user_id",session.user.id).maybeSingle();if(!m||m.status!=="active")throw Error("This account is not authorized.");
 S.user=session.user;S.role=m.role;
 const qs=await Promise.all([
 db.from("projects").select("id,name,client_id,status,due_date,planned_start_date,budget,health_status").order("created_at",{ascending:false}),
 db.from("clients").select("id,name,email").order("name"),
 db.from("tasks").select("id,title,project_id,status,due_date,priority,assigned_to"),
 db.from("project_milestones").select("id,project_id,title,due_date,status,description").order("due_date"),
 db.from("client_interactions").select("id,client_id,project_id,interaction_type,subject,notes,interaction_date").order("interaction_date",{ascending:false}).limit(100),
 db.from("deliverables").select("id,project_id,title,deliverable_type,status,due_date,version").order("due_date"),
 db.from("time_entries").select("id,project_id,task_id,user_id,work_date,hours,description,billable").order("work_date",{ascending:false}).limit(300)
 ]);
 [S.projects,S.clients,S.tasks,S.milestones,S.touches,S.deliverables,S.times]=qs.map(x=>x.data||[]);
 if(admin()){const r=await db.functions.invoke("studio-team",{body:{action:"members"}});S.members=r.data?.ok?r.data.members.filter(x=>x.status==="active"):[]}
}
function header(k,t,c){return '<div class="page-heading"><div><span class="page-eyebrow">'+k+'</span><h1 class="page-title">'+t+'</h1><p class="page-copy">'+c+'</p></div></div>'}
function setPage(p){S.page=p;dock.dataset.view=p;dock.dataset.admin=String(admin());document.getElementById("page-crumb").textContent=p.toUpperCase();document.dispatchEvent(new CustomEvent("vv:console-dock-state",{detail:{view:p,admin:admin()}}))}
function renderPlanning(){
 const proj=S.projects.map(p=>'<div class="vv-agency-row"><div><strong>'+esc(p.name)+'</strong><small>Start: '+esc(p.planned_start_date||"Not planned")+' · Due: '+esc(p.due_date||"Not set")+' · Budget: '+(p.budget??"—")+'</small></div><span class="vv-agency-pill">'+nice(p.health_status||"on_track")+'</span></div>').join("")||empty("No projects yet","Create a project first.");
 const milestones=S.milestones.map(m=>'<div class="vv-agency-row"><div><strong>'+esc(m.title)+'</strong><small>'+esc(pn(m.project_id))+' · '+esc(m.due_date||"No date")+'</small></div>'+(manager()?'<select data-milestone="'+m.id+'">'+["upcoming","in_progress","blocked","completed"].map(v=>'<option '+(m.status===v?"selected":"")+' value="'+v+'">'+nice(v)+'</option>').join("")+'</select>':'<b>'+nice(m.status)+'</b>')+'</div>').join("")||empty("No milestones planned","Add approval gates and delivery checkpoints.");
 const plan=admin()?'<form data-form="plan"><h4>Update project dates and budget</h4><select name="project_id" required>'+opts(S.projects,p=>p.name)+'</select>'+field("Project type","project_type","text")+field("Planned start","planned_start_date","date")+field("Target delivery","due_date","date")+field("Budget","budget","number")+'<select name="health_status"><option value="on_track">On track</option><option value="at_risk">At risk</option><option value="off_track">Off track</option></select><button class="btn primary">Save plan</button></form>':"";
 const mile=manager()?'<form data-form="milestone"><h4>Add milestone</h4><select name="project_id" required>'+opts(S.projects,p=>p.name)+'</select>'+field("Milestone title","title","text",true)+field("Target date","due_date","date")+'<button class="btn primary">Add milestone</button></form>':"";
 const assign=admin()&&S.members.length?'<form data-form="assign"><h4>Assign a task</h4><select name="task_id" required>'+opts(S.tasks,t=>t.title+" — "+pn(t.project_id))+'</select><select name="assigned_to" required>'+opts(S.members,m=>m.email||m.display_name||m.user_id)+'</select><select name="priority"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option><option value="low">Low</option></select>'+field("Start date","start_date","date")+field("Due date","due_date","date")+field("Estimated hours","estimated_hours","number")+'<button class="btn primary">Save assignment</button></form>':"";
 return header("THE DELIVERY BLUEPRINT","Project planning","Set planned start dates, budgets, milestones and clear ownership.")+
 panel("Portfolio plans",proj)+panel("Milestone tracker",milestones)+
 '<div class="vv-agency-grid">'+(plan?panel("Project controls",plan):"")+(mile?panel("New milestone",mile):"")+(assign?panel("Team assignments",assign):"")+'</div>';
}
function renderRelationships(){
 const rows=S.touches.map(x=>'<div class="vv-touchpoint"><strong>'+esc(x.subject)+'</strong><small>'+esc(cn(x.client_id))+' · '+nice(x.interaction_type)+' · '+new Date(x.interaction_date).toLocaleString()+'</small><p>'+esc(x.notes||"")+'</p></div>').join("")||empty("No client touchpoints yet","Log calls, meetings, reviews and important client decisions.");
 const form=admin()?'<form data-form="touch"><h4>Log client interaction</h4><select name="client_id" required>'+opts(S.clients,c=>c.name)+'</select><select name="project_id"><option value="">No project</option>'+opts(S.projects,p=>p.name)+'</select><select name="interaction_type"><option>meeting</option><option>call</option><option>email</option><option>message</option><option>review</option><option>note</option></select>'+field("Subject","subject","text",true)+'<label>Notes<textarea name="notes" rows="4"></textarea></label><button class="btn primary">Save interaction</button></form>':empty("Client relationship history","Administrators manage interaction records.");
 return header("EVERY RELATIONSHIP MATTERS","Client relationships","Keep conversations, feedback and next steps connected to the client and project.")+'<div class="vv-agency-grid">'+panel("Relationship timeline",rows)+(form?panel("Communication log",form):"")+'</div>';
}
function renderDeliverables(){
 const form=manager()?'<form data-form="deliverable"><h4>Register a creative output</h4><select name="project_id" required>'+opts(S.projects,p=>p.name)+'</select>'+field("Deliverable title","title","text",true)+'<select name="deliverable_type"><option value="design">Design</option><option value="brand_asset">Brand asset</option><option value="website">Website</option><option value="video">Video</option><option value="photography">Photography</option><option value="document">Document</option><option value="campaign">Campaign</option><option value="other">Other</option></select>'+field("Deadline","due_date","date")+(admin()&&S.members.length?'<select name="assigned_to"><option value="">Unassigned</option>'+opts(S.members,m=>m.email||m.display_name||m.user_id)+'</select>':"")+'<label>Brief<textarea name="description" rows="3"></textarea></label><button class="btn primary">Create deliverable</button></form>':"";
 const board=stages.map(([v,l])=>'<section class="vv-production-column"><header>'+l+' <b>'+S.deliverables.filter(d=>d.status===v).length+'</b></header>'+S.deliverables.filter(d=>d.status===v).map(d=>'<article class="vv-production-card"><small>'+esc(pn(d.project_id))+' · v'+d.version+'</small><strong>'+esc(d.title)+'</strong><span>'+nice(d.deliverable_type)+' · '+esc(d.due_date||"No deadline")+'</span>'+(manager()?'<select data-deliverable="'+d.id+'">'+stages.map(([sv,sl])=>'<option value="'+sv+'" '+(sv===v?"selected":"")+'>'+sl+'</option>').join("")+'</select>':'<b>'+l+'</b>')+'</article>').join("")+'</section>').join("");
 return header("THE CREATIVE PRODUCTION LINE","Deliverables","Move creative work from brief through production, review, approval and final handoff.")+'<div class="vv-production-scroll"><div class="vv-production-board">'+board+'</div></div>'+(form?panel("Production intake",form):"");
}
function renderReports(){
 const done=S.tasks.filter(t=>t.status==="done").length,over=S.tasks.filter(t=>t.status!=="done"&&t.due_date&&t.due_date<new Date().toISOString().slice(0,10)).length;
 const hours=S.times.reduce((n,x)=>n+Number(x.hours),0),bill=S.times.filter(x=>x.billable).reduce((n,x)=>n+Number(x.hours),0);
 const pct=S.tasks.length?Math.round(done/S.tasks.length*100):0,budget=S.projects.reduce((n,x)=>n+Number(x.budget||0),0);
 const cards=[["Task completion",pct+"%"],["Open projects",S.projects.filter(p=>!["delivered","cancelled"].includes(p.status)).length],["Overdue tasks",over],["Hours logged",hours.toFixed(1)],["Billable hours",bill.toFixed(1)],["Planned budget",budget.toLocaleString()]];
 const kpis='<div class="vv-report-grid">'+cards.map(x=>'<article class="vv-report-card"><span>'+x[0]+'</span><strong>'+x[1]+'</strong></article>').join("")+'</div>';
 const workload=admin()?S.members.map(m=>'<div class="vv-agency-row"><strong>'+esc(m.email||m.display_name||"Team member")+'</strong><span>'+S.tasks.filter(t=>t.assigned_to===m.user_id&&t.status!=="done").length+' open tasks</span></div>').join(""):empty("Team workload is restricted","Only administrators can see individual team capacity.");
 const time='<form data-form="time"><h4>Log time against a project</h4><select name="project_id" required>'+opts(S.projects,p=>p.name)+'</select><select name="task_id"><option value="">No task</option>'+opts(S.tasks,t=>t.title)+'</select>'+field("Work date","work_date","date",true)+field("Hours","hours","number",true)+'<label>Work summary<textarea name="description" rows="2"></textarea></label><label><input type="checkbox" name="billable" checked> Billable</label><button class="btn primary">Save time</button></form>';
 const recent=S.times.slice(0,10).map(x=>'<div class="vv-agency-row"><strong>'+esc(pn(x.project_id))+' · '+esc(x.work_date)+'</strong><span>'+Number(x.hours).toFixed(1)+'h</span></div>').join("")||empty("No time logged","Start recording effort to understand delivery economics.");
 return header("INSIGHT INTO THE WORK","Performance reports","Monitor delivery, overdue work, team capacity, time investment and project budgets.")+kpis+'<div class="vv-agency-grid">'+panel("Team workload",workload)+panel("Recent time entries",recent)+'</div>'+panel("Time tracking",time);
}
async function render(page){
 try{await load();setPage(page);root.innerHTML=({planning:renderPlanning,relationships:renderRelationships,deliverables:renderDeliverables,reports:renderReports})[page]();window.scrollTo({top:0,behavior:"instant"})}
 catch(e){msg(e.message||"Could not load this workspace view")}
}
root.addEventListener("submit",async e=>{
 const f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();const v=Object.fromEntries(new FormData(f).entries()),kind=f.dataset.form,b=f.querySelector("button");b.disabled=true;
 try{
 let r;
 if(kind==="plan"){if(!admin())throw Error("Administrator access required.");const p={};["planned_start_date","due_date","budget","project_type","health_status"].forEach(k=>{if(v[k])p[k]=k==="budget"?Number(v[k]):v[k]});r=await db.from("projects").update(p).eq("id",v.project_id)}
 if(kind==="milestone")r=await db.from("project_milestones").insert({project_id:v.project_id,title:v.title,due_date:v.due_date||null,created_by:S.user.id});
 if(kind==="touch"){if(!admin())throw Error("Administrator access required.");r=await db.from("client_interactions").insert({client_id:v.client_id,project_id:v.project_id||null,interaction_type:v.interaction_type,subject:v.subject,notes:v.notes||null,created_by:S.user.id})}
 if(kind==="deliverable")r=await db.from("deliverables").insert({project_id:v.project_id,title:v.title,deliverable_type:v.deliverable_type,description:v.description||null,due_date:v.due_date||null,assigned_to:v.assigned_to||null,created_by:S.user.id});
 if(kind==="time")r=await db.from("time_entries").insert({project_id:v.project_id,task_id:v.task_id||null,user_id:S.user.id,work_date:v.work_date,hours:Number(v.hours),description:v.description||null,billable:f.querySelector('[name="billable"]').checked});
 if(kind==="assign"){if(!admin())throw Error("Administrator access required.");r=await db.from("tasks").update({assigned_to:v.assigned_to,priority:v.priority,start_date:v.start_date||null,due_date:v.due_date||null,estimated_hours:v.estimated_hours?Number(v.estimated_hours):null}).eq("id",v.task_id)}
 if(r?.error)throw r.error;msg("Saved successfully.");await render(S.page)
 }catch(err){msg(err.message||"Unable to save.");b.disabled=false}
});
root.addEventListener("change",async e=>{
 const m=e.target.closest("[data-milestone]"),d=e.target.closest("[data-deliverable]");if(!m&&!d)return;
 const table=m?"project_milestones":"deliverables",id=m?m.dataset.milestone:d.dataset.deliverable,status=e.target.value;
 const patch=m?{status,completed_at:status==="completed"?new Date().toISOString():null,updated_at:new Date().toISOString()}:{status,approved_at:status==="approved"?new Date().toISOString():null,updated_at:new Date().toISOString()};
 const r=await db.from(table).update(patch).eq("id",id);if(r.error)msg(r.error.message);else{msg("Workflow updated.");await render(S.page)}
});
document.addEventListener("vv:console-navigate",e=>{const p=e.detail?.section;if(pages.includes(p))void render(p);else S.page=""});
document.addEventListener("vv:console-sign-out",()=>{S.user=null;S.role="";S.page=""});
