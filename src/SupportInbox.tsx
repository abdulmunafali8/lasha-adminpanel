import {useEffect,useMemo,useRef,useState} from "react";
import {addDoc,collection,doc,limit,orderBy,query,serverTimestamp,updateDoc} from "firebase/firestore";
import type {User} from "firebase/auth";
import {db} from "./firebase";import {useLive} from "./hooks";import {useLang} from "./i18n";
import {hm,SendIc} from "./SupportChat";
import "./sheetStyles";
interface Chat{id:string;name?:string;email?:string|null;photo?:string|null;lastText?:string;lastAt?:{toMillis():number}|null;adminUnread?:boolean;needsHuman?:boolean}
interface Msg{id:string;text:string;from:"user"|"admin"|"bot";createdAt?:{toMillis():number}|null}
const Av=({n,p}:{n:string;p?:string|null})=>p?<img className="sp-av" src={p} alt="" width={46} height={46}/>:<span className="sp-av">{(n||"?").slice(0,2).toUpperCase()}</span>;
export default function SupportInbox({user,isAdmin,onClose}:{user:User|null;isAdmin:boolean;onClose:()=>void}){
const {t}=useLang();
const chats=useLive<Chat>(useMemo(()=>isAdmin?query(collection(db,"supportChats"),orderBy("lastAt","desc"),limit(100)):null,[isAdmin]));
const [sel,setSel]=useState("");const cur=chats.d.find(c=>c.id===sel);
const msgs=useLive<Msg>(useMemo(()=>sel&&isAdmin?query(collection(db,"supportChats",sel,"messages"),orderBy("createdAt","asc"),limit(300)):null,[sel,isAdmin]));
const [tx,setTx]=useState("");const [busy,setBusy]=useState(false);const [err,setErr]=useState("");const end=useRef<HTMLDivElement>(null);
useEffect(()=>{if(sel&&cur?.adminUnread)updateDoc(doc(db,"supportChats",sel),{adminUnread:false}).catch(()=>{})},[sel,cur?.adminUnread]);
useEffect(()=>{end.current?.scrollIntoView({block:"end"})},[msgs.d.length,sel]);
const send=async()=>{const x=tx.trim();if(!x||!sel||!user||busy)return;setBusy(true);setErr("");
try{await addDoc(collection(db,"supportChats",sel,"messages"),{text:x,from:"admin",uid:user.uid,createdAt:serverTimestamp()});
await updateDoc(doc(db,"supportChats",sel),{lastText:x.slice(0,120),lastAt:serverTimestamp(),userUnread:true,adminUnread:false,needsHuman:false,human:true,humanAt:serverTimestamp()});setTx("")}
catch(e){setErr(t.err+" ("+((e as {code?:string}).code??"")+")")}finally{setBusy(false)}};
if(!isAdmin)return<div className="spc"><header className="sp-h"><button type="button" className="sp-b" onClick={onClose} aria-label={t.home}>←</button><h2>{t.spInbox}</h2></header><div className="sp-m"><p className="sp-note">{t.spNoAdmin}</p></div></div>;
return<div className="spc" role="dialog" aria-label={t.spInbox}>
<header className="sp-h"><button type="button" className="sp-b" onClick={()=>sel?setSel(""):onClose()} aria-label={t.home}>←</button><h2>{sel?(cur?.name||t.spInbox):t.spInbox}</h2></header>
{!sel?<div className="sp-m">{chats.loading?<p className="sp-note">{t.loading}</p>:chats.d.length===0?<p className="sp-note">{t.spEmpty}</p>
:chats.d.map(c=><button type="button" key={c.id} className="sp-row" onClick={()=>setSel(c.id)}><Av n={c.name||"?"} p={c.photo}/><span className="sp-rt"><b>{c.name||c.email||c.id.slice(0,6)}</b><small>{c.lastText||""}</small>{c.needsHuman&&<small className="sp-nh">👤 {t.spNeedHuman}</small>}</span><span className="sp-rs"><small>{hm(c.lastAt)}</small>{c.adminUnread&&<i className="ct-dot"/>}</span></button>)}</div>
:<><div className="sp-m">{msgs.d.map(m=><div key={m.id} className={"sp-bub "+(m.from==="user"?"them":m.from==="bot"?"me bot":"me")}>{m.from==="bot"&&<span className="sp-who">🤖 Lasha AI</span>}{m.text}<span className="sp-t">{hm(m.createdAt)}</span></div>)}<div ref={end}/></div>
{err&&<p className="sp-err" role="alert">{err}</p>}
<form className="sp-c" onSubmit={e=>{e.preventDefault();send()}}><input className="sp-in" value={tx} onChange={e=>setTx(e.target.value)} placeholder={t.spPh} aria-label={t.spPh} maxLength={1000}/><button className="sp-send" disabled={busy||!tx.trim()} aria-label="Send"><SendIc/></button></form></>}
</div>}
