import { useState, useEffect, useMemo } from "react";
import api from './api';

const CATS = {
  Curriculum:{c:"var(--cur)",i:"📖"}, "Co-Curricular":{c:"var(--co)",i:"🧑‍🤝‍🧑"}, Social:{c:"var(--soc)",i:"🎉"},
  Seminar:{c:"var(--sem)",i:"🎤"}, Workshop:{c:"var(--wor)",i:"🛠️"}, Cultural:{c:"var(--cul)",i:"🎭"}, Competition:{c:"var(--com)",i:"🏆"}
};
const ORGS=[], ORGID={};
const ACTS=[];
const fmt = d => new Date(d+"T00:00").toLocaleDateString("en-US",{month:"short",day:"numeric"});
const fmtLong = d => new Date(d+"T00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
// Fixed demo date so the sample events show as upcoming. Use new Date().toISOString().slice(0,10) for the real date.
const TODAY=new Date().toLocaleDateString("en-CA");
const daysTo = d => Math.round((new Date(d+"T00:00")-new Date(TODAY+"T00:00"))/864e5);

const IC={Curriculum:"M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z M8 8h7 M8 12h5","Co-Curricular":"M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M3 20c0-3 3-5 6-5s6 2 6 5 M17 8a2.5 2.5 0 0 1 0 5 M18 15c2 .5 3 2 3 5",Social:"M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z",Seminar:"M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3z M6 11a6 6 0 0 0 12 0 M12 17v4 M9 21h6",Workshop:"M14.5 6.5a4 4 0 0 1 4.9 4.9l-9.5 9.5a2 2 0 0 1-2.8-2.8z M15 9l-1 1",Cultural:"M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",Competition:"M8 4h8v5a4 4 0 0 1-8 0z M8 6H4v1a4 4 0 0 0 4 4 M16 6h4v1a4 4 0 0 1-4 4 M12 13v4 M8 21h8 M10 17h4"};
function Ic({c}){return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={IC[c]}/></svg>}
const Sm=({d})=><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const CAL="M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4", PIN="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z";
function EvCard({a,open}){
  const c=CATS[a.cat].c;
  return <button className="card ev2" onClick={()=>open(a.id)}>
    <div className="thumb" style={{color:c,background:`linear-gradient(135deg,color-mix(in srgb,${c} 24%,var(--card)),color-mix(in srgb,${c} 6%,var(--card)))`}}><Ic c={a.cat}/></div>
    <div className="evb"><Tag cat={a.cat}/><h3>{a.t}</h3>
      <span className="meta line"><Sm d={CAL}/>{fmt(a.d)}, 2026 · {a.time.split(" – ")[0]}</span>
      <span className="meta line"><Sm d={PIN}/>{a.loc.split(",")[0]}</span></div>
  </button>;
}
function Tag({cat}){return <span className="tag" style={{background:CATS[cat].c}}>{cat}</span>}

const ORG_TYPES=["Academic / Department","Co-curricular / Club","Social / Cultural","Sports","Office / Administration","Other"];
const ORGMETA={};
function Auth({onLogin}){
  const [role,setRole]=useState("student");
  const [mode,setMode]=useState("login");
  const [f,setF]=useState({orgSel:ORGS[0],type:ORG_TYPES[0]});
  const [err,setErr]=useState("");
  const set=k=>e=>setF({...f,[k]:e.target.value});
  const isOrg=role==="org", reg=mode==="register";
  const submit=e=>{
    e.preventDefault();
    if(!/^\S+@\S+\.\S+$/.test(f.email||"")) return setErr("Enter a valid email.");
    if((f.pw||"").length<6) return setErr("Password must be at least 6 characters.");
    const send=body=>api(reg?"/register":"/login","POST",body).then(onLogin).catch(x=>setErr(x.message));
    if(!isOrg){
      if(reg&&!(f.name||"").trim()) return setErr("Enter your full name.");
      if(reg&&!/^\d{4}-?\d{4,6}$/.test((f.id||"").trim())) return setErr("Enter a valid student ID, e.g. 2024-12345.");
      return send({role:"student",email:f.email,password:f.pw,name:(f.name||"").trim(),student_id:(f.id||"").trim()});
    }
    if(!reg) return send({email:f.email,password:f.pw});
    const isNew=f.orgSel==="__new", org=isNew?(f.newOrg||"").trim():f.orgSel;
    if(!(f.name||"").trim()) return setErr("Enter the officer in charge.");
    if(!(f.position||"").trim()) return setErr("Enter your position in the organization.");
    if(!org) return setErr("Enter your organization's name.");
    send({role:"organizer",email:f.email,password:f.pw,name:f.name.trim(),position:f.position.trim(),...(isNew?{organization_name:org,type:f.type}:{organization_id:ORGID[org]})});
  };
  const sw=r=>{setRole(r);setMode("login");setErr("")};
  return (
    <div className="auth">
      <div className="l">
        <div className="brand"><span className="logo">LOGO</span><span className="serif">UniEngage</span></div>
        <div><blockquote>“Every activity is a chance to find your people.”</blockquote>
        <p style={{opacity:.8,fontSize:13}}>One account for every event, seminar, and org on campus.</p></div>
        <small style={{opacity:.7}}>© UniEngage Campus Activities Hub</small>
      </div>
      <div className="r">
        <form onSubmit={submit} noValidate>
          <div className="seg" role="tablist"><button type="button" className={!isOrg?"on":""} onClick={()=>sw("student")}>Student</button><button type="button" className={isOrg?"on":""} onClick={()=>sw("org")}>Organizer</button></div>
          <div className="tabs" role="tablist">
            <button type="button" className={mode==="login"?"on":""} onClick={()=>{setMode("login");setErr("")}}>Log in</button>
            <button type="button" className={mode==="register"?"on":""} onClick={()=>{setMode("register");setErr("")}}>Register</button>
          </div>
          {!isOrg&&reg&&<label>Full name<input className="in" value={f.name||""} onChange={set("name")} placeholder="Juan Dela Cruz"/></label>}
          {!isOrg&&reg&&<label>Student ID<input className="in" value={f.id||""} onChange={set("id")} placeholder="e.g. 2024-12345"/></label>}
          {isOrg&&reg&&<>
            <label>Officer in charge<input className="in" value={f.name||""} onChange={set("name")} placeholder="Full name"/></label>
            <label>Position<input className="in" value={f.position||""} onChange={set("position")} placeholder="e.g. President, Events Head"/></label>
            <label>Organization<select className="in" value={f.orgSel} onChange={set("orgSel")}>{ORGS.map(o=><option key={o}>{o}</option>)}<option value="__new">My organization isn't listed</option></select></label>
            {f.orgSel==="__new"&&<><label>New organization name<input className="in" value={f.newOrg||""} onChange={set("newOrg")} placeholder="Organization name"/></label>
            <label>Organization type<select className="in" value={f.type} onChange={set("type")}>{ORG_TYPES.map(t=><option key={t}>{t}</option>)}</select></label></>}
          </>}
          <label>{isOrg?"Email":"Student email"}<input className="in" type="email" value={f.email||""} onChange={set("email")} placeholder={isOrg?"officer@organization.edu":"juan.delacruz@university.edu"}/></label>
          <label>Password<input className="in" type="password" value={f.pw||""} onChange={set("pw")} placeholder="At least 6 characters"/></label>
          {isOrg&&!reg&&<div className="hint">Demo organizer: organizer@uniengage.edu / organizer</div>}
          {err&&<div className="err" role="alert">{err}</div>}
          <button className="btn">{reg?"Create account":"Log in"}</button>
        </form>
      </div>
    </div>
  );
}

function Dashboard({user,regs,follows,open,go}){
  const mine=ACTS.filter(a=>regs.includes(a.id)&&!a.past);
  const week=ACTS.filter(a=>!a.past&&daysTo(a.d)<=7);
  const soon=mine.filter(a=>daysTo(a.d)<=3);
  return <>
    <div className="top"><div><h1>Welcome, {user}</h1><p className="sub">{week.length} activities this week and {mine.length} you registered for.</p></div></div>
    <div className="stats">
      <div className="card stat"><b>{ACTS.filter(a=>!a.past).length}</b>Upcoming activities</div>
      <div className="card stat"><b>{mine.length}</b>Registered</div>
      <div className="card stat"><b>{follows.length}</b>Organizations followed</div>
      <div className="card stat rem"><strong>Reminder</strong><br/>{soon.length?soon.map(a=><span key={a.id} style={{display:"block",marginTop:4}}>{a.t} {daysTo(a.d)<=0?"is today":`starts in ${daysTo(a.d)} day${daysTo(a.d)>1?"s":""}`}, {a.time.split(" – ")[0]}, {a.loc.split(",")[0]}.</span>):"No registered events in the next 3 days."}</div>
    </div>
    <div className="top" style={{marginBottom:10}}><h2>Upcoming this week</h2><button className="link" onClick={()=>go("browse")}>See all activities</button></div>
    <div className="grid">{week.slice(0,3).map(a=><EvCard key={a.id} a={a} open={open}/>)}</div>
  </>;
}

function Browse({open,initialQ}){
  const [q,setQ]=useState(initialQ||"");
  const [cats,setCats]=useState([]);
  const [when,setWhen]=useState("any");
  const [orgs,setOrgs]=useState([]);
  const [openOnly,setOpenOnly]=useState(false);
  const tog=(arr,set,v)=>set(arr.includes(v)?arr.filter(x=>x!==v):[...arr,v]);
  const list=useMemo(()=>ACTS.filter(a=>!a.past).filter(a=>
    (!q||(a.t+" "+a.org+" "+a.loc+" "+a.cat).toLowerCase().includes(q.toLowerCase()))&&
    (!cats.length||cats.includes(a.cat))&&(!orgs.length||orgs.includes(a.org))&&(!openOnly||a.taken<a.seats)&&
    (when==="any"||(when==="week"?daysTo(a.d)<=7:daysTo(a.d)<=30))
  ),[q,cats,when,orgs,openOnly]);
  const clear=()=>{setQ("");setCats([]);setOrgs([]);setWhen("any");setOpenOnly(false)};
  return <>
    <div className="top"><div><h1>Events</h1><p className="sub">Find activities by type, date, host, or open spots.</p></div></div>
    <input className="in" aria-label="Search" placeholder="Search by title, venue, or host…" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:16}}/>
    <div className="filters">
      <div className="card">
        <fieldset><legend>Category</legend>{Object.keys(CATS).map(c=><label key={c}><input type="checkbox" checked={cats.includes(c)} onChange={()=>tog(cats,setCats,c)}/>{c}</label>)}</fieldset>
        <fieldset><legend>When</legend>{[["any","Any time"],["week","This week"],["month","This month"]].map(([v,l])=><label key={v}><input type="radio" name="when" checked={when===v} onChange={()=>setWhen(v)}/>{l}</label>)}</fieldset>
        <fieldset><legend>Availability</legend><label><input type="checkbox" checked={openOnly} onChange={e=>setOpenOnly(e.target.checked)}/>Open spots only</label></fieldset><fieldset><legend>Organization</legend>{ORGS.map(o=><label key={o}><input type="checkbox" checked={orgs.includes(o)} onChange={()=>tog(orgs,setOrgs,o)}/>{o}</label>)}</fieldset>
        <button className="btn alt" onClick={clear}>Clear filters</button>
      </div>
      <div>
        <p className="meta" aria-live="polite">Showing {list.length} of {ACTS.filter(a=>!a.past).length} activities</p>
        {list.length===0 && <div className="card">No activities match. Clear a filter to see more.</div>}
        <div className="evgrid">{list.map(a=><EvCard key={a.id} a={a} open={open}/>)}</div>
      </div>
    </div>
  </>;
}

function Detail({a,regs,reminders,register,unregister,remind,back,preview,backLabel}){
  const joined=regs.includes(a.id), left=a.seats-a.taken-(joined?1:0), full=left<=0&&!joined;
  const [posts,setPosts]=useState([]);
  const [txt,setTxt]=useState("");
  const c=CATS[a.cat].c;
  const tags=[a.cat,a.org,a.loc==="Online"?"Online":"On campus"];
  const crew=a.crew?teamOf(a.org).filter(p=>a.crew.includes(p.name)):teamOf(a.org);
  const first=a.desc.split(/(?<=[.!?])\s/)[0], lead=first!==a.desc&&first.length<=160?first:"";
  return <div className="evpage">
    <button className="link" onClick={back}>{backLabel||"← Back to events"}</button>
    {preview&&<div className="previewbar">Preview: this is how students see this event. Registration is turned off here.</div>}
    <div className="banner" style={{color:c,background:`linear-gradient(120deg,color-mix(in srgb,${c} 26%,var(--card)),color-mix(in srgb,${c} 5%,var(--card)))`}}><Ic c={a.cat}/><span className="serif">{a.cat}</span></div>
    <h1>{a.t}</h1>
    <p className="host"><u>{a.org}</u> · {a.loc}</p>
    {lead&&<p style={{margin:"6px 0 18px"}}>{lead}</p>}
    <div className="rsvp">
      <div><b>{fmtLong(a.d)} · {a.time}</b><span className="meta"> &nbsp;{a.taken+(joined?1:0)} RSVP'd · {Math.max(left,0)} seats left</span></div>
      <div className="acts2">
        {!a.past&&<button className="btn alt" disabled={preview} onClick={()=>remind(a)}>{reminders.includes(a.id)?"Reminder set ✓":"Add reminder"}</button>}
        {a.past?<span className="meta">This event has ended</span>:joined?<button className="btn" onClick={()=>unregister(a)}>Cancel RSVP</button>:<button className="btn" disabled={full||preview} onClick={()=>register(a)}>{full?"Event is full":"RSVP"}</button>}
      </div>
    </div>
    <div className="dgrid">
      <aside><b>Key themes</b><div className="chips">{tags.map(t=><span className="chip" key={t}>{t}</span>)}</div></aside>
      <section><h2>About this event</h2><p style={{whiteSpace:"pre-line"}}>{a.desc}</p>
        <dl className="dl"><dt>Date</dt><dd>{fmtLong(a.d)}, 2026</dd><dt>Time</dt><dd>{a.time}</dd><dt>Venue</dt><dd>{a.loc}</dd><dt>Hosted by</dt><dd>{a.org}</dd><dt>Capacity</dt><dd>{a.seats} seats</dd></dl>
      </section>
    </div>
    <div className="disc"><div className="top" style={{marginBottom:10}}><h3>Discussions</h3>{!joined&&!a.past&&<button className="btn alt" style={{width:"auto"}} disabled={full||preview} onClick={()=>register(a)}>Join event to add discussion</button>}</div>
      {posts.length===0&&<p className="meta" style={{textAlign:"center",margin:"8px 0"}}>No discussions are currently posted.</p>}
      {posts.map((p,i)=><div className="note" key={i}><span className="av" style={{width:32,height:32,fontSize:14,background:AV[0],margin:0}}>Y</span><div><b>You</b><div>{p}</div></div></div>)}
      {joined&&<div style={{display:"flex",gap:8,marginTop:10}}><input className="in" placeholder="Ask a question or share a tip…" value={txt} onChange={e=>setTxt(e.target.value)}/><button className="btn" style={{width:"auto"}} disabled={!txt.trim()} onClick={()=>{setPosts([...posts,txt.trim()]);setTxt("")}}>Post</button></div>}
    </div>
    <h2 style={{textAlign:"center",fontSize:30,margin:"36px 0 18px"}}>Organizers</h2>
    <Team list={crew} empty="The organizers have not been listed yet."/>
    <p style={{textAlign:"center",margin:"28px 0 8px"}}><a className="btn" style={{width:"auto",display:"inline-block",textDecoration:"none"}} href={`mailto:${contactOf(a.org)}?subject=${encodeURIComponent(a.t)}`}>Contact us</a></p>
  </div>;
}

function Mine({regs,open,feedback,sendFeedback}){
  const [tab,setTab]=useState("up");
  const [fb,setFb]=useState(null);
  const [rate,setRate]=useState(0);
  const [txt,setTxt]=useState("");
  const up=ACTS.filter(a=>regs.includes(a.id)&&!a.past&&daysTo(a.d)>=0);
  const past=ACTS.filter(a=>regs.includes(a.id)&&(a.past||daysTo(a.d)<0));
  const list=tab==="up"?up:past;
  return <>
    <div className="top"><div><h1>My activities</h1><p className="sub">Everything you've registered for, in one place.</p></div></div>
    <Calendar regs={regs} open={open}/>
    <div className="tabs"><button className={tab==="up"?"on":""} onClick={()=>setTab("up")}>Upcoming ({up.length})</button><button className={tab==="past"?"on":""} onClick={()=>setTab("past")}>Past ({past.length})</button></div>
    {list.length===0 && <div className="card">Nothing here yet. Browse activities and register to see them here.</div>}
    {list.map(a=>(
      <div key={a.id}>
        <div className="card row">
          <span className="ic"><Ic c={a.cat}/></span>
          <button className="grow" style={{background:"none",border:0,textAlign:"left",padding:0}} onClick={()=>open(a.id)}><h3>{a.t}</h3><span className="meta">{fmt(a.d)} · {a.time.split(" – ")[0]} · {a.loc.split(",")[0]}</span></button>
          {tab==="up" ? <span className="pill">Confirmed</span> :
            feedback[a.id] ? <span className="pill">Feedback sent</span> : <button className="btn alt" style={{width:"auto"}} onClick={()=>{setFb(fb===a.id?null:a.id);setRate(0);setTxt("")}}>Give feedback</button>}
        </div>
        {fb===a.id && <div className="card" style={{marginBottom:10}}>
          <div className="stars" role="radiogroup" aria-label="Rating">{[1,2,3,4,5].map(n=><button key={n} aria-label={n+" stars"} onClick={()=>setRate(n)}>{n<=rate?"★":"☆"}</button>)}</div>
          <textarea className="in" rows="3" placeholder="What worked and what could be better?" value={txt} onChange={e=>setTxt(e.target.value)}/>
          <button className="btn" style={{marginTop:8,width:"auto"}} disabled={!rate} onClick={()=>{sendFeedback(a.id,rate,txt);setFb(null)}}>Send feedback</button>
        </div>}
      </div>))}
  </>;
}

const AV=["#188038","#c5221f","#00796b","#8430ce","#b45309","#1a73e8"];
function Orgs({follows,toggle,open}){
  const [o,setO]=useState(null);
  const [tab,setTab]=useState("About");
  if(!o) return <OrgList follows={follows} toggle={toggle} pick={x=>{setO(x);setTab("About")}}/>;
  const i=ORGS.indexOf(o), f=follows.includes(o);
  const members=(ORGPROF[o]||{}).followers||0;
  const up=ACTS.filter(a=>a.org===o&&!a.past), past=ACTS.filter(a=>a.org===o&&a.past);
  const ev=a=><button key={a.id} className="ev" onClick={()=>open(a.id)}><span className="av em" style={{width:96,height:96}}><Ic c={a.cat}/></span><span className="meta">{fmt(a.d)} 2026</span><b>Free registration</b><u>{a.t}</u><span className="meta">{o}</span></button>;
  const evs=l=>l.length?<div className="evs">{l.map(ev)}</div>:<p className="about"><b>{tab==="Upcoming events"?"There are currently no upcoming events. Please check again soon.":"No past events yet."}</b></p>;
  return <>
    <button className="link" onClick={()=>setO(null)}>← All organizations</button>
    <h1>{o}</h1><p className="sub">{members} members</p>
    <div className="band"><button className={f?"btn alt":"btn"} onClick={()=>toggle(o)}>{f?"Following ✓":"Join us"}</button></div>
    <div className="orgtabs" role="tablist">{["About","Upcoming events","Past events","Organizers"].map(t=><button key={t} className={tab===t?"on":""} onClick={()=>setTab(t)}>{t}</button>)}</div>
    <h2 style={{fontSize:28,marginBottom:16}}>{tab}</h2>
    {tab==="About"&&<OrgAbout o={o}/>}
    {tab==="Upcoming events"&&evs(up)}
    {tab==="Past events"&&evs(past)}
    {tab==="Organizers"&&<Team list={teamOf(o)} empty="This organization has not listed its organizers yet."/>}
  </>;
}
function OrgList({follows,toggle,pick}){
  const info={"DCISM":"Department of Computer, Information Sciences and Mathematics.","CISCO":"USC Computer and Information Sciences Council: tutorials, fellowship, and events for DCISM students.","Microsoft Student Community - SC":"Student tech community that co-hosted the Mini Demo Fair with CISCO.","GDGoC-USC":"Google Developer Groups on Campus at the University of San Carlos.","USC Warrior's Arena":"Community hosting committee workshops and talks with invited speakers.","Student Council":"Student government: seminars, fairs, and campus-wide programs.","Cultural Arts Guild":"Dance, music, and cultural exchange events.","Varsity Sports Council":"Intramurals and sports events."};
  return <>
    <div className="top"><div><h1>Organizations</h1><p className="sub">Follow an organization to see its new activities.</p></div></div>
    <div className="grid">{ORGS.map(o=>(
      <div className="card" key={o}><span className="av" style={{width:56,height:56,fontSize:24,background:AV[ORGS.indexOf(o)%6],margin:"0 0 10px"}}>{o[0]}</span><h3><button className="link" style={{margin:0,fontSize:18,textDecoration:"none"}} onClick={()=>pick(o)}>{o}</button></h3><p className="meta">{(ORGPROF[o]||{}).tagline||info[o]||ORGMETA[o]||""}</p><p className="meta">{ACTS.filter(a=>a.org===o&&!a.past).length} upcoming activities</p>
        <button className={follows.includes(o)?"btn alt":"btn"} onClick={()=>toggle(o)}>{follows.includes(o)?"Following ✓":"Follow"}</button></div>))}</div>
  </>;
}

function Calendar({regs,open}){
  const [m,setM]=useState(new Date());
  const [all,setAll]=useState(false);
  const y=m.getFullYear(), mo=m.getMonth();
  const first=new Date(y,mo,1).getDay(), n=new Date(y,mo+1,0).getDate();
  const cells=[...Array(first).fill(null),...Array.from({length:n},(_,i)=>i+1)];
  const key=d=>`${y}-${String(mo+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
  const on=d=>ACTS.filter(a=>a.d===key(d)&&(all||regs.includes(a.id)));
  return <div className="card cal">
    <div className="calh"><button aria-label="Previous month" onClick={()=>setM(new Date(y,mo-1,1))}>‹</button><h2>{m.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</h2><button aria-label="Next month" onClick={()=>setM(new Date(y,mo+1,1))}>›</button>
      <label className="calopt"><input type="checkbox" checked={all} onChange={e=>setAll(e.target.checked)}/>Show all campus events</label></div>
    <div className="calg">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><span key={d} className="dow">{d}</span>)}
      {cells.map((d,i)=><div key={i} className={"day"+(d?"":" blank")+(d&&key(d)===TODAY?" today":"")}>
        {d&&<span className="dn">{d}</span>}
        {d&&on(d).map(a=><button key={a.id} className={"chipev"+(regs.includes(a.id)?" mine":"")} style={{"--c":CATS[a.cat].c}} title={a.t} onClick={()=>open(a.id)}>{a.t}</button>)}
      </div>)}</div>
    <p className="meta" style={{margin:"12px 0 0"}}>Solid chips are activities you registered for. Click one to open it.</p>
  </div>;
}

function Profile({user,profile,setProfile,regs,follows,fb}){
  const [edit,setEdit]=useState(false);
  const [d,setD]=useState(profile);
  const attended=ACTS.filter(a=>regs.includes(a.id)&&(a.past||daysTo(a.d)<0)).length;
  const upcoming=ACTS.filter(a=>regs.includes(a.id)&&!a.past).length;
  const F=(k,l)=><label key={k}>{l}<input className="in" disabled={!edit} value={d[k]||""} onChange={e=>setD({...d,[k]:e.target.value})}/></label>;
  return <>
    <div className="top"><div><h1>Profile</h1><p className="sub">Your student account and participation.</p></div></div>
    <div className="card prof"><span className="av" style={{width:72,height:72,fontSize:30,background:AV[0],margin:0}}>{user[0].toUpperCase()}</span><div><h2>{user}</h2><span className="meta">{profile.email}</span></div></div>
    <div className="stats">
      <div className="card stat"><b>{attended}</b>Activities attended</div>
      <div className="card stat"><b>{upcoming}</b>Upcoming registered</div>
      <div className="card stat"><b>{follows.length}</b>Organizations followed</div>
      <div className="card stat"><b>{Object.keys(fb).length}</b>Feedback given</div>
    </div>
    <div className="card"><h3>Student details</h3>
      <div className="fgrid">{F("id","Student ID")}{F("program","Program")}{F("year","Year level")}</div>
      {edit?<button className="btn" style={{width:"auto"}} onClick={()=>{setProfile(d);setEdit(false)}}>Save changes</button>:<button className="btn alt" style={{width:"auto"}} onClick={()=>{setD(profile);setEdit(true)}}>Edit details</button>}
    </div>
  </>;
}
function Notifs({items,onPick}){
  return <>
    <div className="top"><div><h1>Notifications</h1><p className="sub">Reminders and updates. Click one to open the activity.</p></div></div>
    {items.length===0&&<div className="card">No notifications yet.</div>}
    {items.map((n,i)=><button className={"note nb"+(n.u?" unread":"")} key={i} onClick={()=>onPick(n,i)}><span className="nic" aria-hidden><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8 M10 20a2 2 0 0 0 4 0"/></svg></span><span style={{flex:1}}><span style={{display:"block"}}>{n.m}</span><span className="meta">{n.w}</span></span>{n.a&&<span aria-hidden>›</span>}</button>)}
  </>;
}

const PARTS={}, FBK={};
const partsOf=a=>PARTS[a.id]||[];
const to12=t=>{if(!t)return"";let [h,m]=t.split(":").map(Number);const ap=h>=12?"PM":"AM";h=h%12||12;return `${h}:${String(m).padStart(2,"0")} ${ap}`};
const to24=s=>{const m=/(\d+):(\d+)\s*(AM|PM)/.exec(s||"");if(!m)return"";let h=+m[1]%12;if(m[3]==="PM")h+=12;return `${String(h).padStart(2,"0")}:${m[2]}`};
const avgOf=l=>l.length?l.reduce((s,x)=>s+x.r,0)/l.length:0;
const stars=r=>"★".repeat(r)+"☆".repeat(5-r);

const ORGTEAM={};
const teamOf=o=>ORGTEAM[o]||[];
const FIXED=[]; // listed organizations keep their preset organizers
const ORGPROF={};
const contactOf=o=>(ORGPROF[o]||{}).contact||"";
function Team({list,empty}){
  return list.length?<div className="people">{list.map((p,k)=><div key={k}><span className="av" style={{width:84,height:84,fontSize:36,background:AV[(k+p.name.length)%6]}}>{p.name[0]}</span><p style={{margin:"8px 0 0",fontWeight:700}}>{p.name}</p><span className="meta">{p.role}</span></div>)}</div>:<p className="meta" style={{textAlign:"center"}}>{empty}</p>;
}
function OrgAbout({o}){
  const p=ORGPROF[o]||{}, ct=contactOf(o);
  return <div className="about">
    {p.tagline&&<p><b>{p.tagline}</b></p>}
    <p>{p.about||`${o} has not written its description yet.`}</p>
    {p.vision&&<p><b>Vision</b><br/>{p.vision}</p>}
    {p.mission&&<p><b>Mission</b><br/>{p.mission}</p>}
    {p.office&&<p><b>Where to find us</b><br/>{p.office}</p>}
    {(p.link||ct)&&<p className="meta">{p.link&&/^https?:\/\//i.test(p.link)&&<a href={p.link} target="_blank" rel="noopener noreferrer" style={{color:"var(--blue)"}}>Visit our page</a>}{p.link&&ct&&" · "}{ct&&<a href={`mailto:${ct}`} style={{color:"var(--blue)"}}>{ct}</a>}</p>}
  </div>;
}
function OrgRow({a,c}){
  const t=c.total(a);
  return <div className="card row orow">
    <span className="ic"><Ic c={a.cat}/></span>
    <div className="grow"><h3>{a.t}</h3><span className="meta">{fmt(a.d)}, 2026 · {a.time.split(" – ")[0]} · {a.loc.split(",")[0]}</span>
      <div className="bar"><i style={{width:Math.min(100,t/a.seats*100)+"%"}}/></div><span className="meta">{t} of {a.seats} registered</span>{t>=a.seats?<span className="pill" style={{marginLeft:8}}>Full</span>:t/a.seats>=.8&&<span className="pill" style={{marginLeft:8}}>Almost full</span>}</div>
    <div className="oacts"><button className="btn alt sm" onClick={()=>c.go("prev",a.id)}>Preview</button>{!a.past&&<button className="btn alt sm" onClick={()=>c.go("form",a.id)}>Edit</button>}<button className="btn alt sm" onClick={()=>c.go("parts",a.id)}>Participants</button>{a.past&&<button className="btn alt sm" onClick={()=>c.go("fbk",a.id)}>Feedback</button>}</div>
  </div>;
}
function OrgDash({c}){
  const up=c.mine.filter(a=>!a.past);
  const rs=c.mine.flatMap(c.ratings);
  const regs=c.mine.reduce((s,a)=>s+c.total(a),0);
  return <>
    <div className="top"><div><h1>Welcome, {c.me.name.split(" ")[0]}</h1><p className="sub">{c.me.position}, {c.me.org}</p></div><button className="btn" style={{width:"auto"}} onClick={()=>c.go("form")}>Post an event</button></div>
    <div className="stats">
      <div className="card stat"><b>{c.mine.length}</b>Events posted</div>
      <div className="card stat"><b>{up.length}</b>Upcoming</div>
      <div className="card stat"><b>{regs}</b>Total registrations</div>
      <div className="card stat"><b>{rs.length?avgOf(rs).toFixed(1):"–"}</b>Average rating</div>
    </div>
    <h2 style={{fontSize:22,marginBottom:12}}>Upcoming events</h2>
    {up.length===0?<div className="card">No upcoming events yet. Post one to start taking registrations.</div>:up.slice(0,4).map(a=><OrgRow key={a.id} a={a} c={c}/>)}
    {up.length>4&&<button className="link" onClick={()=>c.go("events")}>See all events</button>}
    {(()=>{const l=c.mine.filter(a=>a.past).flatMap(a=>c.ratings(a).map(x=>({...x,e:a.t}))).slice(-3).reverse();return l.length?<><h2 style={{fontSize:22,margin:"24px 0 12px"}}>Latest feedback</h2>{l.map((x,i)=><div className="card" key={i} style={{marginBottom:10}}><b style={{color:"var(--blue)"}}>{stars(x.r)}</b> <span className="meta">· {x.e}</span><p style={{margin:"6px 0 0"}}>{x.t||<span className="meta">No comment.</span>}</p></div>)}</>:null})()}
  </>;
}
function OrgEvents({c}){
  const [tab,setTab]=useState("up");
  const up=c.mine.filter(a=>!a.past), past=c.mine.filter(a=>a.past).reverse();
  const l=tab==="up"?up:past;
  return <>
    <div className="top"><div><h1>My events</h1><p className="sub">Events posted by {c.me.org}.</p></div><button className="btn" style={{width:"auto"}} onClick={()=>c.go("form")}>Post an event</button></div>
    <div className="tabs"><button className={tab==="up"?"on":""} onClick={()=>setTab("up")}>Upcoming ({up.length})</button><button className={tab==="past"?"on":""} onClick={()=>setTab("past")}>Past ({past.length})</button></div>
    {l.length===0&&<div className="card">Nothing here yet.</div>}
    {l.map(a=><OrgRow key={a.id} a={a} c={c}/>)}
  </>;
}
function EventForm({c}){
  const a=c.ev, edit=!!a;
  const [t0,t1]=a?a.time.split(" – "):["",""];
  const [f,setF]=useState({t:a?a.t:"",cat:a?a.cat:"Seminar",d:a?a.d:"",st:to24(t0),en:to24(t1),loc:a?a.loc:"",desc:a?a.desc:"",seats:a?String(a.seats):"",crew:a&&a.crew?a.crew:teamOf(c.me.org).map(p=>p.name)});
  const [err,setErr]=useState("");
  const set=k=>e=>setF({...f,[k]:e.target.value});
  const [pv,setPv]=useState(false);
  const save=async e=>{
    e.preventDefault();
    if(!f.t.trim()||!f.d||!f.st||!f.en||!f.loc.trim()||!f.desc.trim()) return setErr("Fill in every field.");
    if(f.d<TODAY) return setErr("Choose a date today or later.");
    if(f.en<=f.st) return setErr("The end time must be after the start time.");
    const n=Number(f.seats);
    if(!Number.isInteger(n)||n<1) return setErr("The registration limit must be a whole number of at least 1.");
    if(edit&&n<c.total(a)) return setErr(`The limit can't be lower than the current ${c.total(a)} sign-ups.`);
    const body={title:f.t.trim(),category:f.cat,event_date:f.d,start_time:f.st,end_time:f.en,venue:f.loc.trim(),description:f.desc.trim(),seats:n,crew:JSON.stringify(f.crew)};
    let row;
    if(!await c.run(async()=>{row=await api(edit?`/activities/${a.id}`:"/activities",edit?"PUT":"POST",body)},edit?"Event updated":"Event posted")) return;
    if(edit) c.go("events"); else {c.onPost({id:row.id,t:row.title,org:c.me.org});c.go("prev",row.id)}
  };
  const tmp={id:a?a.id:0,t:f.t.trim()||"Untitled event",cat:f.cat,d:f.d||TODAY,time:(f.st&&f.en)?`${to12(f.st)} – ${to12(f.en)}`:"Time to be announced",loc:f.loc.trim()||"Venue to be announced",org:c.me.org,seats:Number(f.seats)||1,taken:a?a.taken:0,desc:f.desc.trim()||"No description yet.",past:false,crew:f.crew};
  if(pv) return <Detail a={tmp} regs={[]} reminders={[]} register={()=>{}} unregister={()=>{}} remind={()=>{}} back={()=>setPv(false)} backLabel="← Back to editing" preview/>;
  return <>
    <button className="link" onClick={()=>c.go("events")}>← Back to my events</button>
    <div className="top"><div><h1>{edit?"Edit event":"Post an event"}</h1><p className="sub">{edit?"Update the details students see.":"Announcements, seminars, and workshops all use this form."}</p></div></div>
    <form className="card frm" onSubmit={save} noValidate>
      <label className="full">Title<input className="in" value={f.t} maxLength={80} onChange={set("t")} placeholder="e.g. Intro to Web Development Workshop"/></label>
      <label>Category<select className="in" value={f.cat} onChange={set("cat")}>{Object.keys(CATS).map(k=><option key={k}>{k}</option>)}</select></label>
      <label>Date<input className="in" type="date" min={TODAY} value={f.d} onChange={set("d")}/></label>
      <label>Start time<input className="in" type="time" value={f.st} onChange={set("st")}/></label>
      <label>End time<input className="in" type="time" value={f.en} onChange={set("en")}/></label>
      <label>Venue<input className="in" value={f.loc} maxLength={80} onChange={set("loc")} placeholder="e.g. AVR Hall"/></label>
      <label>Registration limit{edit&&<span className="meta"> (currently {c.total(a)} registered)</span>}<input className="in" type="number" min="1" value={f.seats} onChange={set("seats")} placeholder="Maximum sign-ups"/></label>
      <label className="full">Description<textarea className="in" rows="5" maxLength={1500} value={f.desc} onChange={set("desc")} placeholder="What will happen, who it is for, what to bring."/></label>
      <fieldset className="full crew"><legend>Organizers for this event</legend>
        {teamOf(c.me.org).map(p=><label key={p.name}><input type="checkbox" checked={f.crew.includes(p.name)} onChange={e=>setF({...f,crew:e.target.checked?[...f.crew,p.name]:f.crew.filter(n=>n!==p.name)})}/> {p.name} <span className="meta">{p.role}</span></label>)}
        {!FIXED.includes(c.me.org)&&<span className="meta">Add or edit people in Profile.</span>}</fieldset>
      {err&&<div className="err full" role="alert">{err}</div>}
      <div className="full" style={{display:"flex",gap:10}}><button className="btn" style={{width:"auto"}}>{edit?"Save changes":"Post event"}</button><button type="button" className="btn alt" style={{width:"auto"}} onClick={()=>setPv(true)}>Preview</button><button type="button" className="btn alt" style={{width:"auto"}} onClick={()=>c.go("events")}>Cancel</button></div>
    </form>
  </>;
}
function Participants({c}){
  const a=c.ev;
  const [q,setQ]=useState(""), [cf,setCf]=useState(null), [all,setAll]=useState(false);
  const list=[...partsOf(a).map((p,i)=>({...p,i})),...(c.self(a)?[{n:c.student.name+" (you, demo student)",id:c.student.id||"–",e:c.student.email||"",self:true}]:[])];
  const shown=list.filter(p=>(p.n+p.id+p.e).toLowerCase().includes(q.toLowerCase()));
  const vis=all?shown:shown.slice(0,20);
  const remove=p=>{setCf(null);c.run(()=>api(`/activities/${a.id}/participants/${p.uid}`,"DELETE"),"Participant removed")};
  return <>
    <button className="link" onClick={()=>c.go("events")}>← Back to my events</button>
    <div className="top"><div><h1>Participants</h1><p className="sub">{a.t} · {fmt(a.d)}, 2026</p></div></div>
    <div className="card" style={{marginBottom:14}}><b>{c.total(a)} of {a.seats} registered</b><div className="bar"><i style={{width:Math.min(100,c.total(a)/a.seats*100)+"%"}}/></div><span className="meta">{Math.max(a.seats-c.total(a),0)} seats left</span></div>
    <input className="in" aria-label="Search participants" placeholder="Search by name, student ID, or email…" value={q} onChange={e=>setQ(e.target.value)} style={{marginBottom:12}}/>
    <div className="card" style={{padding:0,overflowX:"auto"}}>
      <table className="tbl"><thead><tr><th>Name</th><th>Student ID</th><th>Email</th><th></th></tr></thead>
        <tbody>{vis.map((p,k)=><tr key={k}><td>{p.n}</td><td>{p.id}</td><td>{p.e}</td><td style={{textAlign:"right",whiteSpace:"nowrap"}}>{cf===k?<><span className="meta">Remove? </span><button className="btn sm" onClick={()=>remove(p)}>Yes</button> <button className="btn alt sm" onClick={()=>setCf(null)}>No</button></>:<button className="btn alt sm" onClick={()=>setCf(k)}>Remove</button>}</td></tr>)}</tbody></table>
      {shown.length===0&&<p className="meta" style={{padding:16,margin:0}}>No participants found.</p>}
    </div>
    {!all&&shown.length>20&&<p style={{textAlign:"center"}}><button className="link" onClick={()=>setAll(true)}>Show all {shown.length}</button></p>}
  </>;
}
function FeedbackView({c}){
  const a=c.ev, rs=c.ratings(a);
  return <>
    <button className="link" onClick={()=>c.go("events")}>← Back to my events</button>
    <div className="top"><div><h1>Feedback</h1><p className="sub">{a.t} · {fmt(a.d)}, 2026</p></div></div>
    <div className="stats"><div className="card stat"><b>{rs.length?avgOf(rs).toFixed(1):"–"}</b>Average score (out of 5)</div><div className="card stat"><b>{rs.length}</b>Responses</div></div>
    {rs.length===0&&<div className="card">No feedback yet. Students can rate this event from My activities.</div>}
    {[5,4,3,2,1].filter(n=>rs.some(x=>x.r===n)).map(n=><div className="meta" key={n} style={{margin:"4px 0"}}>{stars(n)} · {rs.filter(x=>x.r===n).length}</div>)}
    <div style={{marginTop:14}}>{rs.map((x,i)=><div className="card" key={i} style={{marginBottom:10}}><b style={{color:"var(--blue)"}}>{stars(x.r)}</b> <span className="meta">· {x.n}</span><p style={{margin:"6px 0 0"}}>{x.t||<span className="meta">No comment.</span>}</p></div>)}</div>
  </>;
}
function OrgProfile({c}){
  const me=c.me, locked=FIXED.includes(me.org), team=teamOf(me.org), prof=ORGPROF[me.org]||{};
  const rs=c.mine.flatMap(c.ratings);
  const regs=c.mine.reduce((s,a)=>s+c.total(a),0);
  const [pe,setPe]=useState(false);
  const [pd,setPd]=useState({});
  const [ae,setAe]=useState(false);
  const [d,setD]=useState(me);
  const [nm,setNm]=useState(""), [nr,setNr]=useState("");
  const [ei,setEi]=useState(null);
  const [sec,setSec]=useState("page");
  const startPage=()=>{setPd({tagline:prof.tagline||"",office:prof.office||"",about:prof.about||"",vision:prof.vision||"",mission:prof.mission||"",link:prof.link||"",contact:prof.contact||contactOf(me.org)});setPe(true)};
  const savePage=()=>{
    if(pd.link&&!/^https?:\/\//i.test(pd.link.trim())) return c.say("The link must start with http:// or https://");
    c.run(()=>api("/organization","PUT",pd),"Organization page saved").then(ok=>ok&&setPe(false));
  };
  const reset=()=>{setEi(null);setNm("");setNr("")};
  const add=e=>{
    e.preventDefault();const p={name:nm.trim(),role:nr.trim()};
    if(!p.name||!p.role)return;
    c.run(()=>api("/organization/organizers"+(ei!==null?"/"+team[ei].id:""),ei!==null?"PUT":"POST",p),"Organizer saved").then(ok=>ok&&reset());
  };
  const del=i=>{reset();c.run(()=>api("/organization/organizers/"+team[i].id,"DELETE"),"Organizer removed")};
  const saveAcct=()=>{
    if(!d.name.trim()||!d.position.trim()) return c.say("Name and position are required");
    c.run(()=>api("/me","PUT",d),"Account saved").then(ok=>ok&&setAe(false));
  };
  const P=(k,l,rows)=><label className="full" key={k}>{l}{rows?<textarea className="in" rows={rows} maxLength={600} value={pd[k]||""} onChange={e=>setPd({...pd,[k]:e.target.value})}/>:<input className="in" maxLength={200} value={pd[k]||""} onChange={e=>setPd({...pd,[k]:e.target.value})}/>}</label>;
  const V=(l,v)=><div><span className="meta">{l}</span><p style={{margin:"2px 0 12px"}}>{v||<span className="meta">Not set</span>}</p></div>;
  return <>
    <div className="top"><div><h1>Profile</h1><p className="sub">Your organization, its organizers, and your account.</p></div><button className="btn alt" style={{width:"auto"}} onClick={()=>c.go("page")}>View public page</button></div>
    <div className="card prof"><span className="av" style={{width:72,height:72,fontSize:30,background:AV[ORGS.indexOf(me.org)%6],margin:0}}>{me.org[0]}</span><div><h2>{me.org}</h2><span className="meta">{me.type} · {me.name}, {me.position}</span></div></div>
    <div className="stats">
      <div className="card stat"><b>{c.mine.length}</b>Events posted</div>
      <div className="card stat"><b>{c.mine.filter(a=>!a.past).length}</b>Upcoming</div>
      <div className="card stat"><b>{regs}</b>Total registrations</div>
      <div className="card stat"><b>{rs.length?avgOf(rs).toFixed(1):"–"}</b>Average rating</div>
      <div className="card stat"><b>{team.length}</b>Organizers listed</div>
    </div>

    <div className="tabs">{[["page","Organization page"],["team",`Organizers (${team.length})`],["acct","Your account"]].map(([k,l])=><button key={k} className={sec===k?"on":""} onClick={()=>setSec(k)}>{l}</button>)}</div>

    {sec==="page"&&<div className="card">
      <div className="top" style={{marginBottom:8}}><div><h3>Organization page</h3><span className="meta">Shown to students on your page under Organizations.</span></div>{!pe&&<button className="btn alt sm" onClick={startPage}>Edit</button>}</div>
      {pe?<div className="frm" style={{padding:0}}>{P("tagline","Short tagline")}{P("office","Office or meeting place")}{P("about","About",3)}{P("vision","Vision",2)}{P("mission","Mission",2)}{P("link","Facebook or website link")}{P("contact","Contact email")}
        <div className="full" style={{display:"flex",gap:10}}><button className="btn sm" onClick={savePage}>Save</button><button className="btn alt sm" onClick={()=>setPe(false)}>Cancel</button></div></div>
        :[prof.tagline,prof.office,prof.about,prof.vision,prof.mission,prof.link].some(Boolean)?<>{[["Tagline",prof.tagline],["Office or meeting place",prof.office],["About",prof.about],["Vision",prof.vision],["Mission",prof.mission],["Link",prof.link],["Contact email",prof.contact||contactOf(me.org)]].filter(x=>x[1]).map(([l,v])=>V(l,v))}</>
        :<p style={{margin:"12px 0 4px"}}>Your page is still empty. Select Edit to add a tagline, description, vision and mission.</p>}
    </div>}

    {sec==="team"&&<div className="card">
      <h3>Organizers</h3><span className="meta">{locked?"These organizers are preset for listed organizations and can't be changed.":"These people appear on your organization page and on every event you post."}</span>
      <div style={{margin:"12px 0"}}>{team.length===0&&<p className="meta">No organizers listed yet.</p>}
        {team.map((p,i)=><div className="mem" key={i}><span className="av" style={{width:40,height:40,fontSize:16,background:AV[(i+p.name.length)%6],margin:0}}>{p.name[0]}</span><div className="grow"><b>{p.name}</b><div className="meta">{p.role}</div></div>{!locked&&<><button className="btn alt sm" onClick={()=>{setEi(i);setNm(p.name);setNr(p.role)}}>Edit</button>{p.name===me.name&&p.role===me.position?<span className="pill">You</span>:<button className="btn alt sm" onClick={()=>del(i)}>Remove</button>}</>}</div>)}</div>
      {!locked&&<form className="frm" style={{padding:0}} onSubmit={add}>
        <label>Name<input className="in" maxLength={60} value={nm} onChange={e=>setNm(e.target.value)} placeholder="Full name"/></label>
        <label>Role<input className="in" maxLength={60} value={nr} onChange={e=>setNr(e.target.value)} placeholder="e.g. Vice President"/></label>
        <div className="full"><button className="btn sm" disabled={!nm.trim()||!nr.trim()}>{ei!==null?"Save organizer":"Add organizer"}</button>{ei!==null&&<button type="button" className="btn alt sm" onClick={reset}>Cancel</button>}</div>
      </form>}
    </div>}

    {sec==="acct"&&<div className="card"><div className="top" style={{marginBottom:8}}><div><h3>Your account</h3><span className="meta">Officer in charge. The organization was set when you registered.</span></div>{!ae&&<button className="btn alt sm" onClick={()=>{setD(me);setAe(true)}}>Edit</button>}</div>
      <div className="fgrid">
        <label>Organization<input className="in" disabled value={me.org}/></label>
        <label>Email<input className="in" disabled value={me.email}/></label>
        <label>Officer in charge<input className="in" disabled={!ae} maxLength={60} value={d.name} onChange={e=>setD({...d,name:e.target.value})}/></label>
        <label>Position<input className="in" disabled={!ae} maxLength={60} value={d.position} onChange={e=>setD({...d,position:e.target.value})}/></label>
        <label>Organization type<select className="in" disabled={!ae} value={d.type} onChange={e=>setD({...d,type:e.target.value})}>{ORG_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>
      </div>
      {ae&&<div style={{display:"flex",gap:10}}><button className="btn sm" onClick={saveAcct}>Save changes</button><button className="btn alt sm" onClick={()=>setAe(false)}>Cancel</button></div>}
    </div>}
  </>;
}

function OrgPage({c}){
  const o=c.me.org;
  return <div className="evpage">
    <button className="link" onClick={()=>c.go("prof")}>← Back to profile</button>
    <div className="previewbar">Preview: your organization page as students see it.</div>
    <h1>{o}</h1><OrgAbout o={o}/>
    <h2 style={{margin:"24px 0 12px"}}>Upcoming events</h2>
    {c.mine.filter(a=>!a.past).map(a=><OrgRow key={a.id} a={a} c={c}/>)}
    {!c.mine.some(a=>!a.past)&&<p className="meta">No upcoming events.</p>}
    <h2 style={{margin:"24px 0 12px"}}>Organizers</h2><Team list={teamOf(o)} empty="No organizers listed yet."/>
  </div>;
}
function OrgApp({acct,onLogout,reload,onPost}){
  const regs=[], fb={}, student=null, setRegs=()=>{};
  const [view,setView]=useState("dash");
  const [tid,setTid]=useState(null);
  const [menu,setMenu]=useState(null);
  const [toast,setToast]=useState("");
  const me=acct, setMe=()=>{}, bump=()=>{};
  const say=m=>{setToast(m);setTimeout(()=>setToast(""),2400)};
  const go=(v,id=null)=>{setView(v);setTid(id);setMenu(null);window.scrollTo(0,0)};
  const mine=ACTS.filter(a=>a.org===me.org).sort((a,b)=>a.d.localeCompare(b.d));
  const self=a=>!!student&&regs.includes(a.id);
  const run=async(fn,msg)=>{try{await fn();await reload();say(msg);return true}catch(e){say(e.message);return false}};
  const c={run,me,setMe,mine,go,say,bump,self,total:a=>a.taken+(self(a)?1:0),student,regs,setRegs,onPost,ev:ACTS.find(a=>a.id===tid),
    ratings:a=>[...(FBK[a.id]||[]),...(fb[a.id]?[{r:fb[a.id].r,t:fb[a.id].t,n:"You"}]:[])]};
  const nav=[["dash","Dashboard"],["events","My events"],["form","Post event"],["prof","Profile"]];
  const cur=view==="page"?"prof":view==="parts"||view==="fbk"||view==="prev"||(view==="form"&&tid)?"events":view;
  return <div className="shell">
    <header className="hdr">
      <button className="brandb" onClick={()=>go("dash")}><span className="logo">LOGO</span><span className="serif">UniEngage</span><span className="rolebadge">Organizer</span></button>
      <nav aria-label="Organizer" className="hnav">{nav.map(([k,l])=><button key={k} className={cur===k?"on":""} onClick={()=>go(k)}>{l}</button>)}</nav>
      <div className="hrel" style={{marginLeft:"auto"}}><button className="av hav" aria-label="Account menu" onClick={()=>setMenu(menu?null:"user")}>{me.org[0].toUpperCase()}</button>
        {menu&&<div className="pop small"><div style={{padding:"8px 12px"}}><b>{me.name}</b><div className="meta">{me.position}, {me.org}</div></div><button className="pi" onClick={()=>go("prof")}>Profile</button><button className="pi" onClick={onLogout}>Log out</button></div>}</div>
    </header>
    {menu&&<div className="scrim" onClick={()=>setMenu(null)}/>}
    <main>
      {view==="dash"&&<OrgDash c={c}/>}
      {view==="events"&&<OrgEvents c={c}/>}
      {view==="form"&&<EventForm key={tid||"new"} c={c}/>}
      {view==="prev"&&c.ev&&<Detail key={tid} a={c.ev} regs={[]} reminders={[]} register={()=>{}} unregister={()=>{}} remind={()=>{}} back={()=>go("events")} backLabel="← Back to my events" preview/>}
      {view==="parts"&&c.ev&&<Participants key={tid} c={c}/>}
      {view==="fbk"&&c.ev&&<FeedbackView key={tid} c={c}/>}
      {view==="prof"&&<OrgProfile c={c}/>}
      {view==="page"&&<OrgPage c={c}/>}
    </main>
    {toast&&<div className="toast" role="status">{toast}</div>}
  </div>;
}

function hydrateOrgs(list,people){
  const names={};
  ORGS.splice(0,ORGS.length,...list.map(o=>o.name)); FIXED.splice(0);
  for(const k in ORGTEAM)delete ORGTEAM[k];
  for(const o of list){names[o.id]=o.name;ORGID[o.name]=o.id;ORGPROF[o.name]={...o,contact:o.contact||o.email||""};if(o.listed)FIXED.push(o.name)}
  for(const p of people)(ORGTEAM[names[p.organization_id]]=ORGTEAM[names[p.organization_id]]||[]).push(p);
  return names;
}
function App(){
  const [user,setUser]=useState(null);
  const [profile,setProfile]=useState({});
  const [acct,setAcct]=useState(null);
  const [ready,setReady]=useState(false);
  const [view,setView]=useState("dash");
  const [sel,setSel]=useState(null);
  const [regs,setRegs]=useState([]);
  const [rem,setRem]=useState([]);
  const [follows,setFollows]=useState([]);
  const [fb,setFb]=useState({});
  const [toast,setToast]=useState("");
  const [notes,setNotes]=useState([]);
  const [menu,setMenu]=useState(null);
  const [hq,setHq]=useState("");
  const [sq,setSq]=useState("");
  useEffect(()=>setNotes(ns=>{
    const add=ACTS.filter(a=>regs.includes(a.id)&&!a.past&&daysTo(a.d)>=0&&daysTo(a.d)<=3&&!ns.some(n=>n.a===a.id&&n.m.startsWith("Reminder: ")))
      .map(a=>({m:`Reminder: ${a.t} ${daysTo(a.d)?`starts in ${daysTo(a.d)} day(s)`:"is today"}.`,w:"Just now",a:a.id,u:1}));
    return add.length?[...add,...ns]:ns;
  }),[regs]);
  const say=m=>{setToast(m);setTimeout(()=>setToast(""),2400)};
  const load=async()=>{
    const d=await api("/state"), me=d.me, mine=d.registrations.map(x=>x.id);
    const names=hydrateOrgs(d.organizations,d.organizers);
    ACTS.splice(0,ACTS.length,...d.activities.map(a=>({id:a.id,t:a.title,cat:a.category,d:a.event_date,time:`${to12(a.start_time)} – ${to12(a.end_time)}`,loc:a.venue,org:a.organization,seats:a.seats,taken:a.taken-(mine.includes(a.id)?1:0),desc:a.description,past:!!a.past,crew:a.crew?JSON.parse(a.crew):undefined})));
    for(const k in PARTS)delete PARTS[k]; for(const k in FBK)delete FBK[k];
    for(const p of d.participants||[])(PARTS[p.activity_id]=PARTS[p.activity_id]||[]).push({n:p.name,id:p.student_id,e:p.email,uid:p.id});
    for(const x of d.feedback||[])(FBK[x.activity_id]=FBK[x.activity_id]||[]).push({r:x.rating,t:x.comment,n:x.name});
    setRegs(mine); setFollows(d.follows.map(i=>names[i]));
    setFb(Object.fromEntries(d.myFeedback.map(x=>[x.activity_id,{r:x.rating,t:x.comment}])));
    if(me.role==="organizer"){setUser(null);setAcct({name:me.name,email:me.email,position:me.position,org:names[me.org],type:d.organizations.find(o=>o.id===me.org).type})}
    else{setAcct(null);setUser(me.name);setProfile({email:me.email,id:me.student_id,program:me.program||"",year:me.year_level||""})}
  };
  useEffect(()=>{api("/organizations").then(l=>hydrateOrgs(l,[])).then(load).catch(()=>{}).finally(()=>setReady(true))},[]);
  const run=async(fn,msg)=>{try{await fn();await load();msg&&say(msg);return true}catch(e){say(e.message);return false}};
  const logout=()=>api("/logout","POST").then(()=>{setUser(null);setAcct(null);setNotes([]);setView("dash")});
  const open=id=>{setSel(id);setView("detail");setMenu(null);window.scrollTo(0,0)};
  const go=v=>{setView(v);setSel(null);setMenu(null);window.scrollTo(0,0)};
  const pick=(n,i)=>{setNotes(ns=>ns.map((x,k)=>k===i?{...x,u:0}:x));setMenu(null);n.a?open(n.a):go("notifs")};
  const push=(i,m,a)=>setNotes(n=>[{i,m,a,w:"Just now",u:1},...n]);
  if(!ready) return <p style={{padding:24}}>Loading…</p>;
  if(acct) return <OrgApp acct={acct} onLogout={logout} reload={load} onPost={x=>push("",`${x.org} posted a new activity: ${x.t}.`,x.id)}/>;
  if(!user) return <Auth onLogin={load}/>;
  const a=ACTS.find(x=>x.id===sel);
  const nav=[["dash","Dashboard"],["browse","Browse"],["mine","My activities"],["orgs","Organizations"],["notifs","Notifications"],["profile","Profile"]];
  return <div className="shell">
    <header className="hdr">
      <button className="brandb" onClick={()=>go("dash")}><span className="logo">LOGO</span><span className="serif">UniEngage</span></button>
      <nav aria-label="Main" className="hnav">{[["dash","Dashboard"],["browse","Events"],["mine","My activities"],["orgs","Organizations"]].map(([k,l])=><button key={k} className={(view===k||(view==="detail"&&k==="browse"))?"on":""} onClick={()=>go(k)}>{l}</button>)}</nav>
      <form className="hsearch" role="search" onSubmit={e=>{e.preventDefault();setSq(hq);go("browse")}}><Sm d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4"/><input aria-label="Search events" placeholder="Search events…" value={hq} onChange={e=>setHq(e.target.value)}/></form>
      <div className="hrel"><button className="hicon" aria-label="Notifications" onClick={()=>setMenu(menu==="bell"?null:"bell")}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8 M10 20a2 2 0 0 0 4 0"/></svg>{notes.some(n=>n.u)&&<span className="dot">{notes.filter(n=>n.u).length}</span>}</button>
        {menu==="bell"&&<div className="pop"><b style={{padding:"8px 12px",display:"block"}}>Notifications</b>{notes.slice(0,4).map((n,i)=><button key={i} className={"pi"+(n.u?" unread":"")} onClick={()=>pick(n,i)}>{n.m}<span className="meta">{n.w}</span></button>)}<button className="pi all" onClick={()=>go("notifs")}>View all notifications</button></div>}</div>
      <div className="hrel"><button className="av hav" aria-label="Account menu" onClick={()=>setMenu(menu==="user"?null:"user")}>{user[0].toUpperCase()}</button>
        {menu==="user"&&<div className="pop small"><div style={{padding:"8px 12px"}}><b>{user}</b><div className="meta">{profile.email}</div></div><button className="pi" onClick={()=>go("profile")}>Profile</button><button className="pi" onClick={()=>{setMenu(null);logout()}}>Log out</button></div>}</div>
    </header>
    {menu&&<div className="scrim" onClick={()=>setMenu(null)}/>}
    <main>
      {view==="dash"&&<Dashboard user={user} regs={regs} follows={follows} open={open} go={go}/>}
      {view==="browse"&&<Browse key={sq} open={open} initialQ={sq}/>}
      {view==="detail"&&a&&<Detail a={a} regs={regs} reminders={rem} back={()=>go("browse")}
        register={x=>run(()=>api(`/activities/${x.id}/register`,"POST"),"Registered").then(ok=>ok&&push("✅",`Your registration for ${x.t} is confirmed.`,x.id))}
        unregister={x=>run(()=>api(`/activities/${x.id}/register`,"DELETE"),"Registration cancelled")}
        remind={x=>{if(!rem.includes(x.id)){setRem([...rem,x.id]);push("🔔",`Reminder set for ${x.t}.`,x.id)}say("Reminder set")}}/>}
      {view==="mine"&&<Mine regs={regs} open={open} feedback={fb} sendFeedback={(id,r,t)=>run(()=>api(`/activities/${id}/feedback`,"POST",{rating:r,comment:t}),"Feedback sent")}/>}
      {view==="orgs"&&<Orgs open={open} follows={follows} toggle={o=>run(()=>api(`/organizations/${ORGID[o]}/follow`,follows.includes(o)?"DELETE":"POST"))}/>}
      {view==="notifs"&&<Notifs items={notes} onPick={pick}/>}
      {view==="profile"&&<Profile user={user} profile={profile} setProfile={p=>run(()=>api("/me","PUT",p),"Profile saved")} follows={follows} regs={regs} fb={fb}/>}
    </main>
    {toast&&<div className="toast" role="status">{toast}</div>}
  </div>;
}
export default App;
