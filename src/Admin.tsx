import {askConfirm,askPrompt} from "./dialog";
import {useEffect,useMemo,useState} from "react";
import {onAuthStateChanged,User} from "firebase/auth";
import {collection,doc,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,writeBatch,getCountFromServer,query,where,orderBy,limit,serverTimestamp,Query} from "firebase/firestore";
import {auth,db} from "./firebase";import {useLang} from "./i18n";import {useLive} from "./hooks";
type Ts={toMillis():number}|undefined;
const when=(x:Ts)=>x?new Date(x.toMillis()).toLocaleString():"";
interface Cp{id:string;name:string;organizerName?:string;status?:string;isPrivate?:boolean;createdAt?:Ts}
interface Us{id:string;name:string;email:string;role:string;suspended?:boolean;prevRole?:string;createdAt?:Ts}
interface Nt{id:string;title:string;body:string;createdAt?:Ts}
interface Lg{id:string;action:string;target?:string;detail?:string;createdAt?:Ts}
interface Ac{id:string;homePlayer:string;awayPlayer:string;createdAt?:Ts}
type Tab="o"|"c"|"u"|"n"|"l";
/* sub-collections wiped (best effort) when a competition is deleted */
const SUBS=["messages","registrations","matches","players","teams","groups","rounds","stages","referees","places"];
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export default function Admin(){
const {t,lang}=useLang();const ha=lang==="ha";
const L=ha?{ov:"Taƙaitawa",search:"Bincika…",all:"Duka",susp:"Dakatar",unsusp:"Mayar",suspB:"An dakatar",del:"Share",refresh:"Sabunta",recent:"Sababbi",none:"Babu abin da aka samu",
 users:"Masu amfani",orgs:"Masu shirya",suspN:"An dakatar",comps:"Gasa",run:"Ana gudana",done:"An gama",
 aSusp:"Dakatar da mai amfani",aUnsusp:"Mayar da mai amfani",aDelC:"Share gasa",askSusp:"Ka dakatar da wannan mai amfani? Ba zai iya ƙirƙira ko gyara gasa ba.",askDel:"Don tabbatar da sharewa, rubuta sunan gasar daidai:",deleting:"Ana sharewa…",deleted:"An share gasar",wrong:"Sunan bai yi daidai ba, ba a share ba."}
:{ov:"Overview",search:"Search…",all:"All",susp:"Suspend",unsusp:"Restore",suspB:"Suspended",del:"Delete",refresh:"Refresh",recent:"Latest",none:"No results",
 users:"Users",orgs:"Organizers",suspN:"Suspended",comps:"Competitions",run:"Running",done:"Finished",
 aSusp:"Suspended user",aUnsusp:"Restored user",aDelC:"Deleted competition",askSusp:"Suspend this user? They won't be able to create or edit competitions.",askDel:"To confirm, type the competition name exactly:",deleting:"Deleting…",deleted:"Competition deleted",wrong:"Name did not match, nothing was deleted."};
const [user,setUser]=useState<User|null|undefined>(undefined);const [ok,setOk]=useState<boolean|null>(null);const [tab,setTab]=useState<Tab>("o");const [msg,setMsg]=useState("");
useEffect(()=>onAuthStateChanged(auth,async u=>{setUser(u);if(u){const s=await getDoc(doc(db,"users",u.uid));setOk(s.data()?.role==="superadmin")}else setOk(false)}),[]);
const enabled=ok===true;
const comps=useLive<Cp>(useMemo(()=>enabled?query(collection(db,"competitions"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
const users=useLive<Us>(useMemo(()=>enabled?query(collection(db,"users"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
const nots=useLive<Nt>(useMemo(()=>enabled?query(collection(db,"notifications"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;
const logs=useLive<Lg>(useMemo(()=>enabled?query(collection(db,"adminLogs"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;
const acts=useLive<Ac>(useMemo(()=>enabled?query(collection(db,"activity"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;
const [nt,setNt]=useState("");const [nb,setNb]=useState("");
const [q,setQ]=useState("");const [rf,setRf]=useState("");const [sf,setSf]=useState("");const [tick,setTick]=useState(0);
const [cn,setCn]=useState<Record<string,number|null>>({});
useEffect(()=>{if(!enabled)return;let dead=false;
 const qs:[string,Query][]=[["users",query(collection(db,"users"))],["orgs",query(collection(db,"users"),where("role","==","organizer"))],["susp",query(collection(db,"users"),where("suspended","==",true))],["comps",query(collection(db,"competitions"))],["run",query(collection(db,"competitions"),where("status","==","run"))],["done",query(collection(db,"competitions"),where("status","==","done"))]];
 qs.forEach(async([k,qq])=>{try{const s=await getCountFromServer(qq);if(!dead)setCn(c=>({...c,[k]:s.data().count}))}catch{if(!dead)setCn(c=>({...c,[k]:null}))}});
 return()=>{dead=true}},[enabled,tick]);
const fu=useMemo(()=>{const k=norm(q.trim());return users.filter(u=>(!rf||(rf==="susp"?!!u.suspended:u.role===rf))&&(!k||norm(u.name||"").includes(k)||norm(u.email||"").includes(k)))},[users,q,rf]);
const fc=useMemo(()=>{const k=norm(q.trim());return comps.filter(c=>(!sf||(c.status??"prep")===sf)&&(!k||norm(c.name||"").includes(k)||norm(c.organizerName||"").includes(k)))},[comps,q,sf]);
const head=<header className="ch"><div className="chr"><a className="ib" href="#/">←</a><h1>{t.admin}</h1></div></header>;
if(user===undefined||ok===null)return<div className="app">{head}<p className="muted pad">{t.loading}</p></div>;
if(!user||!ok)return<div className="app">{head}<p className="toast">{t.adminOnly}</p></div>;
const log=(action:string,target?:string,detail?:string)=>addDoc(collection(db,"adminLogs"),{action,target:target??"",detail:detail??"",adminId:user.uid,createdAt:serverTimestamp()});
const run=async(f:()=>Promise<unknown>)=>{try{await f();setTick(n=>n+1)}catch{setMsg(t.err)}};
const setStatus=(c:Cp,v:string)=>run(async()=>{await updateDoc(doc(db,"competitions",c.id),{status:v});await log("aStatus",c.name,v)});
const setRole=(u:Us,v:string)=>run(async()=>{await updateDoc(doc(db,"users",u.id),{role:v});if(v==="organizer")await setDoc(doc(db,"organizers",u.id),{name:u.name,country:"NG"},{merge:true});await log("aRole",u.email,v)});
const toggleSusp=async(u:Us)=>{if(!u.suspended&&!(await askConfirm(L.askSusp,{danger:true})))return;run(async()=>{
 if(u.suspended){await updateDoc(doc(db,"users",u.id),{suspended:false,role:u.prevRole||"viewer"});await log(L.aUnsusp,u.email)}
 else{await updateDoc(doc(db,"users",u.id),{suspended:true,prevRole:u.role,role:"viewer"});await log(L.aSusp,u.email)}})};
const wipe=async(...path:string[])=>{const s=await getDocs(collection(db,path[0],...path.slice(1)));for(let i=0;i<s.docs.length;i+=400){const b=writeBatch(db);s.docs.slice(i,i+400).forEach(d=>b.delete(d.ref));await b.commit()}return s.docs};
const delComp=async(c:Cp)=>{const a=await askPrompt(`${L.askDel}\n${c.name}`);if(a===null)return;if(a.trim()!==c.name.trim()){setMsg(L.wrong);return}
 setMsg(L.deleting);
 try{const posts=await getDocs(collection(db,"competitions",c.id,"posts"));for(const p of posts.docs)await wipe("competitions",c.id,"posts",p.id,"comments");await wipe("competitions",c.id,"posts");
  for(const sub of SUBS)await wipe("competitions",c.id,sub);
  await deleteDoc(doc(db,"competitions",c.id));await log(L.aDelC,c.name);setMsg(L.deleted);setTick(n=>n+1)}catch{setMsg(t.err)}};
const sendN=(e:React.FormEvent)=>{e.preventDefault();if(nt.trim().length<3||nb.trim().length<3)return setMsg(t.req);run(async()=>{await addDoc(collection(db,"notifications"),{title:nt.trim(),body:nb.trim(),authorId:user.uid,createdAt:serverTimestamp()});await log("aNotify",nt.trim());setNt("");setNb("")})};
const delN=async(n:Nt)=>{if(await askConfirm(t.sure,{danger:true}))run(async()=>{await deleteDoc(doc(db,"notifications",n.id));await log("aDel",n.title)})};
const tabs:[Tab,string][]=[["o",L.ov],["c",t.compsTab],["u",t.users],["n",t.notifs],["l",t.logs]];
const roleLbl=(r:string)=>r==="organizer"?t.rOrg:r==="player"?t.rPlayer:r==="viewer"?t.rView:r;
const stat=(k:string,label:string)=><div className="ad-card" key={k}><b>{cn[k]===undefined?"…":cn[k]===null?"–":cn[k]}</b><span>{label}</span></div>;
const chips=(opts:[string,string][],v:string,set:(x:string)=>void)=><div className="ad-chips">{opts.map(([k,l])=><button key={k||"all"} type="button" className={"ad-chip"+(v===k?" on":"")} onClick={()=>set(k)}>{l}</button>)}</div>;
const search=<input className="ad-search" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={L.search} aria-label={L.search} autoCapitalize="off" autoCorrect="off" spellCheck={false}/>;
return(<div className="app"><style>{".ad-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:4px 0 14px}.ad-card{display:grid;gap:2px;padding:14px;border-radius:18px;background:var(--card,#fff);border:1px solid rgba(128,138,168,.28)}.ad-card b{font-size:1.7rem;font-weight:800;line-height:1.1}.ad-card span{font-size:.8rem;opacity:.7;font-weight:700}.ad-search{width:100%;box-sizing:border-box;height:44px;border-radius:14px;border:1px solid rgba(128,138,168,.4);padding:0 14px;font:inherit;background:transparent;color:inherit;margin-bottom:10px}.ad-chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.ad-chip{padding:6px 12px;border-radius:999px;border:1px solid rgba(128,138,168,.45);background:transparent;color:inherit;font:inherit;font-weight:700;font-size:.85rem;cursor:pointer}.ad-chip.on{background:#10224d;color:#fff;border-color:transparent}.ad-bad{display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;background:#e5484d;color:#fff;font-size:.7rem;font-weight:800}.ad-act{border:1px solid rgba(128,138,168,.45);background:transparent;color:inherit;border-radius:12px;padding:6px 10px;font:inherit;font-weight:700;font-size:.8rem;cursor:pointer}.ad-act.red{color:#e5484d;border-color:#e5484d}.ad-top{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}"}</style>
{head}{msg&&<p className="toast" role="alert" onClick={()=>setMsg("")}>{msg}</p>}
<div className="pills pad">{tabs.map(([k,l])=><button key={k} className={"pill"+(tab===k?" on":"")} onClick={()=>{setTab(k);setQ("")}}>{l}</button>)}</div>
<div className="pad">
{tab==="o"&&<><div className="ad-top"><b>{L.ov}</b><button type="button" className="ad-act" onClick={()=>setTick(n=>n+1)}>{L.refresh}</button></div>
<div className="ad-stats">{stat("users",L.users)}{stat("orgs",L.orgs)}{stat("susp",L.suspN)}{stat("comps",L.comps)}{stat("run",L.run)}{stat("done",L.done)}</div>
<p className="muted"><b>{L.comps} · {L.recent}</b></p>
{comps.slice(0,5).map(c=><div key={c.id} className="prow"><div className="grow"><b>{c.name}</b><p className="muted">{c.organizerName} · {when(c.createdAt)}</p></div><a className="ib sm" href={`#/competition/${c.id}`} aria-label={t.open_}>↗</a></div>)}
<p className="muted"><b>{L.users} · {L.recent}</b></p>
{users.slice(0,5).map(u=><div key={u.id} className="prow"><div className="grow"><b>{u.name}</b><p className="muted">{u.email} · {roleLbl(u.role)}</p></div></div>)}</>}
{tab==="c"&&<>{search}{chips([["",L.all],["prep",t.prep],["run",t.sRun],["done",t.sDone]],sf,setSf)}
{fc.length?fc.map(c=><div key={c.id} className="prow"><div className="grow"><b>{c.name}</b><p className="muted">{c.organizerName}{c.isPrivate?" · "+t.priv:""}</p></div>
<select className="sel2" value={c.status??"prep"} onChange={e=>setStatus(c,e.target.value)}><option value="prep">{t.prep}</option><option value="run">{t.sRun}</option><option value="done">{t.sDone}</option></select>
<a className="ib sm" href={`#/competition/${c.id}`} aria-label={t.open_}>↗</a><button type="button" className="ad-act red" onClick={()=>delComp(c)}>{L.del}</button></div>):<p className="muted">{L.none}</p>}</>}
{tab==="u"&&<>{search}{chips([["",L.all],["organizer",t.rOrg],["player",t.rPlayer],["viewer",t.rView],["susp",L.suspB]],rf,setRf)}
{fu.length?fu.map(u=><div key={u.id} className="prow"><div className="grow"><b>{u.name}{u.suspended&&<span className="ad-bad">{L.suspB}</span>}</b><p className="muted">{u.email}</p></div>
{u.role==="superadmin"?<span className="muted">Super Admin</span>:<><select className="sel2" value={u.role} onChange={e=>setRole(u,e.target.value)}><option value="organizer">{t.rOrg}</option><option value="player">{t.rPlayer}</option><option value="viewer">{t.rView}</option></select>
<button type="button" className={"ad-act"+(u.suspended?"":" red")} onClick={()=>toggleSusp(u)}>{u.suspended?L.unsusp:L.susp}</button></>}</div>):<p className="muted">{L.none}</p>}</>}
{tab==="n"&&<><form className="form" onSubmit={sendN} noValidate><label>{t.ctitle}<input value={nt} onChange={e=>setNt(e.target.value)}/></label><label>{t.body}<textarea rows={3} value={nb} onChange={e=>setNb(e.target.value)}/></label><button className="btn sm">{t.send}</button></form>
{nots.map(n=><div key={n.id} className="prow"><div className="grow"><b>{n.title}</b><p className="muted">{n.body}</p><p className="muted">{when(n.createdAt)}</p></div><button className="ib sm" onClick={()=>delN(n)} aria-label={t.del}>🗑</button></div>)}</>}
{tab==="l"&&<>{logs.map(l=><div key={l.id} className="prow"><div className="grow"><b>{(t as Record<string,string>)[l.action]??l.action}</b><p className="muted">{l.target} {l.detail}</p></div><span className="muted">{when(l.createdAt)}</span></div>)}
{acts.map(a=><div key={a.id} className="prow"><div className="grow"><b>{t.newRes}</b><p className="muted">{a.homePlayer} vs {a.awayPlayer}</p></div><span className="muted">{when(a.createdAt)}</span></div>)}
{!logs.length&&!acts.length&&<p className="muted">{t.none}</p>}</>}
</div></div>)}
