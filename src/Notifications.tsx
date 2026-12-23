import {useEffect,useMemo,useState} from "react";
import {onAuthStateChanged,User} from "firebase/auth";
import {collection,query,orderBy,limit,where} from "firebase/firestore";
import {auth,db} from "./firebase";
import {useRelevantIds} from "./useRelevant";
import {useLang} from "./i18n";
import {useLive} from "./hooks";
import type {Activity} from "./types";

export default function Notifications(){
const {t}=useLang();
useEffect(()=>{try{localStorage.setItem("seenN",String(Date.now()))}catch{/* babu ajiya */}},[]);
const act=useLive<Activity>(useMemo(()=>query(collection(db,"activity"),orderBy("createdAt","desc"),limit(120)),[]));
const [user,setUser]=useState<User|null|undefined>(undefined);
useEffect(()=>onAuthStateChanged(auth,u=>setUser(u)),[]);
const rel=useRelevantIds(user?.uid);
const mine=act.d.filter(a=>rel.ids.has(a.competitionId)).slice(0,40);
const personalNotifs=useLive<{id:string;title:string;body:string;createdAt?:{toMillis():number};targetIds?:string[]}>(
  useMemo(()=>user?.uid?query(collection(db,"notifications"),where("targetIds","array-contains",user.uid),orderBy("createdAt","desc"),limit(30)):null,[user?.uid])
);
const globalNotifs=useLive<{id:string;title:string;body:string;createdAt?:{toMillis():number};targetIds?:string[]}>(
  useMemo(()=>user?query(collection(db,"notifications"),where("targetIds","==",[]),orderBy("createdAt","desc"),limit(30)):null,[user])
);
const when=(ms:number)=>{const m=Math.floor((Date.now()-ms)/60000);return m<1?t.now:m<60?`${m} ${t.min} ${t.ago}`:m<1440?`${Math.floor(m/60)} ${t.hr} ${t.ago}`:new Date(ms).toLocaleString()};

// Filter ɗin da ya dace da sabon tsarin targeting
const visibleNotifs = r.d.filter(n => {
  // Global: ba targetUid ba, ba targetIds ba → kowa ya gani
  const isGlobal = !n.targetUid && (!n.targetIds || n.targetIds.length===0);
  if (isGlobal) return true;
  // TargetUid (na baya)
  if (n.targetUid && n.targetUid===user?.uid) return true;
  // TargetIds (array)
  if (n.targetIds && user && n.targetIds.includes(user.uid)) return true;
  return false;
});

return(<div className="app"><header className="ch"><div className="chr"><a className="ib" href="#/" aria-label={t.home}>←</a><h1>{t.notifs}</h1></div></header>
<div className="pad">
<h2 className="nh">{t.recent}</h2>
{user===null?<p className="muted">{t.signin} <a href="#/signin">→</a></p>:act.loading||rel.loading||user===undefined?<p className="muted">{t.loading}</p>:act.err?<p className="muted">{t.err}</p>:mine.length===0?<p className="muted">{t.none}</p>
:mine.map(a=><a key={a.id} className="act" href={`#/competition/${a.competitionId}`}><span className="ai">⚽</span><div className="grow"><b>{t.newRes}: "{a.homePlayer}" vs "{a.awayPlayer}"</b><p className="muted">{a.createdAt?when(a.createdAt.toMillis()):""}</p></div><span className="chev">›</span></a>)}
{visibleNotifs.length>0&&<><h2 className="nh">{t.notifs}</h2>{visibleNotifs.map(n=><div key={n.id} className="prow"><div className="grow"><b>{n.title}</b><p className="muted">{n.body}</p>{n.createdAt&&<p className="muted">{new Date(n.createdAt.toMillis()).toLocaleString()}</p>}</div></div>)}</>}
</div></div>)}
