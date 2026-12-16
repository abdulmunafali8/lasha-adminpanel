import {useEffect,useMemo,useRef,useState} from "react";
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
type RoleFilter="all"|"organizer"|"player"|"viewer"|"suspended";

const ADMIN_CSS=`
.ad{min-height:100vh;background:#f3f5fa;color:#0f1b33;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.ad *{box-sizing:border-box}
.ad-head{background:linear-gradient(135deg,#0b1a3d 0%,#10224d 55%,#2a4a8f 100%);color:#fff;padding:20px 16px 18px;box-shadow:0 4px 16px rgba(11,26,61,.25)}
.ad-head-row{display:flex;align-items:center;gap:12px;max-width:1100px;margin:0 auto}
.ad-logo{width:40px;height:40px;border-radius:12px;background:rgba(255,255,255,.14);display:grid;place-items:center;flex:none;border:1px solid rgba(255,255,255,.22)}
.ad-head h1{margin:0;font-size:1.4rem;font-weight:800;letter-spacing:-.2px}
.ad-head small{display:block;color:#cbd3ea;font-size:.78rem;font-weight:600;margin-top:2px}
.ad-back{margin-left:auto;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);color:#fff;border-radius:12px;width:40px;height:40px;display:grid;place-items:center;cursor:pointer;text-decoration:none}
.ad-back:hover{background:rgba(255,255,255,.24)}
.ad-tabs{position:sticky;top:0;z-index:10;background:#fff;border-bottom:1px solid #e3e8f2;padding:10px 16px;box-shadow:0 2px 8px rgba(16,34,77,.06);display:flex;gap:8px;overflow-x:auto;scrollbar-width:none}
.ad-tabs::-webkit-scrollbar{display:none}
.ad-tab{flex:none;display:flex;align-items:center;gap:8px;padding:10px 16px;border-radius:999px;border:1px solid #e3e8f2;background:#fff;color:#475569;font:inherit;font-weight:700;font-size:.92rem;cursor:pointer;transition:all .15s}
.ad-tab:hover{border-color:#cbd5e1;color:#10224d}
.ad-tab.on{background:#10224d;color:#fff;border-color:#10224d;box-shadow:0 4px 12px rgba(16,34,77,.28)}
.ad-tab .num{background:rgba(255,255,255,.18);color:inherit;border-radius:999px;padding:1px 8px;font-size:.72rem;font-weight:800}
.ad-tab.on .num{background:rgba(255,255,255,.24)}
.ad-body{max-width:1100px;margin:0 auto;padding:18px 16px 40px}
.ad-stat-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
@media(min-width:640px){.ad-stat-grid{grid-template-columns:repeat(4,1fr)}}
.ad-stat{background:#fff;border:1px solid #e3e8f2;border-radius:16px;padding:16px;display:grid;gap:4px;transition:transform .15s,box-shadow .15s}
.ad-stat:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(16,34,77,.08)}
.ad-stat-top{display:flex;align-items:center;gap:8px;color:#64748b;font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.ad-stat-top .ic{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;flex:none;color:#fff}
.ad-stat b{font-size:1.9rem;font-weight:800;color:#10224d;line-height:1.1}
.ad-stat small{color:#94a3b8;font-size:.75rem;font-weight:600}
.ad-card{background:#fff;border:1px solid #e3e8f2;border-radius:16px;padding:16px;margin-top:16px}
.ad-card h3{margin:0 0 12px;font-size:1rem;font-weight:800;color:#10224d;display:flex;align-items:center;gap:8px}
.ad-card h3 .cnt{margin-left:auto;background:#eef2fb;color:#10224d;font-size:.78rem;font-weight:800;border-radius:999px;padding:2px 10px}
.ad-card h3 .ref{background:none;border:0;color:#2a4a8f;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer;margin-left:auto}
.ad-search{position:relative;margin-bottom:12px}
.ad-search input{width:100%;height:46px;border:1.5px solid #e3e8f2;border-radius:14px;background:#fff;padding:0 14px 0 42px;font:inherit;font-size:.98rem;color:#0f1b33;outline:none;transition:border-color .15s,box-shadow .15s}
.ad-search input:focus{border-color:#2a4a8f;box-shadow:0 0 0 4px rgba(42,74,143,.15)}
.ad-search .ic{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8;pointer-events:none}
.ad-list{display:flex;flex-direction:column}
.ad-row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid #eef2fb}
.ad-row:last-child{border-bottom:0}
.ad-row .grow{flex:1;min-width:0;display:grid;gap:2px}
.ad-row b{font-size:.98rem;font-weight:800;color:#10224d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-row small{font-size:.82rem;color:#64748b;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.68rem;font-weight:800;letter-spacing:.03em;text-transform:uppercase}
.ad-badge.prep{background:#eef2fb;color:#475569}
.ad-badge.run{background:#e6f6ec;color:#15803d}
.ad-badge.done{background:#fef3c7;color:#92400e}
.ad-badge.super{background:#e0e7ff;color:#3730a3}
.ad-badge.susp{background:#fdecea;color:#b3261e}
.ad-badge.del{background:#f1f5f9;color:#64748b}
.ad-badge.priv{background:#eef2fb;color:#475569}
.ad-av{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#eef2fb,#e1e8f7);display:grid;place-items:center;font-weight:800;color:#10224d;flex:none;font-size:.85rem;overflow:hidden}
.ad-av img{width:100%;height:100%;object-fit:cover}
.ad-btn{height:38px;border-radius:10px;border:1px solid #e3e8f2;background:#fff;color:#10224d;font:inherit;font-weight:700;font-size:.86rem;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:0 12px;transition:all .12s;flex:none}
.ad-btn:hover{border-color:#cbd5e1;background:#f8fafc}
.ad-btn.primary{background:#10224d;color:#fff;border-color:#10224d}
.ad-btn.primary:hover{background:#1e3a8a}
.ad-btn.danger{color:#b3261e;border-color:#fecaca;background:#fff}
.ad-btn.danger:hover{background:#fef2f2}
.ad-btn.icon{width:38px;padding:0;justify-content:center}
.ad-btn:disabled{opacity:.4;cursor:default}
.ad-select{height:38px;border-radius:10px;border:1px solid #e3e8f2;background:#fff;color:#10224d;font:inherit;font-weight:700;font-size:.86rem;padding:0 28px 0 12px;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2310224d' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;cursor:pointer;outline:none;flex:none}
.ad-select:focus{border-color:#2a4a8f;box-shadow:0 0 0 4px rgba(42,74,143,.15)}
.ad-form{display:grid;gap:10px}
.ad-form label{display:grid;gap:4px;font-size:.85rem;font-weight:700;color:#64748b}
.ad-form input,.ad-form textarea{width:100%;border:1.5px solid #e3e8f2;border-radius:12px;padding:12px 14px;font:inherit;font-size:.98rem;color:#0f1b33;background:#fff;outline:none;transition:border-color .15s,box-shadow .15s;resize:vertical}
.ad-form input:focus,.ad-form textarea:focus{border-color:#2a4a8f;box-shadow:0 0 0 4px rgba(42,74,143,.15)}
.ad-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#10224d;color:#fff;padding:12px 20px;border-radius:12px;font-weight:700;font-size:.95rem;box-shadow:0 12px 30px rgba(0,0,0,.35);z-index:99999;cursor:pointer;max-width:calc(100% - 32px)}
.ad-toast.err{background:#b3261e}
.ad-empty{text-align:center;padding:32px 16px;color:#64748b}
.ad-empty .ic{width:52px;height:52px;border-radius:50%;background:#eef2fb;color:#10224d;display:grid;place-items:center;margin:0 auto 12px}
.ad-empty b{display:block;font-size:1rem;color:#10224d;margin-bottom:4px}
.ad-empty small{font-size:.86rem;font-weight:600}
.ad-mode-row{display:flex;gap:8px;margin-bottom:14px}
.ad-mode{flex:1;height:42px;border-radius:12px;border:1px solid #e3e8f2;background:#fff;color:#475569;font:inherit;font-weight:700;font-size:.9rem;cursor:pointer;display:grid;place-items:center}
.ad-mode.on{background:#10224d;color:#fff;border-color:#10224d}
.ad-target-box{background:#f8fafc;border:1px solid #e3e8f2;border-radius:14px;padding:12px;margin-bottom:12px}
.ad-target-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.ad-target-chip{padding:6px 12px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;color:#10224d;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer}
.ad-target-chip.on{background:#10224d;color:#fff;border-color:#10224d}
.ad-target-chip small{opacity:.65;font-weight:600}
.ad-filter-row{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}
.ad-filter{padding:6px 14px;border-radius:999px;border:1px solid #e3e8f2;background:#fff;color:#475569;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer}
.ad-filter.on{background:#10224d;color:#fff;border-color:#10224d}
.ad-sponsor-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:8px}
.ad-sponsor-grid .ad-stat{padding:12px}
.ad-sponsor-grid .ad-stat b{font-size:1.5rem}
.ad-sk{background:#eef2fb;border-radius:16px;height:110px;animation:ad-pulse 1.4s ease-in-out infinite}
@keyframes ad-pulse{0%,100%{opacity:.6}50%{opacity:1}}
@media(max-width:560px){
  .ad-row{flex-wrap:wrap}
  .ad-row .act-group{display:flex;gap:6px;margin-left:auto;width:100%;justify-content:flex-end}
}
`;

const Ico=({d,s=20}:{d:string;s?:number})=><svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const I={
  back:"M19 12H5M12 5l-7 7 7 7",
  grid:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  trophy:"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",
  users:"M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a4 4 0 0 0-3-3.9M15 5.1a3 3 0 0 1 0 5.8",
  bell:"M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21a2 2 0 0 0 4 0",
  chat:"M4 5h16v11H9l-5 4z",
  list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  search:"M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35",
  trash:"M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
  block:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M5.7 5.7l12.6 12.6",
  undo:"M9 14l-4-4 4-4M5 10h11a4 4 0 0 1 0 8h-1",
  external:"M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  send:"M22 2L11 13M22 2l-7 20-4-9-9-4z",
  star:"M12 2l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
  eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
  click:"M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  shield:"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  empty:"M20 13V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6M4 13l2.5 3.5h11L20 13M9 17v4M15 17v4",
};

if(typeof document!=="undefined"&&!document.getElementById("ad-css")){
  const s=document.createElement("style");s.id="ad-css";s.textContent=ADMIN_CSS;document.head.appendChild(s);
}

const roleLabel=(r:string,t:Record<string,string>)=>{
  if(r==="superadmin")return "Super Admin";
  if(r==="organizer")return t.rOrg||"Organizer";
  if(r==="player")return t.rPlayer||"Player";
  if(r==="viewer")return t.rView||"Viewer";
  return r||"";
};
const statusLabel=(s:string|undefined,t:Record<string,string>)=>
  s==="run"?(t.sRun||"Live"):s==="done"?(t.sDone||"Done"):(t.prep||"Prep");

export default function Admin(){
  const {t}=useLang();
  const [user,setUser]=useState<User|null|undefined>(undefined);
  const [ok,setOk]=useState<boolean|null>(null);
  const [tab,setTab]=useState<Tab>("h");
  const [toast,setToast]=useState<{m:string;bad:boolean}|null>(null);
  const tm=useRef<number[]>([]);
  const flash=(m:string,bad=false)=>{setToast({m,bad});tm.current.push(window.setTimeout(()=>setToast(null),3200))};
  useEffect(()=>()=>{tm.current.forEach(clearTimeout)},[]);

  useEffect(()=>onAuthStateChanged(auth,async u=>{
    setUser(u);
    if(u){ try{ const s=await getDoc(doc(db,"users",u.uid)); setOk(s.data()?.role==="superadmin"); }catch{ setOk(false); } }
    else setOk(false);
  }),[]);

  const enabled=ok===true;
  const comps=useLive<Cp>(useMemo(()=>enabled?query(collection(db,"competitions"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
  const users=useLive<Us>(useMemo(()=>enabled?query(collection(db,"users"),orderBy("createdAt","desc"),limit(200)):null,[enabled])).d;
  const nots=useLive<Nt>(useMemo(()=>enabled?query(collection(db,"notifications"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;
  const logs=useLive<Lg>(useMemo(()=>enabled?query(collection(db,"adminLogs"),orderBy("createdAt","desc"),limit(100)):null,[enabled])).d;
  const acts=useLive<Ac>(useMemo(()=>enabled?query(collection(db,"activity"),orderBy("createdAt","desc"),limit(50)):null,[enabled])).d;

  const [qU,setQU]=useState("");
  const [qC,setQC]=useState("");
  const [roleF,setRoleF]=useState<RoleFilter>("all");
  const [notifMode,setNotifMode]=useState<"global"|"targeted">("global");
  const [targetUid,setTargetUid]=useState("");
  const [targetQ,setTargetQ]=useState("");
  const [nt,setNt]=useState("");
  const [nb,setNb]=useState("");
  const [wipeBusy,setWipeBusy]=useState<string>("");
  const [spStats,setSpStats]=useState<{total:number;imp:number;clk:number;top:Sp[]}>({total:0,imp:0,clk:0,top:[]});
  const [spBusy,setSpBusy]=useState(false);

  const reloadSponsors=async()=>{
    if(!enabled)return;
    setSpBusy(true);
    let total=0,imp=0,clk=0;const all:Sp[]=[];
    for(const c of comps.slice(0,50)){
      try{
        const snap=await getDocs(collection(db,"competitions",c.id,"sponsors"));
        snap.docs.forEach(d=>{
          const x=d.data() as Sp;
          total++;imp+=Number(x.impressions||0);clk+=Number(x.clicks||0);
          all.push({...x,id:d.id,cid:c.id,cname:c.name});
        });
      }catch{/* skip */}
    }
    all.sort((a,b)=>(b.clicks||0)-(a.clicks||0));
    setSpStats({total,imp,clk,top:all.slice(0,10)});
    setSpBusy(false);
  };

  useEffect(()=>{ if(enabled&&tab==="h")reloadSponsors(); },[enabled,tab,comps.length]);

  if(user===undefined||ok===null) return <div className="ad"><Skeleton/></div>;
  if(!user||!ok) return <div className="ad"><Denied/></div>;

  const log=(action:string,target?:string,detail?:string)=>addDoc(collection(db,"adminLogs"),{action,target:target??"",detail:detail??"",adminId:user.uid,createdAt:serverTimestamp()});
  const run=async(f:()=>Promise<unknown>)=>{try{await f()}catch{flash(t.err,true)}};
  const setStatus=(c:Cp,v:string)=>run(async()=>{await updateDoc(doc(db,"competitions",c.id),{status:v});await log("aStatus",c.name,v)});
  const setRole=(u:Us,v:string)=>run(async()=>{await updateDoc(doc(db,"users",u.id),{role:v});if(v==="organizer")await setDoc(doc(db,"organizers",u.id),{name:u.name,country:u.country??"NG"},{merge:true});await log("aRole",u.email,v)});
  const setSuspend=(u:Us,v:boolean)=>run(async()=>{await updateDoc(doc(db,"users",u.id),{suspended:v});await log("aSusp",u.email,v?"suspended":"reactivated")});

  const wipeUser=(u:Us)=>run(async()=>{
    if(u.role==="superadmin"){flash("Cannot delete a superadmin",true);return}
    if(!confirm(`⚠️ Delete user "${u.name}" (${u.email})?\n\nThis will delete their profile, organizer page, and support chat. Their tournaments will remain.\n\nContinue?`))return;
    setWipeBusy(u.id);
    try{
      try{
        const msgs=await getDocs(collection(db,"supportChats",u.id,"messages"));
        const b=writeBatch(db);msgs.docs.forEach(d=>b.delete(d.ref));if(msgs.size)await b.commit().catch(()=>{});
      }catch{}
      try{await deleteDoc(doc(db,"supportChats",u.id))}catch{}
      try{await deleteDoc(doc(db,"organizers",u.id))}catch{}
      await updateDoc(doc(db,"users",u.id),{deleted:true,suspended:true,name:"Deleted user",email:u.email,photoURL:null,region:null,country:null});
      await log("aDelUser",u.email,"wiped + marked deleted");
      flash("User deleted: "+u.email);
    }finally{setWipeBusy("")}
  });

  const sendN=async(e:React.FormEvent)=>{
    e.preventDefault();
    if(nt.trim().length<3||nb.trim().length<3){flash(t.req,true);return}
    if(notifMode==="targeted"&&!targetUid){flash("Select a target user",true);return}
    await run(async()=>{
      const data:Record<string,unknown>={title:nt.trim(),body:nb.trim(),authorId:user.uid,createdAt:serverTimestamp()};
      if(notifMode==="targeted")data.targetUid=targetUid;
      await addDoc(collection(db,"notifications"),data);
      await log(notifMode==="targeted"?"aNotifyOne":"aNotify",notifMode==="targeted"?targetUid:nt.trim());
      setNt("");setNb("");setTargetUid("");setTargetQ("");
      flash("Notification sent");
    });
  };
  const delN=(n:Nt)=>run(async()=>{if(!confirm(t.sure))return;await deleteDoc(doc(db,"notifications",n.id));await log("aDel",n.title)});

  const activeUsers=users.filter(u=>!u.deleted);
  const filteredUsers=activeUsers.filter(u=>{
    if(roleF==="suspended"){ if(!u.suspended)return false }
    else if(roleF!=="all"){ if(u.role!==roleF||u.suspended)return false }
    else if(u.suspended) return false;
    if(!qU.trim())return true;
    const ql=qU.toLowerCase();
    return (u.name||"").toLowerCase().includes(ql)||(u.email||"").toLowerCase().includes(ql)||(u.region||"").toLowerCase().includes(ql);
  });
  const filteredComps=comps.filter(c=>{
    if(!qC.trim())return true;
    const ql=qC.toLowerCase();
    return (c.name||"").toLowerCase().includes(ql)||(c.organizerName||"").toLowerCase().includes(ql);
  });
  const targetMatches=targetQ.trim()
    ?activeUsers.filter(u=>{
      const ql=targetQ.toLowerCase();
      return !u.suspended&&((u.name||"").toLowerCase().includes(ql)||(u.email||"").toLowerCase().includes(ql))
    }).slice(0,8)
    :[];

  const stats={
    users:activeUsers.length,
    tournaments:comps.length,
    notifications:nots.length,
    recentUsers:activeUsers.filter(u=>u.createdAt&&(Date.now()-u.createdAt.toMillis())<7*24*3600*1000).length,
    recentComps:comps.filter(c=>c.createdAt&&(Date.now()-c.createdAt.toMillis())<7*24*3600*1000).length
  };

  const tabs:[Tab,string,string,number|undefined][]=[
    ["h","Overview",I.grid,undefined],
    ["c",t.compsTab,I.trophy,comps.length],
    ["u",t.users,I.users,activeUsers.length],
    ["n",t.notifs,I.bell,nots.length],
    ["s",t.spInbox,I.chat,undefined],
    ["l",t.logs,I.list,undefined],
  ];

  return(<div className="ad">
    {toast&&<div className={"ad-toast"+(toast.bad?" err":"")} role="alert" onClick={()=>setToast(null)}>{toast.m}</div>}

    <header className="ad-head">
      <div className="ad-head-row">
        <div className="ad-logo"><Ico d={I.shield} s={22}/></div>
        <div>
          <h1>LASHA Admin</h1>
          <small>{user.email}</small>
        </div>
        <a className="ad-back" href="#/" aria-label="Back"><Ico d={I.back}/></a>
      </div>
    </header>

    <nav className="ad-tabs">
      {tabs.map(([k,l,ic,n])=>
        <button key={k} className={"ad-tab"+(tab===k?" on":"")} onClick={()=>setTab(k)}>
          <Ico d={ic} s={16}/>{l}{n!==undefined&&<span className="num">{n}</span>}
        </button>
      )}
    </nav>

    <div className="ad-body">
      {tab==="h"&&<Overview stats={stats} users={activeUsers} comps={comps} spStats={spStats} spBusy={spBusy} onRefresh={reloadSponsors} t={t}/>}
      {tab==="c"&&<Competitions list={filteredComps} q={qC} setQ={setQC} onStatus={setStatus} t={t}/>}
      {tab==="u"&&<Users list={filteredUsers} q={qU} setQ={setQU} roleF={roleF} setRoleF={setRoleF} onRole={setRole} onSuspend={setSuspend} onDelete={wipeUser} wipeBusy={wipeBusy} t={t}/>}
      {tab==="n"&&<Notifs nots={nots} nt={nt} setNt={setNt} nb={nb} setNb={setNb} mode={notifMode} setMode={setNotifMode} targetUid={targetUid} setTargetUid={setTargetUid} targetQ={targetQ} setTargetQ={setTargetQ} targetMatches={targetMatches} sendN={sendN} delN={delN} t={t}/>}
      {tab==="s"&&<SupportInbox user={user} isAdmin onClose={()=>setTab("h")}/>}
      {tab==="l"&&<Logs logs={logs} acts={acts} t={t}/>}
    </div>
  </div>);
}

function Skeleton(){
  return <div className="ad-body">
    <div className="ad-stat-grid">
      {[0,1,2,3].map(i=><div key={i} className="ad-sk"/>)}
    </div>
  </div>;
}
function Denied(){
  return <div className="ad-body">
    <div className="ad-card" style={{textAlign:"center",padding:32}}>
      <div style={{width:64,height:64,borderRadius:"50%",background:"#fdecea",color:"#b3261e",display:"grid",placeItems:"center",margin:"0 auto 14px"}}>
        <Ico d={I.block} s={28}/>
      </div>
      <h2 style={{margin:"0 0 6px",fontSize:"1.3rem",color:"#10224d"}}>Access denied</h2>
      <p style={{color:"#64748b",margin:0,fontWeight:600}}>You don't have permission to open this page.</p>
    </div>
  </div>;
}

function Overview({stats,users,comps,spStats,spBusy,onRefresh,t}:{
  stats:{users:number;tournaments:number;notifications:number;recentUsers:number;recentComps:number};
  users:Us[];comps:Cp[];
  spStats:{total:number;imp:number;clk:number;top:Sp[]};
  spBusy:boolean;onRefresh:()=>void;t:Record<string,string>;
}){
  return <>
    <div className="ad-stat-grid">
      <Stat label="Total users" value={stats.users} icon={I.users} bg="#2a4a8f"/>
      <Stat label="Tournaments" value={stats.tournaments} icon={I.trophy} bg="#17c25b"/>
      <Stat label="New users (7d)" value={stats.recentUsers} icon={I.users} bg="#f2c14e"/>
      <Stat label="New tournaments (7d)" value={stats.recentComps} icon={I.trophy} bg="#f97316"/>
    </div>

    <div className="ad-card">
      <h3><Ico d={I.star} s={18}/>Sponsors<button className="ref" onClick={onRefresh} disabled={spBusy}>{spBusy?"…":"Refresh"}</button></h3>
      <div className="ad-sponsor-grid">
        <Stat small label="Total sponsors" value={spStats.total} icon={I.star} bg="#6366f1"/>
        <Stat small label="Impressions" value={spStats.imp} icon={I.eye} bg="#0ea5e9"/>
        <Stat small label="Clicks" value={spStats.clk} icon={I.click} bg="#10b981"/>
      </div>
      {spStats.top.length>0&&<div className="ad-list" style={{marginTop:12}}>
        {spStats.top.map((s,i)=>{
          const imp=Number(s.impressions||0);const clk=Number(s.clicks||0);
          const ctr=imp>0?((clk/imp)*100).toFixed(1):"0.0";
          return <div key={i} className="ad-row">
            <span className="ad-av" style={{background:i===0?"#fef3c7":"#eef2fb",color:i===0?"#92400e":"#10224d"}}>#{i+1}</span>
            <div className="grow">
              <b>{s.title}{s.main?" ⭐":""}</b>
              <small>{s.cname||s.cid}</small>
            </div>
            <div style={{textAlign:"right"}}>
              <div style={{fontSize:".95rem",fontWeight:800,color:"#10224d"}}>{clk} clicks</div>
              <small style={{color:"#64748b",fontWeight:600}}>👁 {imp} · {ctr}%</small>
            </div>
          </div>;
        })}
      </div>}
      {!spBusy&&spStats.total===0&&<p style={{margin:"8px 0 0",color:"#64748b",fontWeight:600,fontSize:".9rem"}}>No sponsors yet. Create one in Sponsors settings.</p>}
    </div>

    <div className="ad-card">
      <h3><Ico d={I.users} s={18}/>Recent signups<span className="cnt">{users.slice(0,10).length}</span></h3>
      {users.length===0?<Empty label="No users yet"/>:
        <div className="ad-list">{users.slice(0,10).map(u=>
          <div key={u.id} className="ad-row">
            <span className="ad-av">{(u.name||"?").slice(0,2).toUpperCase()}</span>
            <div className="grow">
              <b>{u.name}{u.region?<small style={{display:"inline",color:"#94a3b8",fontWeight:600,marginLeft:6}}>· {u.region}</small>:null}</b>
              <small>{u.email}</small>
            </div>
            <span className="ad-badge super">{String(roleLabel(u.role,t)||"").slice(0,10)}</span>
          </div>)}
        </div>}
    </div>

    <div className="ad-card">
      <h3><Ico d={I.trophy} s={18}/>Recent tournaments<span className="cnt">{comps.slice(0,10).length}</span></h3>
      {comps.length===0?<Empty label="No tournaments yet"/>:
        <div className="ad-list">{comps.slice(0,10).map(c=>
          <div key={c.id} className="ad-row">
            <span className="ad-av"><Ico d={I.trophy} s={18}/></span>
            <div className="grow">
              <b>{c.name}</b>
              <small>{c.organizerName||"—"}</small>
            </div>
            <span className={"ad-badge "+((c.status as string)||"prep")}>{statusLabel(c.status,t)}</span>
          </div>)}
        </div>}
    </div>
  </>;
}

function Competitions({list,q,setQ,onStatus,t}:{list:Cp[];q:string;setQ:(s:string)=>void;onStatus:(c:Cp,v:string)=>void;t:Record<string,string>}){
  return <div className="ad-card">
    <h3><Ico d={I.trophy} s={18}/>{t.compsTab}<span className="cnt">{list.length}</span></h3>
    <div className="ad-search">
      <span className="ic"><Ico d={I.search} s={18}/></span>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search competition or organizer…"/>
    </div>
    {list.length===0?<Empty label={t.none}/>:
      <div className="ad-list">{list.map(c=>
        <div key={c.id} className="ad-row">
          <span className="ad-av"><Ico d={I.trophy} s={18}/></span>
          <div className="grow">
            <b>{c.name}{c.isPrivate&&<span className="ad-badge priv" style={{marginLeft:6}}>PRIV</span>}</b>
            <small>{c.organizerName||"—"}{c.createdAt?" · "+new Date(c.createdAt.toMillis()).toLocaleDateString():""}</small>
          </div>
          <div className="act-group">
            <select className="ad-select" value={(c.status as string)||"prep"} onChange={e=>onStatus(c,e.target.value)}>
              <option value="prep">{t.prep}</option><option value="run">{t.sRun}</option><option value="done">{t.sDone}</option>
            </select>
            <a className="ad-btn icon" href={`#/competition/${c.id}`} title="Open" aria-label="Open"><Ico d={I.external} s={16}/></a>
          </div>
        </div>)}
      </div>}
  </div>;
}

function Users({list,q,setQ,roleF,setRoleF,onRole,onSuspend,onDelete,wipeBusy,t}:{
  list:Us[];q:string;setQ:(s:string)=>void;
  roleF:RoleFilter;setRoleF:(r:RoleFilter)=>void;
  onRole:(u:Us,v:string)=>void;onSuspend:(u:Us,v:boolean)=>void;onDelete:(u:Us)=>void;
  wipeBusy:string;t:Record<string,string>;
}){
  const filters:[RoleFilter,string][]=[["all","All"],["organizer",t.rOrg],["player",t.rPlayer],["viewer",t.rView],["suspended","Suspended"]];
  return <div className="ad-card">
    <h3><Ico d={I.users} s={18}/>{t.users}<span className="cnt">{list.length}</span></h3>
    <div className="ad-search">
      <span className="ic"><Ico d={I.search} s={18}/></span>
      <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name, email or region…"/>
    </div>
    <div className="ad-filter-row">
      {filters.map(([k,l])=><button key={k} type="button" className={"ad-filter"+(roleF===k?" on":"")} onClick={()=>setRoleF(k)}>{l}</button>)}
    </div>
    {list.length===0?<Empty label={t.none}/>:
      <div className="ad-list">{list.map(u=>
        <div key={u.id} className="ad-row">
          <span className="ad-av">{(u.name||"?").slice(0,2).toUpperCase()}</span>
          <div className="grow">
            <b>{u.name}{u.suspended&&<span className="ad-badge susp" style={{marginLeft:6}}>SUSPENDED</span>}{u.deleted&&<span className="ad-badge del" style={{marginLeft:6}}>DELETED</span>}</b>
            <small>{u.email}{u.region?" · "+u.region:""}{u.createdAt?" · "+new Date(u.createdAt.toMillis()).toLocaleDateString():""}</small>
          </div>
          <div className="act-group">
            {u.role==="superadmin"?<span className="ad-badge super">SUPER</span>:
              <select className="ad-select" value={u.role} onChange={e=>onRole(u,e.target.value)}>
                <option value="organizer">{t.rOrg}</option><option value="player">{t.rPlayer}</option><option value="viewer">{t.rView}</option>
              </select>}
            {u.role!=="superadmin"&&<>
              <button type="button" className="ad-btn icon" title={u.suspended?"Reactivate":"Suspend"} onClick={()=>onSuspend(u,!u.suspended)}><Ico d={u.suspended?I.undo:I.block} s={16}/></button>
              <button type="button" className="ad-btn icon danger" title="Delete user" disabled={wipeBusy===u.id} onClick={()=>onDelete(u)}><Ico d={I.trash} s={16}/></button>
            </>}
          </div>
        </div>)}
      </div>}
  </div>;
}

function Notifs({nots,nt,setNt,nb,setNb,mode,setMode,targetUid,setTargetUid,targetQ,setTargetQ,targetMatches,sendN,delN,t}:{
  nots:Nt[];nt:string;setNt:(s:string)=>void;nb:string;setNb:(s:string)=>void;
  mode:"global"|"targeted";setMode:(m:"global"|"targeted")=>void;
  targetUid:string;setTargetUid:(s:string)=>void;
  targetQ:string;setTargetQ:(s:string)=>void;targetMatches:Us[];
  sendN:(e:React.FormEvent)=>void;delN:(n:Nt)=>void;t:Record<string,string>;
}){
  return <>
    <div className="ad-card">
      <h3><Ico d={I.send} s={18}/>Send notification</h3>
      <div className="ad-mode-row">
        <button type="button" className={"ad-mode"+(mode==="global"?" on":"")} onClick={()=>setMode("global")}>Global (everyone)</button>
        <button type="button" className={"ad-mode"+(mode==="targeted"?" on":"")} onClick={()=>setMode("targeted")}>To one user</button>
      </div>
      <form className="ad-form" onSubmit={sendN} noValidate>
        {mode==="targeted"&&<div className="ad-target-box">
          <label style={{display:"grid",gap:4,fontSize:".85rem",fontWeight:700,color:"#64748b"}}>
            Target user
            <input value={targetQ} onChange={e=>{setTargetQ(e.target.value);setTargetUid("")}} placeholder="Search name or email…" style={{width:"100%",height:44,border:"1.5px solid #e3e8f2",borderRadius:12,padding:"0 12px",font:"inherit",color:"#0f1b33"}}/>
          </label>
          {targetMatches.length>0&&<div className="ad-target-chips">
            {targetMatches.map(u=><button type="button" key={u.id} className={"ad-target-chip"+(targetUid===u.id?" on":"")} onClick={()=>{setTargetUid(u.id);setTargetQ(u.name+" · "+u.email)}}>
              {u.name} <small>{u.email}</small>
            </button>)}
          </div>}
          {targetUid&&<p style={{margin:"8px 0 0",fontSize:".8rem",color:"#64748b",fontWeight:600}}>Selected: {targetUid}</p>}
        </div>}
        <label>Title<input value={nt} onChange={e=>setNt(e.target.value)} placeholder="Notification title"/></label>
        <label>Message<textarea rows={3} value={nb} onChange={e=>setNb(e.target.value)} placeholder="Write a message…"/></label>
        <button type="submit" className="ad-btn primary" style={{justifySelf:"flex-start",height:44,padding:"0 22px"}}>
          <Ico d={I.send} s={16}/> Send
        </button>
      </form>
    </div>

    <div className="ad-card">
      <h3><Ico d={I.bell} s={18}/>Sent notifications<span className="cnt">{nots.length}</span></h3>
      {nots.length===0?<Empty label={t.none}/>:
        <div className="ad-list">{nots.map(n=>
          <div key={n.id} className="ad-row">
            <div className="grow">
              <b>{n.title}{n.targetUid&&<span className="ad-badge super" style={{marginLeft:6}}>TARGETED</span>}</b>
              <small style={{whiteSpace:"normal",lineHeight:1.35}}>{n.body}</small>
              <small>{when(n.createdAt)}{n.targetUid?" · → "+n.targetUid.slice(0,8)+"…":""}</small>
            </div>
            <button type="button" className="ad-btn icon danger" onClick={()=>delN(n)} title="Delete"><Ico d={I.trash} s={16}/></button>
          </div>)}
        </div>}
    </div>
  </>;
}

function Logs({logs,acts,t}:{logs:Lg[];acts:Ac[];t:Record<string,string>}){
  return <>
    <div className="ad-card">
      <h3><Ico d={I.list} s={18}/>Admin actions<span className="cnt">{logs.length}</span></h3>
      {logs.length===0?<Empty label={t.none}/>:
        <div className="ad-list">{logs.map(l=>
          <div key={l.id} className="ad-row">
            <div className="grow">
              <b>{(t as Record<string,string>)[l.action]??l.action}</b>
              <small>{l.target} {l.detail}</small>
            </div>
            <small style={{color:"#94a3b8",fontWeight:600}}>{when(l.createdAt)}</small>
          </div>)}
        </div>}
    </div>

    <div className="ad-card">
      <h3><Ico d={I.trophy} s={18}/>Match results<span className="cnt">{acts.length}</span></h3>
      {acts.length===0?<Empty label={t.none}/>:
        <div className="ad-list">{acts.map(a=>
          <div key={a.id} className="ad-row">
            <span className="ad-av">⚽</span>
            <div className="grow">
              <b>{a.homePlayer} vs {a.awayPlayer}</b>
              <small>{when(a.createdAt)}</small>
            </div>
          </div>)}
        </div>}
    </div>
  </>;
}

function Stat({label,value,icon,bg,small}:{label:string;value:number;icon:string;bg:string;small?:boolean}){
  return <div className="ad-stat">
    <div className="ad-stat-top">
      <span className="ic" style={{background:bg}}><Ico d={icon} s={16}/></span>
      {label}
    </div>
    <b>{value}</b>
    {!small&&<small>this week</small>}
  </div>;
}

function Empty({label}:{label:string}){
  return <div className="ad-empty">
    <div className="ic"><Ico d={I.empty} s={22}/></div>
    <b>{label}</b>
    <small>Nothing to show yet</small>
  </div>;
}
