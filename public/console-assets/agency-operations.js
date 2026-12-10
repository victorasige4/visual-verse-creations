import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm";
const db=createClient("https://jajkrkeaatksmleohzif.supabase.co","sb_publishable_PTHazoDBGgz9Jnjil1SyVQ_XZpvFpsG",{auth:{persistSession:true,autoRefreshToken:true,storage:sessionStorage,storageKey:"vv-studio-console-session-v2",flowType:"implicit",detectSessionInUrl:true}});
const root=document.getElementById("screen-content");
const S={user:null,role:"",projects:[],clients:[],tasks:[],milestones:[],touches:[],times:[],members:[],requests:[],finance:[],financeCurrency:"KES",page:""};
let calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);
const pages=["planning","relationships","reports","finance"],admin=()=>["admin","super_admin"].includes(S.role),manager=()=>["admin","super_admin","project_manager"].includes(S.role);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const nice=v=>String(v||"").replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
const pn=id=>S.projects.find(x=>x.id===id)?.name||"Project";
const cn=id=>S.clients.find(x=>x.id===id)?.name||"Client";
let notifyTimer;const notify=t=>{const n=document.getElementById("notice");if(n){clearTimeout(notifyTimer);n.textContent=t;n.hidden=false;notifyTimer=setTimeout(()=>n.hidden=true,4500)}};
const options=(a,fn)=>a.map(x=>'<option value="'+esc(x.id)+'">'+esc(fn(x))+'</option>').join("");
const field=(label,name,type="text",required=false)=>'<label>'+label+'<input name="'+name+'" type="'+type+'" '+(required?"required":"")+'></label>';
const panel=(title,body,eyebrow="")=>'<section class="panel vv-os-panel"><div class="vv-os-panel-head">'+(eyebrow?'<span class="page-eyebrow">'+eyebrow+'</span>':"")+'<h3>'+title+'</h3></div>'+body+'</section>';
const empty=(a,b)=>'<div class="empty"><strong>'+a+'</strong>'+b+'</div>';
const statusPill=s=>'<span class="vv-os-pill '+esc(s||"")+'">'+esc(nice(s||"upcoming"))+'</span>';
const stages=[["upcoming","Upcoming"],["in_progress","In progress"],["blocked","Blocked"],["completed","Completed"]];
async function load(){
 const {data:{session}}=await db.auth.getSession();if(!session)throw Error("Session expired. Sign in again.");
 const {data:m,error}=await db.from("team_memberships").select("role,status").eq("user_id",session.user.id).maybeSingle();
 if(error||!m||m.status!=="active")throw Error("This account is not authorized.");
 S.user=session.user;S.role=m.role;
 const q=await Promise.all([
  db.from("projects").select("id,name,client_id,status,due_date,planned_start_date,budget,health_status,created_at").order("created_at",{ascending:false}),
  db.from("clients").select("id,name,email,phone,relationship_status,follow_up_date,follow_up_note,client_source,created_at").order("name"),
  db.from("tasks").select("id,title,project_id,status,due_date,start_date,priority,assigned_to,estimated_hours,actual_hours").order("due_date"),
  db.from("project_milestones").select("id,project_id,title,due_date,status,description,sort_order,created_at").order("due_date"),
  db.from("client_interactions").select("id,client_id,project_id,interaction_type,subject,notes,interaction_date").order("interaction_date",{ascending:false}).limit(150),
  db.from("time_entries").select("id,project_id,task_id,user_id,work_date,hours,description,billable").order("work_date",{ascending:false}).limit(500)
 ]);
 [S.projects,S.clients,S.tasks,S.milestones,S.touches,S.times]=q.map(x=>x.data||[]);
 for(let i=0;i<q.length;i++)if(q[i].error)throw q[i].error;
 if(admin()){
  const [members,requests]=await Promise.all([
   db.functions.invoke("studio-team",{body:{action:"members"}}),
   db.from("website_requests").select("id,created_at,source,channel,name,email,subject,brief,status").order("created_at",{ascending:false}).limit(250)
  ]);
  S.members=members.data?.ok?members.data.members.filter(x=>x.status==="active"):[];
  S.requests=requests.data||[];
  const finance=await db.from("finance_transactions").select("id,client_id,project_id,amount,currency,transaction_type,payment_type,payment_method,status,transaction_date,reference,notes,created_by,created_at,updated_at").order("transaction_date",{ascending:false}).order("created_at",{ascending:false}).limit(1000);
  if(finance.error)throw finance.error;
  S.finance=finance.data||[];
 }else{S.finance=[];}
}
function heading(k,t,d,action=""){return '<div class="page-heading"><div><span class="page-eyebrow">'+k+'</span><h1 class="page-title">'+t+'</h1><p class="page-copy">'+d+'</p></div>'+action+'</div>'}
function formBox(title,body){return '<form class="vv-os-form" data-form="'+title+'"><h4>'+title+'</h4>'+body+'</form>'}
function localIso(date){return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");}
function eventList(date){
 const iso=localIso(date);
 const ev=[];
 S.projects.filter(p=>p.due_date===iso||p.planned_start_date===iso).forEach(p=>ev.push({kind:p.planned_start_date===iso?"Project start":"Project deadline",title:p.name,project:p.id,status:p.status}));
 S.tasks.filter(t=>t.due_date===iso||t.start_date===iso).forEach(t=>ev.push({kind:t.start_date===iso?"Task start":"Task deadline",title:t.title,project:t.project_id,status:t.status}));
 S.milestones.filter(m=>m.due_date===iso).forEach(m=>ev.push({kind:"Milestone",title:m.title,project:m.project_id,status:m.status}));
 S.clients.filter(c=>c.relationship_status==="active"&&c.follow_up_date===iso).forEach(c=>ev.push({kind:"Client follow-up",title:c.name,project:null,status:"active"}));
 return ev;
}
function renderCalendar(){
 const y=calendarMonth.getFullYear(),m=calendarMonth.getMonth(),first=new Date(y,m,1),offset=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),today=new Date();today.setHours(0,0,0,0);
 const cells=[];
 for(let i=0;i<offset;i++)cells.push('<div class="vv-calendar-blank"></div>');
 for(let day=1;day<=days;day++){
  const date=new Date(y,m,day),events=eventList(date),isToday=date.getTime()===today.getTime();
  cells.push('<article class="vv-calendar-day '+(isToday?"is-today":"")+(events.length?" has-events":"")+'"><div class="vv-calendar-day-top"><span>'+day+'</span>'+(events.length?'<b>'+events.length+'</b>':"")+'</div><div class="vv-calendar-events">'+events.slice(0,3).map(ev=>'<div class="vv-calendar-event '+esc(ev.kind.toLowerCase().replaceAll(" ","-"))+'" title="'+esc(ev.kind+": "+ev.title)+'"><small>'+esc(ev.kind)+'</small><strong>'+esc(ev.title)+'</strong></div>').join("")+(events.length>3?'<small class="vv-calendar-more">+'+(events.length-3)+' more</small>':"")+'</div></article>');
 }
 const label=calendarMonth.toLocaleDateString("en-GB",{month:"long",year:"numeric"});
 return '<section class="vv-calendar-shell"><div class="vv-calendar-toolbar"><div><span class="page-eyebrow">STUDIO SCHEDULE</span><h3>'+label+'</h3><p>Projects, tasks and milestones on one monthly calendar.</p></div><div class="vv-calendar-nav"><button type="button" data-month-shift="-1" aria-label="Previous month">←</button><button type="button" data-month-today>Today</button><button type="button" data-month-shift="1" aria-label="Next month">→</button></div></div><div class="vv-calendar-legend"><span><i class="project-start"></i> Project start</span><span><i class="project-deadline"></i> Project deadline</span><span><i class="task-deadline"></i> Task deadline</span><span><i class="milestone"></i> Milestone</span><span><i class="client-follow-up"></i> Client follow-up</span></div><div class="vv-calendar-grid vv-calendar-weekdays">'+["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d=>'<div>'+d+'</div>').join("")+'</div><div class="vv-calendar-grid vv-calendar-month">'+cells.join("")+'</div></section>';
}
function renderMilestones(){
 const rows=S.milestones.slice().sort((a,b)=>(a.due_date||"9999").localeCompare(b.due_date||"9999"));
 return '<section class="vv-milestone-section"><div class="vv-section-title"><div><span class="page-eyebrow">PROJECT CHECKPOINTS</span><h3>Milestone tracker</h3><p>Milestones are the meaningful moments between kickoff and final delivery.</p></div><span class="vv-reminder-count">'+rows.length+' milestones</span></div><div class="vv-milestone-grid">'+(rows.length?rows.map((m,i)=>'<article class="vv-milestone-card"><div class="vv-milestone-card-top"><span class="vv-milestone-index">'+String(i+1).padStart(2,"0")+'</span>'+statusPill(m.status)+'</div><h4>'+esc(m.title)+'</h4><p>'+esc(m.description||"A key checkpoint in the project journey.")+'</p><div class="vv-milestone-meta"><span>'+esc(pn(m.project_id))+'</span><strong>'+esc(m.due_date||"Date not set")+'</strong></div>'+(manager()?'<label class="vv-milestone-status">Update checkpoint<select data-milestone="'+m.id+'">'+stages.map(([v,l])=>'<option value="'+v+'" '+(m.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select></label>':"")+'</article>').join(""):empty("No milestones yet","Add the first project checkpoint to map important approvals and handovers."))+'</div></section>';
}
function renderPlanning(){
 const form=manager()?formBox("Add a milestone",'<select name="project_id" required><option value="">Choose a project</option>'+options(S.projects,p=>p.name)+'</select>'+field("Milestone title","title","text",true)+field("Target date","due_date","date")+ '<label>What needs to happen?<textarea name="description" rows="3"></textarea></label><button class="btn primary">Add milestone</button>'):"";
 const schedule=admin()?formBox("Update project schedule",'<select name="project_id" required><option value="">Choose a project</option>'+options(S.projects,p=>p.name)+'</select>'+field("Planned start","planned_start_date","date")+field("Delivery deadline","due_date","date")+field("Budget","budget","number")+'<select name="health_status"><option value="on_track">On track</option><option value="at_risk">At risk</option><option value="off_track">Off track</option></select><button class="btn primary">Save schedule</button>'):"";
 const due=S.tasks.filter(t=>t.due_date&&t.status!=="done"&&t.due_date<localIso(new Date())).length;
 const stats='<div class="vv-planning-stats"><article><span>Projects scheduled</span><strong>'+S.projects.filter(p=>p.due_date||p.planned_start_date).length+'</strong></article><article><span>Milestones</span><strong>'+S.milestones.length+'</strong></article><article><span>Overdue tasks</span><strong>'+due+'</strong></article></div>';
 return heading("PLAN THE WORK, NOT JUST THE DEADLINE","Planning","Move through the calendar month by month, then track the milestones that keep projects on course.")+stats+renderCalendar()+renderMilestones()+'<div class="vv-agency-grid">'+(form?panel("Create a checkpoint",form):"")+(schedule?panel("Project scheduling",schedule):"")+'</div>';
}
function renderRelationships(){
 const today=localIso(new Date());
 const due=S.clients.filter(c=>c.relationship_status==="active"&&c.follow_up_date).sort((a,b)=>a.follow_up_date.localeCompare(b.follow_up_date));
 const overdue=due.filter(c=>c.follow_up_date<=today);
 const recent=S.touches.slice(0,30);
 const follow=due.length?due.map(c=>'<article class="vv-relationship-followup"><div class="vv-rel-date"><strong>'+esc(new Date(c.follow_up_date+"T12:00:00").toLocaleDateString("en-GB",{day:"2-digit"}))+'</strong><small>'+esc(new Date(c.follow_up_date+"T12:00:00").toLocaleDateString("en-GB",{month:"short"}))+'</small></div><div><strong>'+esc(c.name)+'</strong><small>'+esc(c.follow_up_note||"A relationship check-in is due.")+'</small></div><a class="vv-text-action" href="'+(c.email?'mailto:'+esc(c.email):'tel:'+esc(c.phone||''))+'">Reach out</a></article>').join(""):empty("No follow-ups scheduled","Set a reach-out date on the Clients page to see it here.");
 const timeline=recent.length?recent.map(x=>'<article class="vv-interaction-card"><div class="vv-interaction-icon">'+esc((x.interaction_type||"note").slice(0,1).toUpperCase())+'</div><div class="vv-interaction-content"><div><strong>'+esc(x.subject)+'</strong><span>'+esc(nice(x.interaction_type))+'</span></div><small>'+esc(cn(x.client_id))+(x.project_id?" · "+esc(pn(x.project_id)):"")+' · '+esc(new Date(x.interaction_date).toLocaleString("en-GB"))+'</small><p>'+esc(x.notes||"No additional notes.")+'</p></div></article>').join(""):empty("No conversations logged yet","Record client calls, meetings, reviews and decisions to build a useful relationship history.");
 const form=admin()?formBox("Log a client interaction",'<select name="client_id" required><option value="">Choose a client</option>'+options(S.clients,c=>c.name)+'</select><select name="project_id"><option value="">No related project</option>'+options(S.projects,p=>p.name)+'</select><select name="interaction_type"><option value="meeting">Meeting</option><option value="call">Call</option><option value="email">Email</option><option value="message">Message</option><option value="review">Review</option><option value="note">Note</option></select>'+field("Subject","subject","text",true)+'<label>Conversation notes<textarea name="notes" rows="4"></textarea></label><button class="btn primary">Save touchpoint</button>'):"";
 return heading("RELATIONSHIPS ARE BUILT OVER TIME","Client relationships","A studio relationship timeline: know who needs attention, remember every conversation and keep the next step visible.")+
 '<div class="vv-rel-overview"><article><span>Active relationships</span><strong>'+S.clients.filter(c=>c.relationship_status==="active").length+'</strong></article><article><span>Follow-ups due</span><strong>'+overdue.length+'</strong></article><article><span>Touchpoints logged</span><strong>'+S.touches.length+'</strong></article></div>'+
 '<div class="vv-rel-layout"><div><section class="vv-rel-followups"><div class="vv-section-title"><div><span class="page-eyebrow">NEXT CONVERSATIONS</span><h3>Reach-out queue</h3><p>Upcoming and overdue check-ins for active clients.</p></div><span class="vv-reminder-count">'+due.length+' queued</span></div>'+follow+'</section>'+panel("Conversation timeline",timeline,"RELATIONSHIP HISTORY")+'</div>'+(form?panel("Capture a touchpoint",form,"KEEP THE CONTEXT"): "")+'</div>';
}
function pie(title,sub,rows){
 const total=rows.reduce((n,x)=>n+x.value,0);let cursor=0;
 const stops=rows.map(x=>{const start=cursor;cursor+=total?x.value/total*100:0;return x.color+" "+start+"% "+cursor+"%";});
 return '<section class="vv-report-chart"><div class="vv-report-chart-head"><div><h3>'+title+'</h3><p>'+sub+'</p></div><span>'+total+'</span></div><div class="vv-report-chart-body"><div class="vv-report-pie" style="--report-stops:'+(total?stops.join(","):"#e8e4df 0% 100%")+'"><div><strong>'+total+'</strong><small>TOTAL</small></div></div><div class="vv-report-legend">'+rows.map(x=>'<div><i style="--legend-color:'+x.color+'"></i><span>'+esc(x.label)+'</span><strong>'+x.value+'</strong></div>').join("")+'</div></div></section>';
}
function renderReports(){
 const today=localIso(new Date()),open=S.tasks.filter(t=>t.status!=="done"),done=S.tasks.length-open.length,over=open.filter(t=>t.due_date&&t.due_date<today).length;
 const hours=S.times.reduce((n,x)=>n+Number(x.hours),0),billable=S.times.filter(x=>x.billable).reduce((n,x)=>n+Number(x.hours),0),budget=S.projects.reduce((n,x)=>n+Number(x.budget||0),0);
 const pct=S.tasks.length?Math.round(done/S.tasks.length*100):0;
 const kpis=[["Task completion",pct+"%"],["Open tasks",open.length],["Overdue tasks",over],["Tracked hours",hours.toFixed(1)],["Billable hours",billable.toFixed(1)],["Planned budget",budget.toLocaleString()]];
 const cards='<div class="vv-report-kpis">'+kpis.map(x=>'<article><span>'+x[0]+'</span><strong>'+x[1]+'</strong></article>').join("")+'</div>';
 const colors=["#8b2945","#c49a43","#3d7d79","#8d9da6","#b77a63","#c9b7a0"];
 const pRows=[["To Do","planning"],["In Progress","in_progress"],["In Review","in_review"],["Delivered","delivered"],["On Hold","on_hold"],["Cancelled","cancelled"]].map((x,i)=>({label:x[0],value:S.projects.filter(p=>p.status===x[1]).length,color:colors[i]}));
 const tRows=[["To Do","todo"],["In Progress","in_progress"],["In Review","in_review"],["Done","done"]].map((x,i)=>({label:x[0],value:S.tasks.filter(t=>t.status===x[1]).length,color:colors[i]}));
 const cRows=[["Active","active"],["Inactive","inactive"],["One-time","one_time"]].map((x,i)=>({label:x[0],value:S.clients.filter(c=>(c.relationship_status||"active")===x[1]).length,color:colors[i]}));
 const monthly=Array.from({length:6},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-(5-i));const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0");return {label:d.toLocaleDateString("en-GB",{month:"short"}),value:S.times.filter(t=>t.work_date?.slice(0,7)===key).reduce((n,t)=>n+Number(t.hours),0)};});
 const max=Math.max(1,...monthly.map(x=>x.value));
 const trend='<section class="vv-report-chart vv-report-trend"><div class="vv-report-chart-head"><div><h3>Time investment</h3><p>Hours logged by month over the last six months.</p></div><span>'+hours.toFixed(1)+'h</span></div><div class="vv-month-bars">'+monthly.map(x=>'<div><strong>'+x.value.toFixed(1)+'h</strong><i style="--month-height:'+Math.max(4,x.value/max*100)+'%"></i><small>'+x.label+'</small></div>').join("")+'</div></section>';
 const workload=admin()?S.members.map(m=>{const count=S.tasks.filter(t=>t.assigned_to===m.user_id&&t.status!=="done").length;return {name:m.display_name||m.email||"Team member",count};}).sort((a,b)=>b.count-a.count):[];
 const loadHtml=workload.length?workload.map(x=>'<div class="vv-report-workload"><span>'+esc(x.name)+'</span><div><i style="--workload:'+Math.min(100,x.count/Math.max(1,...workload.map(y=>y.count))*100)+'%"></i></div><strong>'+x.count+'</strong></div>').join(""):empty("No team workload data","Assign tasks to teammates to see workload distribution.");
 const timeForm=formBox("Log project time",'<select name="project_id" required><option value="">Choose a project</option>'+options(S.projects,p=>p.name)+'</select><select name="task_id"><option value="">No specific task</option>'+options(S.tasks,t=>t.title)+'</select>'+field("Work date","work_date","date",true)+field("Hours worked","hours","number",true)+'<label>Work summary<textarea name="description" rows="2"></textarea></label><label class="vv-report-billable"><input type="checkbox" name="billable" checked> Billable time</label><button class="btn primary">Save time entry</button>');
 const recent=S.times.slice(0,8).map(t=>'<div class="vv-agency-row"><div><strong>'+esc(pn(t.project_id))+'</strong><small>'+esc(t.work_date)+' · '+esc(t.description||"Time logged")+'</small></div><span>'+Number(t.hours).toFixed(1)+'h</span></div>').join("")||empty("No time entries yet","Log project time to build a reliable effort report.");
 return heading("MEASURE THE WORK THAT MATTERS","Studio reports","A live picture of delivery, client mix, time investment and team capacity.",'<button class="btn secondary" type="button" data-export-report>Export CSV</button>')+cards+
 '<div class="vv-report-chart-grid">'+pie("Project portfolio","Project count by delivery stage.",pRows)+pie("Task health","Task count by completion stage.",tRows)+pie("Client relationships","Your current client mix.",cRows)+trend+'</div>'+
 '<div class="vv-agency-grid">'+panel("Team workload",loadHtml,"CAPACITY & OWNERSHIP")+panel("Recent time entries",recent,"TIME INVESTMENT")+'</div>'+panel("Time tracking",timeForm,"RECORD THE EFFORT")+
 '<p class="secondary-note">Reports are calculated from the records your account can access. Budget totals use the amounts entered in project plans; time trends use logged time entries.</p>';
}

const financeMethods=[["mpesa","M-Pesa"],["bank_transfer","Bank transfer"],["cash","Cash"],["card","Card"],["paypal","PayPal"],["cheque","Cheque"],["other","Other"]];
const financeTypes=[["deposit","Deposit"],["instalment","Instalment"],["one_time","One-time payment"],["balance","Final balance"],["other","Other"]];
function financeMoney(amount,currency){try{return new Intl.NumberFormat("en-KE",{style:"currency",currency,maximumFractionDigits:2}).format(amount)}catch{return currency+" "+Number(amount||0).toLocaleString("en-KE",{maximumFractionDigits:2})}}
function financeTotals(rows,filter,net=false){
 const totals={};rows.filter(filter).forEach(t=>{const c=t.currency||"KES";const sign=net&&t.transaction_type==="refund"?-1:1;totals[c]=(totals[c]||0)+Number(t.amount||0)*sign;});
 if(!Object.keys(totals).length)totals.KES=0;return Object.entries(totals).sort((a,b)=>a[0].localeCompare(b[0])).map(([c,v])=>financeMoney(v,c)).join(" · ");
}
function financeCount(rows,filter){return rows.filter(filter).length;}
function renderFinance(){
 if(!admin())return heading("PRIVATE BUSINESS RECORDS","Finance","Financial records are restricted to studio administrators.")+empty("Administrator access required","Only authorized administrators can view revenue and payment records.");
 const now=localIso(new Date()),month=now.slice(0,7),received=t=>t.status==="received",paid=t=>received(t)&&t.transaction_type==="payment",refund=t=>received(t)&&t.transaction_type==="refund";
 const net=financeTotals(S.finance,received,true),monthNet=financeTotals(S.finance,t=>received(t)&&t.transaction_date?.slice(0,7)===month,true),pending=financeTotals(S.finance,t=>t.status==="pending"&&t.transaction_type==="payment"),refunds=financeTotals(S.finance,refund);
 const currencies=[...new Set(["KES","USD","EUR","GBP","UGX","TZS","ZAR",...S.finance.map(t=>t.currency||"KES")])].sort((a,b)=>a==="KES"?-1:b==="KES"?1:a);
 const filterOptions=[["all","All currencies"],...currencies.map(c=>[c,c])].map(([v,l])=>'<option value="'+esc(v)+'" '+(S.financeCurrency===v?"selected":"")+'>'+esc(l)+'</option>').join("");
 const filtered=S.financeCurrency==="all"?S.finance:S.finance.filter(t=>(t.currency||"KES")===S.financeCurrency);
 const monthRows=Array.from({length:12},(_,i)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-(11-i));const key=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0"),rows=filtered.filter(t=>t.transaction_date?.slice(0,7)===key&&t.status==="received"),payments=rows.filter(t=>t.transaction_type==="payment"),refundRows=rows.filter(t=>t.transaction_type==="refund"),sum=list=>list.reduce((n,t)=>n+Number(t.amount||0),0),gross=sum(payments),refundAmount=sum(refundRows),chartRows=S.financeCurrency==="all"?payments.filter(t=>(t.currency||"KES")==="KES"):payments,chartGross=sum(chartRows);return {key,label:d.toLocaleDateString("en-GB",{month:"short"}),year:d.getFullYear(),gross,refund:refundAmount,net:gross-refundAmount,count:payments.length,chartGross,currencies:[...new Set(rows.map(t=>t.currency||"KES"))]};});
 const chartMax=Math.max(1,...monthRows.map(x=>x.chartGross));
 const monthBars=monthRows.map(x=>'<div class="vv-finance-month-bar" title="'+esc(x.label+" "+x.year+": "+financeMoney(x.chartGross,S.financeCurrency==="all"?"KES":S.financeCurrency))+'"><strong>'+esc(financeMoney(x.chartGross,S.financeCurrency==="all"?"KES":S.financeCurrency))+'</strong><i style="--month-height:'+Math.max(3,x.chartGross/chartMax*100)+'%"></i><small>'+esc(x.label)+'</small></div>').join("");
 const monthlyChart='<section class="vv-finance-monthly"><div class="vv-finance-ledger-head"><div><span class="page-eyebrow">REVENUE HISTORY</span><h3>Month-by-month collections</h3><p>See exactly how much money came in each month. Refunds are shown separately so gross receipts and net collections are clear.</p></div><div class="vv-finance-monthly-total"><span>12-month net received</span><strong>'+esc(financeTotals(filtered,t=>t.status==="received"&&t.transaction_date?.slice(0,7)>=monthRows[0].key,true))+'</strong></div></div><div class="vv-finance-month-chart">'+monthBars+'</div><div class="vv-finance-month-legend"><span><i></i> Payments received</span><span>Chart shows KES when All currencies is selected; monthly totals below remain currency-separated. Current chart currency: '+esc(S.financeCurrency==="all"?"KES":S.financeCurrency)+'</span></div><div class="vv-finance-month-table"><div class="vv-finance-month-table-head"><span>Month</span><span>Cash received</span><span>Refunds</span><span>Net received</span></div>'+monthRows.slice().reverse().map(x=>{const money=v=>S.financeCurrency==="all"?financeTotals(filtered,t=>t.status==="received"&&t.transaction_date?.slice(0,7)===x.key&&((v==="gross"&&t.transaction_type==="payment")||(v==="refund"&&t.transaction_type==="refund")||(v==="net")),true):financeMoney(v==="gross"?x.gross:v==="refund"?x.refund:x.net,S.financeCurrency);const netText=S.financeCurrency==="all"?financeTotals(filtered,t=>t.status==="received"&&t.transaction_date?.slice(0,7)===x.key,true):money("net");const grossText=S.financeCurrency==="all"?[...new Set(filtered.filter(t=>t.status==="received"&&t.transaction_type==="payment"&&t.transaction_date?.slice(0,7)===x.key).map(t=>t.currency||"KES"))].sort().map(cur=>financeMoney(filtered.filter(t=>t.status==="received"&&t.transaction_type==="payment"&&t.transaction_date?.slice(0,7)===x.key&&(t.currency||"KES")===cur).reduce((n,t)=>n+Number(t.amount||0),0),cur)).join(" · ")||"—":money("gross");const refundText=S.financeCurrency==="all"?[...new Set(filtered.filter(t=>t.status==="received"&&t.transaction_type==="refund"&&t.transaction_date?.slice(0,7)===x.key).map(t=>t.currency||"KES"))].sort().map(cur=>financeMoney(filtered.filter(t=>t.status==="received"&&t.transaction_type==="refund"&&t.transaction_date?.slice(0,7)===x.key&&(t.currency||"KES")===cur).reduce((n,t)=>n+Number(t.amount||0),0),cur)).join(" · ")||financeMoney(0,"KES"):money("refund");return '<div class="vv-finance-month-table-row"><strong>'+esc(x.label+" "+x.year)+'</strong><span>'+esc(grossText)+'</span><span>'+esc(refundText)+'</span><strong>'+esc(netText)+'</strong></div>';}).join("")+'</div></section>';
 const form=formBox("Record a transaction",'<div class="vv-finance-form-grid"><label>Client<select name="client_id"><option value="">No linked client</option>'+options(S.clients,c=>c.name)+'</select></label><label>Project<select name="project_id"><option value="">No linked project</option>'+options(S.projects,p=>p.name)+'</select></label><label>Transaction kind<select name="transaction_type"><option value="payment">Payment received / expected</option><option value="refund">Refund issued</option></select></label><label>Payment category<select name="payment_type">'+financeTypes.map(([v,l])=>'<option value="'+v+'" '+(v==="one_time"?"selected":"")+'>'+l+'</option>').join("")+'</select></label><label>Payment method<select name="payment_method">'+financeMethods.map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join("")+'</select></label><label>Payment status<select name="status"><option value="received">Received</option><option value="pending">Pending</option><option value="failed">Failed</option></select></label><label>Amount<input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label><label>Currency<select name="currency">'+currencies.map(c=>'<option value="'+esc(c)+'" '+(c==="KES"?"selected":"")+'>'+esc(c)+'</option>').join("")+'</select></label><label>Transaction date<input name="transaction_date" type="date" value="'+now+'" required></label><label>Payment reference<input name="reference" type="text" maxlength="120" placeholder="M-Pesa code / bank reference"></label><label class="vv-finance-notes">Notes<textarea name="notes" rows="2" placeholder="Additional payment details"></textarea></label></div><div class="vv-finance-form-actions"><button class="btn primary" type="submit">Record transaction</button><button class="btn secondary" type="button" data-finance-reset hidden>Cancel edit</button></div>').replace('<form class="vv-os-form"','<form id="finance-entry" class="vv-os-form"');
 const methodRows=financeMethods.map(([v,l],i)=>({label:l,value:financeCount(S.finance,t=>t.payment_method===v&&t.status==="received"&&t.transaction_type==="payment"),color:["#0d6476","#2ec4b6","#c49a43","#8b2945","#6c8ca0","#9b8065","#aab8b8"][i]}));
 const typeRows=financeTypes.map(([v,l],i)=>({label:l,value:financeCount(S.finance,t=>t.payment_type===v&&t.status==="received"&&t.transaction_type==="payment"),color:["#0d6476","#2ec4b6","#c49a43","#8b2945","#8da8b0"][i]}));
 const methodChart=pie("Payment methods","Received transactions by how clients paid.",methodRows);
 const typeChart=pie("Payment categories","Deposits, instalments and final payments.",typeRows);
 const statusLabel={received:"Received",pending:"Pending",failed:"Failed"};
 const ledger=filtered.map(t=>{
  const projectRow=S.projects.find(p=>p.id===t.project_id),client=S.clients.find(c=>c.id===t.client_id)?.name||S.clients.find(c=>c.id===projectRow?.client_id)?.name||"—",project=projectRow?.name||"—";
  const method=financeMethods.find(x=>x[0]===t.payment_method)?.[1]||nice(t.payment_method),kind=financeTypes.find(x=>x[0]===t.payment_type)?.[1]||nice(t.payment_type);
  const signed=t.transaction_type==="refund"?"−":"";
  return '<article class="vv-finance-row"><div class="vv-finance-row-main"><div><strong>'+esc(client)+'</strong><small>'+esc(project)+' · '+esc(t.transaction_date)+'</small></div><div class="vv-finance-amount '+(t.transaction_type==="refund"?"is-refund":"")+'">'+signed+esc(financeMoney(Number(t.amount),t.currency||"KES"))+'</div></div><div class="vv-finance-row-meta"><span>'+esc(kind)+'</span><span>'+esc(method)+'</span><span class="vv-finance-status '+esc(t.status)+'">'+statusLabel[t.status]+'</span>'+(t.reference?'<span>Ref: '+esc(t.reference)+'</span>':"")+'</div>'+(t.notes?'<p>'+esc(t.notes)+'</p>':"")+'<div class="vv-finance-row-actions"><button type="button" class="vv-text-action" data-finance-edit="'+esc(t.id)+'">Edit</button><button type="button" class="vv-text-action danger" data-finance-delete="'+esc(t.id)+'">Delete</button></div></article>';
 }).join("");
 const exportButton='<button class="btn secondary" type="button" data-finance-export>Export transactions</button>';
 return heading("THE BUSINESS BEHIND THE CREATIVE WORK","Finance","Track money received, deposits, instalments, refunds and payment status in one private ledger.",'<div class="page-actions"><button class="btn primary" type="button" data-finance-focus>Record transaction</button></div>')+
 '<div class="vv-finance-kpis"><article><span>Net revenue received</span><strong>'+esc(net)+'</strong><small>Payments received less recorded refunds</small></article><article><span>Received this month</span><strong>'+esc(monthNet)+'</strong><small>Net received in '+esc(new Date().toLocaleDateString("en-GB",{month:"long",year:"numeric"}))+'</small></article><article><span>Pending payments</span><strong>'+esc(pending)+'</strong><small>'+financeCount(S.finance,t=>t.status==="pending")+' awaiting confirmation</small></article><article><span>Refunds issued</span><strong>'+esc(refunds)+'</strong><small>'+financeCount(S.finance,refund)+' completed refunds</small></article></div>'+
 monthlyChart+'<div class="vv-finance-chart-grid">'+methodChart+typeChart+'</div>'+
 '<section class="vv-finance-ledger"><div class="vv-finance-ledger-head"><div><span class="page-eyebrow">MONEY MOVEMENT</span><h3>Transaction ledger</h3><p>Use the filters to review payments by currency. Pending and failed items are not counted as collected revenue.</p></div><div class="vv-finance-filter"><label for="finance-currency-filter">Currency</label><select id="finance-currency-filter" data-finance-currency>'+filterOptions+'</select></div></div><div class="vv-finance-ledger-tools">'+exportButton+'<span>'+filtered.length+' transactions shown</span></div><div class="vv-finance-rows">'+(ledger||empty("No transactions recorded yet","Add the first client payment to begin tracking business revenue."))+'</div></section>'+
 '<div class="vv-finance-entry-panel">'+form+'</div>'+
 '<p class="secondary-note">Revenue totals are calculated from transactions marked Received. Refunds reduce net revenue; pending and failed payments are kept in the ledger but excluded from collected revenue. Financial data is visible to administrators only.</p>';
}

async function render(page){
 try{await load();S.page=page;const pagesMap={planning:renderPlanning,relationships:renderRelationships,reports:renderReports,finance:renderFinance};root.innerHTML=pagesMap[page]();window.scrollTo({top:0,behavior:"auto"});}
 catch(e){notify(e.message||"Could not load this workspace view");root.innerHTML=heading("WORKSPACE","Unable to load this page","Please try again. If the issue continues, contact the console administrator.")+empty("Page unavailable",e.message||"A connection or permissions issue prevented this page from loading.");}
}
document.addEventListener("vv:console-navigate",e=>{const page=e.detail?.section;if(pages.includes(page))void render(page);});
document.addEventListener("vv:console-sign-out",()=>{S.user=null;S.role="";S.page="";});
root.addEventListener("click",async e=>{
 if(e.target.closest("[data-finance-focus]")){root.querySelector("#finance-entry")?.scrollIntoView({behavior:"smooth",block:"center"});root.querySelector("#finance-entry input[name=amount]")?.focus();return;}
 const editFinance=e.target.closest("[data-finance-edit]");if(editFinance&&admin()){const tx=S.finance.find(x=>x.id===editFinance.dataset.financeEdit),form=root.querySelector('[data-form="Record a transaction"]');if(!tx||!form)return;for(const [key,value] of Object.entries(tx)){const input=form.elements.namedItem(key);if(input&&["client_id","project_id","amount","currency","transaction_type","payment_type","payment_method","status","transaction_date","reference","notes"].includes(key))input.value=value??"";}form.dataset.transactionId=tx.id;form.querySelector('button[type="submit"]').textContent="Update transaction";form.querySelector("[data-finance-reset]").hidden=false;form.scrollIntoView({behavior:"smooth",block:"center"});return;}
 const deleteFinance=e.target.closest("[data-finance-delete]");if(deleteFinance&&admin()){const tx=S.finance.find(x=>x.id===deleteFinance.dataset.financeDelete);if(!tx||!confirm("Delete this finance transaction? This cannot be undone."))return;const result=await db.from("finance_transactions").delete().eq("id",tx.id);if(result.error){notify(result.error.message);return;}notify("Transaction deleted.");await render("finance");return;}
 if(e.target.closest("[data-finance-export]")&&admin()){const cols=["transaction_date","client","project","transaction_type","payment_type","payment_method","status","amount","currency","reference","notes"];const rows=[cols,...S.finance.map(t=>[t.transaction_date,S.clients.find(c=>c.id===t.client_id)?.name||"",S.projects.find(p=>p.id===t.project_id)?.name||"",t.transaction_type,t.payment_type,t.payment_method,t.status,t.amount,t.currency,t.reference||"",t.notes||""])];const csv=rows.map(row=>row.map(v=>{let s=String(v??"");if(/^[=+@-]/.test(s))s="'"+s;return '"' + s.replaceAll('"','""') + '"' ;}).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="visual-verse-finance-transactions.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 if(e.target.closest("[data-finance-reset]")){const form=root.querySelector('[data-form="Record a transaction"]');if(form){form.reset();delete form.dataset.transactionId;form.querySelector('button[type="submit"]').textContent="Record transaction";form.querySelector("[data-finance-reset]").hidden=true;}return;}
 const shift=e.target.closest("[data-month-shift]");if(shift){calendarMonth.setMonth(calendarMonth.getMonth()+Number(shift.dataset.monthShift));root.innerHTML=renderPlanning();return;}
 if(e.target.closest("[data-month-today]")){calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1);root.innerHTML=renderPlanning();return;}
 if(e.target.closest("[data-export-report]")){
  const rows=[["Metric","Value"],["Projects",S.projects.length],["Tasks",S.tasks.length],["Tasks completed",S.tasks.filter(t=>t.status==="done").length],["Overdue tasks",S.tasks.filter(t=>t.status!=="done"&&t.due_date&&t.due_date<localIso(new Date())).length],["Clients",S.clients.length],["Hours logged",S.times.reduce((n,x)=>n+Number(x.hours),0)],["Billable hours",S.times.filter(x=>x.billable).reduce((n,x)=>n+Number(x.hours),0)],["Project budget",S.projects.reduce((n,x)=>n+Number(x.budget||0),0)]];
  const csv=rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n"),url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="visual-verse-studio-report.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
});
root.addEventListener("change",async e=>{
 const currency=e.target.closest("[data-finance-currency]");if(currency&&admin()){S.financeCurrency=currency.value;root.innerHTML=renderFinance();return;}
 const m=e.target.closest("[data-milestone]");if(!m||!manager())return;
 const result=await db.from("project_milestones").update({status:m.value,completed_at:m.value==="completed"?new Date().toISOString():null,updated_at:new Date().toISOString()}).eq("id",m.dataset.milestone);
 if(result.error){notify(result.error.message);return;}notify("Milestone updated.");await render(S.page);
});
root.addEventListener("submit",async e=>{
 const form=e.target.closest("[data-form]");if(!form)return;e.preventDefault();const v=Object.fromEntries(new FormData(form).entries()),button=form.querySelector("button");button.disabled=true;
 try{
  let result;
  if(form.dataset.form==="Record a transaction"){
   if(!admin())throw Error("Administrator access required.");
   const linkedProject=S.projects.find(p=>p.id===v.project_id);if(linkedProject&&v.client_id&&linkedProject.client_id!==v.client_id)throw Error("The selected client does not match the selected project.");
   const payload={client_id:v.client_id||linkedProject?.client_id||null,project_id:v.project_id||null,amount:Number(v.amount),currency:String(v.currency||"KES").toUpperCase(),transaction_type:v.transaction_type,payment_type:v.payment_type,payment_method:v.payment_method,status:v.status,transaction_date:v.transaction_date,reference:v.reference||null,notes:v.notes||null,updated_at:new Date().toISOString()};
   if(!Number.isFinite(payload.amount)||payload.amount<=0)throw Error("Enter an amount greater than zero.");
   result=form.dataset.transactionId?await db.from("finance_transactions").update(payload).eq("id",form.dataset.transactionId):await db.from("finance_transactions").insert({...payload,created_by:S.user.id});
  }else if(form.dataset.form==="Add a milestone"){
   if(!manager())throw Error("Project manager access required.");
   result=await db.from("project_milestones").insert({project_id:v.project_id,title:v.title,due_date:v.due_date||null,description:v.description||null,created_by:S.user.id});
  }else if(form.dataset.form==="Log a client interaction"){
   if(!admin())throw Error("Administrator access required.");
   result=await db.from("client_interactions").insert({client_id:v.client_id,project_id:v.project_id||null,interaction_type:v.interaction_type,subject:v.subject,notes:v.notes||null,created_by:S.user.id});
  }else if(form.dataset.form==="Update project schedule"){
   if(!admin())throw Error("Administrator access required.");
   const patch={planned_start_date:v.planned_start_date||null,due_date:v.due_date||null,health_status:v.health_status};if(v.budget!=="")patch.budget=Number(v.budget);result=await db.from("projects").update(patch).eq("id",v.project_id);
  }else if(form.dataset.form==="Log project time"){
   const selectedTask=S.tasks.find(t=>t.id===v.task_id);if(selectedTask&&selectedTask.project_id!==v.project_id)throw Error("Choose a task from the selected project.");result=await db.from("time_entries").insert({project_id:v.project_id,task_id:v.task_id||null,user_id:S.user.id,work_date:v.work_date,hours:Number(v.hours),description:v.description||null,billable:v.billable==="on"});
  }
  if(result?.error)throw result.error;notify(form.dataset.transactionId?"Transaction updated.":"Saved successfully.");await render(S.page);
 }catch(error){notify(error.message||"Unable to save.");button.disabled=false;}
});
