import {useEffect,useMemo,useRef,useState} from "react";
import {collection,doc,increment,query,updateDoc} from "firebase/firestore";
import {db} from "./firebase";
import {useLive} from "./hooks";

interface Sponsor{
  id:string;title:string;main?:boolean;logo?:string;appBanner?:string;siteBanner?:string;
  bannerTime?:number;site?:string;phone?:string;createdAt?:number;impressions?:number;clicks?:number
}

const CSS=`
.sps{margin:16px 0;border-radius:18px;overflow:hidden;background:#fff;border:1px solid #e3e8f2;box-shadow:0 2px 10px rgba(16,34,77,.06)}
.sps-head{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #eef2fb;background:#f7f9fd}
.sps-head .dot{width:6px;height:6px;border-radius:50%;background:#94a3b8;flex:none}
.sps-head .lbl{font-size:.7rem;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#64748b}
.sps-head .who{margin-left:auto;font-size:.78rem;font-weight:700;color:#10224d;letter-spacing:0;text-transform:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%}
.sps-body{position:relative;background:#eef2fb}
.sps-body img{width:100%;height:auto;display:block;cursor:pointer}
.sps-body.app img{aspect-ratio:805/453;object-fit:cover}
.sps-body.site img{aspect-ratio:970/90;object-fit:cover}
.sps-body .dots{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);display:flex;gap:5px;padding:4px 8px;border-radius:999px;background:rgba(0,0,0,.28)}
.sps-body .dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.55)}
.sps-body .dots i.on{background:#fff}
@media (min-width:720px){.sps{max-width:520px;margin-left:auto;margin-right:auto}}
`;

export default function SponsorBanner({
  scope="tournament", cid, uid, variant="app", label="Sponsored"
}:{
  scope?:"tournament"|"account"; cid?:string; uid?:string;
  variant?:"app"|"site"; label?:string
}){
  const [idx,setIdx]=useState(0);
  const seen=useRef<Set<string>>(new Set());

  const q=useMemo(()=>{
    if(scope==="tournament"&&cid)return query(collection(db,"competitions",cid,"sponsors"));
    if(scope==="account"&&uid)return query(collection(db,"users",uid,"sponsors"));
    return null;
  },[scope,cid,uid]);
  const list=useLive<Sponsor>(q).d;
  const field=variant==="site"?"siteBanner":"appBanner";
  const usable=useMemo(
    ()=>list.filter(x=>!!x[field]).sort((a,b)=>Number(!!b.main)-Number(!!a.main)),
    [list,field]
  );

  useEffect(()=>{
    if(usable.length<=1)return;
    const ms=Math.max(2000,(usable[idx]?.bannerTime??7)*1000);
    const t=setTimeout(()=>setIdx(i=>(i+1)%usable.length),ms);
    return ()=>clearTimeout(t);
  },[idx,usable]);

  useEffect(()=>{ if(idx>=usable.length)setIdx(0); },[usable.length,idx]);

  useEffect(()=>{
    const cur=usable[idx];
    if(!cur||!cur.id)return;
    const key=`sp_imp_${cur.id}`;
    try{ if(sessionStorage.getItem(key))return; sessionStorage.setItem(key,"1"); }
    catch{ /* private mode */ }
    if(seen.current.has(cur.id))return;
    seen.current.add(cur.id);
    const ref=scope==="account"&&uid
      ?doc(db,"users",uid,"sponsors",cur.id)
      :cid?doc(db,"competitions",cid,"sponsors",cur.id):null;
    if(ref)updateDoc(ref,{impressions:increment(1)}).catch(()=>{});
  },[idx,usable,scope,cid,uid]);

  if(usable.length===0)return null;
  const cur=usable[idx];
  const img=cur[field]!;
  const open=async()=>{
    const ref=scope==="account"&&uid
      ?doc(db,"users",uid,"sponsors",cur.id)
      :cid?doc(db,"competitions",cid,"sponsors",cur.id):null;
    if(ref)updateDoc(ref,{clicks:increment(1)}).catch(()=>{});
    if(cur.site){window.open(cur.site,"_blank","noopener");}
    else if(cur.phone){location.href="tel:"+cur.phone.replace(/\s+/g,"");}
  };

  return(<>
    <style>{CSS}</style>
    <div className="sps">
      {label&&(
        <div className="sps-head">
          <span className="dot"/>
          <span className="lbl">{label}</span>
          <span className="who">{cur.title}</span>
        </div>
      )}
      <div className={"sps-body "+variant}>
        <img src={img} alt={cur.title} loading="lazy" onClick={open}/>
        {usable.length>1&&(
          <div className="dots">
            {usable.map((_,i)=><i key={i} className={i===idx?"on":""}/>)}
          </div>
        )}
      </div>
    </div>
  </>);
}
