import {useEffect,useMemo,useRef,useState} from "react";
import {addDoc,collection,doc,limit,orderBy,query,serverTimestamp,setDoc} from "firebase/firestore";
import type {User} from "firebase/auth";
import {db} from "./firebase";import {useLive} from "./hooks";import {useLang} from "./i18n";import {useSupportUnread,useChatDoc} from "./supportHooks";
import "./sheetStyles";
interface Msg{id:string;text:string;from:"user"|"admin"|"bot";createdAt?:{toMillis():number}|null}
export const hm=(m?:{toMillis():number}|null)=>m?new Date(m.toMillis()).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}):"";
export const SendIc=()=><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3 11.5L21 3l-8.5 18-2.5-7.5z"/></svg>;
export default function SupportChat({user,onClose}:{user:User|null;onClose:()=>void}){
const {t}=useLang();const uid=user?.uid;
const msgs=useLive<Msg>(useMemo(()=>uid?query(collection(db,"supportChats",uid,"messages"),orderBy("createdAt","asc"),limit(300)):null,[uid]));
const un=useSupportUnread(uid);const chat=useChatDoc(uid);
const human=!!chat?.human&&!!chat.humanAt&&Date.now()-chat.humanAt.toMillis()<12*3600*1000;
const [tx,setTx]=useState("");const [busy,setBusy]=useState(false);const [bot,setBot]=useState(false);const [err,setErr]=useState("");const end=useRef<HTMLDivElement>(null);
useEffect(()=>{if(uid&&un)setDoc(doc(db,"supportChats",uid),{uid,userUnread:false},{merge:true}).catch(()=>{})},[uid,un]);
useEffect(()=>{end.current?.scrollIntoView({block:"end"})},[msgs.d.length,bot]);
const send=async()=>{const x=tx.trim();if(!x||!user||busy)return;setBusy(true);setErr("");
const ref=doc(db,"supportChats",user.uid);
const base={uid:user.uid,name:user.displayName||(user.email??"").split("@")[0]||"user",email:user.email??null,photo:user.photoURL??null,lastText:x.slice(0,120),lastAt:serverTimestamp(),userUnread:false};
try{await addDoc(collection(db,"supportChats",user.uid,"messages"),{text:x,from:"user",uid:user.uid,createdAt:serverTimestamp()});
setTx("");
if(human){await setDoc(ref,{...base,adminUnread:true},{merge:true});return}
await setDoc(ref,{...base,adminUnread:false},{merge:true});
setBot(true);
try{const hist=msgs.d.slice(-9).map(m=>({role:m.from==="user"?"user":"assistant",text:m.text}));
const lastM=msgs.d[msgs.d.length-1];if(!(lastM&&lastM.from==="user"&&lastM.text===x))hist.push({role:"user",text:x});
const tok=await user.getIdToken();
const r=await fetch("/api/support-bot",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+tok},body:JSON.stringify({messages:hist})});
if(!r.ok){const d=await r.json().catch(()=>null) as {detail?:string}|null;throw new Error("bot "+r.status+(d?.detail?": "+d.detail:""))}
const j=await r.json() as {reply?:string;human?:boolean};
if(!j.reply)throw new Error("bot empty");
await addDoc(collection(db,"supportChats",user.uid,"messages"),{text:j.reply,from:"bot",uid:user.uid,createdAt:serverTimestamp()});
await setDoc(ref,{lastText:j.reply.slice(0,120),lastAt:serverTimestamp(),userUnread:false,adminUnread:!!j.human,needsHuman:!!j.human},{merge:true})}
catch(e){await setDoc(ref,{adminUnread:true,needsHuman:true},{merge:true}).catch(()=>{});setErr(t.spBotFail+" ("+((e as Error).message||"bot")+")")}
}catch(e){setErr(t.err+" ("+((e as {code?:string}).code??"")+")")}finally{setBot(false);setBusy(false)}};
const cls=(m:Msg)=>"sp-bub "+(m.from==="user"?"me":m.from==="bot"?"them bot":"them");
return<div className="spc" role="dialog" aria-label={t.chatSupport}>
<header className="sp-h"><button type="button" className="sp-b" onClick={onClose} aria-label={t.home}>←</button><h2>{t.chatSupport}</h2></header>
{!user?<div className="sp-m"><p className="sp-note">{t.signin} <a href="#/signin" onClick={onClose}>→</a></p></div>:<>
<div className="sp-m"><div className="sp-bub them bot"><span className="sp-who">🤖 Lasha AI</span>{t.spWelcome}</div>
{msgs.d.map(m=><div key={m.id} className={cls(m)}>{m.from!=="user"&&<span className="sp-who">{m.from==="bot"?"🤖 Lasha AI":"👤 "+t.spTeam}</span>}{m.text}<span className="sp-t">{hm(m.createdAt)}</span></div>)}
{bot&&<div className="sp-bub them bot sp-typing" aria-label="…"><i/><i/><i/></div>}
<div ref={end}/></div>
{err&&<p className="sp-err" role="alert">{err}</p>}
<form className="sp-c" onSubmit={e=>{e.preventDefault();send()}}><input className="sp-in" value={tx} onChange={e=>setTx(e.target.value)} placeholder={t.spPh} aria-label={t.spPh} maxLength={1000}/><button className="sp-send" disabled={busy||!tx.trim()} aria-label="Send"><SendIc/></button></form></>}
</div>}
