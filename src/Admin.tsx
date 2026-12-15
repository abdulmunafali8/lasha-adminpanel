import {useEffect,useMemo,useState} from "react";
import {onAuthStateChanged,User} from "firebase/auth";
import {collection,doc,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,query,orderBy,limit,serverTimestamp,writeBatch} from "firebase/firestore";
import {auth,db} from "./firebase";
import {useLang} from "./i18n";
import {useLive} from "./hooks";
import SupportInbox from "./SupportInbox";

type Ts={toMillis():number}|undefined;
const when=(x:Ts)=>x?new Date(x.toMillis()).toLocaleString():"";
interface Cp{id:string;name:string;organizerName?:string;status?:string;isPrivate?:boolean;ownerId?:string;createdAt?:Ts;followers?:string[]}
interface Us{id:string;name:string;email:string;role:string;country?:string;region?:string;createdAt?:Ts;suspended?:boolean;deleted?:boolean}
interface Nt{id:string;title:string;body:string;createdAt?:Ts;targetUid?:string|null}
interface Lg{id:string;action:string;target?:string;detail?:string;createdAt?:Ts}
interface Ac{id:string;homePlayer:string;awayPlayer:string;createdAt?:Ts}
interface Sp{id:string;title:string;main?:boolean;impressions?:number;clicks?:number;cid?:string;cname?:string}
type Tab="h"|"c"|"u"|"n"|"s"|"l";

export default function Admin(){
const {t}=useLang();
const [user,setUser]=useState<User|null|undefined>(undefined);
const [ok,setOk]=useState<boolean|null>(null);
const [tab,setTab]=useState<Tab>("h");
const [msg,setMsg]=useState("");
const [qU,setQU]=useState("");
const [qC,setQC]=useState("");
const [notifMode,setNotifMode]=useState<"global"|"targeted">("global");
const [targetUid,setTargetUid]=useState("");
const [targetQ,setTargetQ]=useState("");
const [wipeBusy,setWipeBusy]=useState<string>("");
const [spStats,setSpStats]=useState<{total:number;imp:number;clk:number;top:Sp[]}>({total:0,imp:0,clk:0,top:[]});

useEffect(()=>onAuthStateChanged(auth,async u=>{
  setUser(u);
  if(u){ const s=await getDoc(doc(db,"users",u.uid)); setOk(s.data()?.role==="superadmin"); }
  else setOk(false);
}),[]);

const enabled=ok===true;
const comps=useLive<Cp>(useMemo(()=>enabled?query(collection(db,"competitions"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
const users=useLive<Us>(useMemo(()=>enabled?query(collection(db,"users"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
const nots=useLive<Nt>(useMemo(()=>enabled?query(collection(db,"notifications"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;
const logs=useLive<Lg>(useMemo(()=>enabled?query(collection(db,"adminLogs"),orderBy("createdAt","desc"),limit(100)):null,[enabled])).d;
const acts=useLive<Ac>(useMemo(()=>enabled?query(collection(db,"activity"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;

const [nt,setNt]=useState("");
const [nb,setNb]=useState("");

useEffect(()=>{
  if(!enabled||tab!=="h")return;
  (async()=>{
    let total=0,imp=0,clk=0;const all:Sp[]=[];
    for(const c of comps.slice(0,50)){
      try{
        const snap=await getDocs(collection(db,"competitions",c.id,"sponsors"));
        snap.docs.forEach(d=>{
          const x=d.data() as Sp;
          total++;
          imp+=Number(x.impressions||0);
          clk+=Number(x.clicks||0);
          all.push({...x,id:d.id,cid:c.id,cname:c.name});
        });
      }catch{/* skip */}
    }
    all.sort((a,b)=>(b.clicks||0)-(a.clicks||0));
    setSpStats({total,imp,clk,top:all.slice(0,10)});
  })();
},[enabled,tab,comps.length]);

const head=<header className="ch"><div className="chr"><a className="ib" href="#/">←</a><h1>{t.admin}</h1></div></header>;
if(user===undefined||ok===null)return<div className="app">{head}<p className="muted pad">{t.loading}</p></div>;
if(!user||!ok)return<div className="app">{head}<p className="toast">{t.adminOnly}</p></div>;

const log=(action:string,target?:string,detail?:string)=>addDoc(collection(db,"adminLogs"),{action,target:target??"",detail:detail??"",adminId:user.uid,createdAt:serverTimestamp()});
const run=async(f:()=>Promise<unknown>)=>{try{await f()}catch{setMsg(t.err)}};
const setStatus=(c:Cp,v:string)=>run(async()=>{await updateDoc(doc(db,"competitions",c.id),{status:v});await log("aStatus",c.name,v)});
const setRole=(u:Us,v:string)=>run(async()=>{await updateDoc(doc(db,"users",u.id),{role:v});if(v==="organizer")await setDoc(doc(db,"organizers",u.id),{name:u.name,country:u.country??"NG"},{merge:true});await log("aRole",u.email,v)});
const setSuspend=(u:Us,v:boolean)=>run(async()=>{await updateDoc(doc(db,"users",u.id),{suspended:v});await log("aSusp",u.email,v?"suspended":"reactivated")});

const wipeUser=(u:Us)=>run(async()=>{
  if(!confirm(`⚠️ Delete user "${u.name}" (${u.email})?\n\nThis will:\n• Delete their Firestore profile\n• Delete their organizer page\n• Delete their support chat\n• Mark their account as deleted (they can't sign in again)\n\nTheir Auth account (email/password) will remain until they try to sign in, then they'll be blocked.\n\nTheir tournaments (if any) will remain — delete them separately if needed.\n\nContinue?`))return;
  if(u.role==="superadmin"){setMsg("Cannot delete a superadmin");return}
  setWipeBusy(u.id);
  try{
    try{
      const msgs=await getDocs(collection(db,"supportChats",u.id,"messages"));
      const b=writeBatch(db);msgs.docs.forEach(d=>b.delete(d.ref));if(msgs.size)b.commit().catch(()=>{});
    }catch{}
    try{await deleteDoc(doc(db,"supportChats",u.id))}catch{}
    try{await deleteDoc(doc(db,"organizers",u.id))}catch{}
    await updateDoc(doc(db,"users",u.id),{
      deleted:true,suspended:true,name:"Deleted user",email:u.email,
      photoURL:null,region:null,country:null
    });
    await log("aDelUser",u.email,"wiped + marked deleted");
    setMsg("User deleted: "+u.email);
  }catch{setMsg(t.err)}
  finally{setWipeBusy("")}
});

const sendN=(e:React.FormEvent)=>{
  e.preventDefault();
  if(nt.trim().length<3||nb.trim().length<3)return setMsg(t.req);
  if(notifMode==="targeted"){
    if(!targetUid){setMsg("Select a target user");return}
  }
  run(async()=>{
    const data:Record<string,unknown>={
      title:nt.trim(),body:nb.trim(),authorId:user.uid,createdAt:serverTimestamp()
    };
    if(notifMode==="targeted")data.targetUid=targetUid;
    await addDoc(collection(db,"notifications"),data);
    await log(notifMode==="targeted"?"aNotifyOne":"aNotify",notifMode==="targeted"?targetUid:nt.trim());
    setNt("");setNb("");setTargetUid("");setTargetQ("");
    setMsg("Notification sent");
  });
};

const delN=(n:Nt)=>confirm(t.sure)&&run(async()=>{await deleteDoc(doc(db,"notifications",n.id));await log("aDel",n.title)});

const filteredUsers=users.filter(u=>{
  if(!qU.trim())return true;
  const ql=qU.toLowerCase();
  return (u.name||"").toLowerCase().includes(ql)||(u.email||"").toLowerCase().includes(ql)||(u.region||"").toLowerCase().includes(ql)
});
const filteredComps=comps.filter(c=>{
  if(!qC.trim())return true;
  const ql=qC.toLowerCase();
  return (c.name||"").toLowerCase().includes(ql)||(c.organizerName||"").toLowerCase().includes(ql)
});
const targetMatches=targetQ.trim()
  ?users.filter(u=>{
    const ql=targetQ.toLowerCase();
    return !u.deleted&&!u.suspended&&((u.name||"").toLowerCase().includes(ql)||(u.email||"").toLowerCase().includes(ql))
  }).slice(0,8)
  :[];

const tabs:[Tab,string][]=[["h","Overview"],["c",t.compsTab],["u",t.users],["n",t.notifs],["s",t.spInbox],["l",t.logs]];
const stats={
  users:users.filter(u=>!u.deleted).length,
  tournaments:comps.length,
  notifications:nots.length,
  recentUsers:users.filter(u=>!u.deleted&&u.createdAt&&(Date.now()-u.createdAt.toMillis())<7*24*3600*1000).length,
  recentComps:comps.filter(c=>c.createdAt&&(Date.now()-c.createdAt.toMillis())<7*24*3600*1000).length
};

return(<div className="app">{head}
{msg&&<p className="toast" role="alert" onClick={()=>setMsg("")}>{msg}</p>}
<div className="pills pad">{tabs.map(([k,l])=><button key={k} className={"pill"+(tab===k?" on":"")} onClick={()=>setTab(k)}>{l}</button>)}</div>
<div className="pad">
{tab==="h"&&<Overview stats={stats} users={users} comps={comps} spStats={spStats}/>}

{tab==="c"&&<>
  <input className="mt-in" placeholder="Search competition / organizer" value={qC} onChange={e=>setQC(e.target.value)} style={{marginBottom:12}}/>
  {filteredComps.length===0?<p className="muted">{t.none}</p>:filteredComps.map(c=><div key={c.id} className="prow">
    <div className="grow"><b>{c.name}</b><p className="muted">{c.organizerName}{c.isPrivate?" · "+t.priv:""}{c.createdAt?` · ${when(c.createdAt)}`:""}</p></div>
    <select className="sel2" value={c.status??"prep"} onChange={e=>setStatus(c,e.target.value)}>
      <option value="prep">{t.prep}</option><option value="run">{t.sRun}</option><option value="done">{t.sDone}</option>
    </select>
    <a className="ib sm" href={`#/competition/${c.id}`} aria-label={t.open_}>↗</a>
  </div>)}
</>}

{tab==="u"&&<>
  <input className="mt-in" placeholder="Search name / email / region" value={qU} onChange={e=>setQU(e.target.value)} style={{marginBottom:12}}/>
  {filteredUsers.length===0?<p className="muted">{t.none}</p>:filteredUsers.map(u=><div key={u.id} className="prow">
    <div className="grow"><b>{u.name}{u.deleted?" 🗑":u.suspended?" ⛔":""}</b>
      <p className="muted">{u.email}{u.region?` · ${u.region}`:""}</p>
    </div>
    {u.role==="superadmin"?<span className="muted">Super Admin</span>:<>
      <select className="sel2" value={u.role} onChange={e=>setRole(u,e.target.value)}>
        <option value="organizer">{t.rOrg}</option><option value="player">{t.rPlayer}</option><option value="viewer">{t.rView}</option>
      </select>
      <button className="ib sm" onClick={()=>setSuspend(u,!u.suspended)} title={u.suspended?"Reactivate":"Suspend"} aria-label={u.suspended?"Reactivate":"Suspend"}>{u.suspended?"↺":"⛔"}</button>
      <button className="ib sm" disabled={wipeBusy===u.id} onClick={()=>wipeUser(u)} title="Delete user" aria-label="Delete user" style={{background:"#fdecea",color:"#d92d3a"}}>{wipeBusy===u.id?"…":"🗑"}</button>
    </>}
  </div>)}
</>}

{tab==="n"&&<>
  <form className="form" onSubmit={sendN} noValidate>
    <div style={{display:"flex",gap:10,marginBottom:12}}>
      <button type="button" className={"pill"+(notifMode==="global"?" on":"")} onClick={()=>setNotifMode("global")}>Global</button>
      <button type="button" className={"pill"+(notifMode==="targeted"?" on":"")} onClick={()=>setNotifMode("targeted")}>To one user</button>
    </div>
    {notifMode==="targeted"&&<div className="form" style={{marginTop:0,marginBottom:12}}>
      <label>Target user (name or email)
        <input value={targetQ} onChange={e=>{setTargetQ(e.target.value);setTargetUid("")}} placeholder="Search name or email…"/>
      </label>
      {targetMatches.length>0&&<div className="pills" style={{padding:0}}>
        {targetMatches.map(u=><button type="button" key={u.id} className={"pill"+(targetUid===u.id?" on":"")} onClick={()=>{setTargetUid(u.id);setTargetQ(`${u.name} · ${u.email}`)}}>
          {u.name} <small style={{opacity:.7}}>{u.email}</small>
        </button>)}
      </div>}
      {targetUid&&<p className="muted" style={{margin:0}}>Target: {targetUid}</p>}
    </div>}
    <label>{t.ctitle}<input value={nt} onChange={e=>setNt(e.target.value)}/></label>
    <label>{t.body}<textarea rows={3} value={nb} onChange={e=>setNb(e.target.value)}/></label>
    <button className="btn sm">{t.send}</button>
  </form>
  {nots.map(n=><div key={n.id} className="prow">
    <div className="grow"><b>{n.title}{n.targetUid?" · Targeted":""}</b>
      <p className="muted">{n.body}</p>
      <p className="muted">{when(n.createdAt)}{n.targetUid?` · → ${n.targetUid.slice(0,8)}…`:""}</p>
    </div>
    <button className="ib sm" onClick={()=>delN(n)} aria-label={t.del}>🗑</button>
  </div>)}
</>}

{tab==="s"&&<SupportInbox user={user} isAdmin onClose={()=>setTab("h")}/>}

{tab==="l"&&<>
  {logs.map(l=><div key={l.id} className="prow"><div className="grow"><b>{(t as Record<string,string>)[l.action]??l.action}</b><p className="muted">{l.target} {l.detail}</p></div><span className="muted">{when(l.createdAt)}</span></div>)}
  {acts.map(a=><div key={a.id} className="prow"><div className="grow"><b>{t.newRes}</b><p className="muted">{a.homePlayer} vs {a.awayPlayer}</p></div><span className="muted">{when(a.createdAt)}</span></div>)}
  {!logs.length&&!acts.length&&<p className="muted">{t.none}</p>}
</>}
</div></div>)}

function Overview({stats,users,comps,spStats}:{stats:{users:number;tournaments:number;notifications:number;recentUsers:number;recentComps:number};users:Us[];comps:Cp[];spStats:{total:number;imp:number;clk:number;top:Sp[]}}){
return(<div>
  <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:12}}>
    <Stat label="Total users" value={stats.users}/>
    <Stat label="Total tournaments" value={stats.tournaments}/>
    <Stat label="New users (7d)" value={stats.recentUsers}/>
    <Stat label="New tournaments (7d)" value={stats.recentComps}/>
  </div>

  <h3 style={{marginTop:24}}>Sponsors</h3>
  <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
    <Stat label="Total sponsors" value={spStats.total}/>
    <Stat label="Impressions" value={spStats.imp}/>
    <Stat label="Clicks" value={spStats.clk}/>
  </div>
  {spStats.top.length>0&&<>
    <h4 style={{marginTop:16,marginBottom:8,color:"#10224d"}}>Top sponsors by clicks</h4>
    {spStats.top.map((s,i)=><div key={i} className="prow">
      <div className="grow"><b>{s.title}{s.main?" ⭐":""}</b><p className="muted">{s.cname||s.cid}</p></div>
      <span className="muted" style={{textAlign:"right"}}>
        👁 {Number(s.impressions||0)} · 🖱 {Number(s.clicks||0)}
      </span>
    </div>)}
  </>}
  {spStats.total===0&&<p className="muted">No sponsors yet.</p>}

  <h3 style={{marginTop:24}}>Recent signups</h3>
  {users.filter(u=>!u.deleted).slice(0,10).map(u=><div key={u.id} className="prow"><div className="grow"><b>{u.name}</b><p className="muted">{u.email}</p></div><span className="muted">{u.createdAt?new Date(u.createdAt.toMillis()).toLocaleDateString():""}</span></div>)}

  <h3 style={{marginTop:24}}>Recent tournaments</h3>
  {comps.slice(0,10).map(c=><div key={c.id} className="prow"><div className="grow"><b>{c.name}</b><p className="muted">{c.organizerName}</p></div><span className="muted">{c.createdAt?new Date(c.createdAt.toMillis()).toLocaleDateString():""}</span></div>)}
</div>)}

function Stat({label,value}:{label:string;value:number}){
return(<div style={{background:"#eef2fb",borderRadius:16,padding:16,textAlign:"center"}}>
  <div style={{fontSize:"2rem",fontWeight:800,color:"#10224d"}}>{value}</div>
  <div style={{fontSize:".85rem",color:"#64748b",fontWeight:700}}>{label}</div>
</div>)}
