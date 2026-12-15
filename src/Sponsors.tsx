import {useMemo,useState} from "react";
import {addDoc,collection,deleteDoc,doc,query,orderBy,updateDoc} from "firebase/firestore";
import {db,uploadImg} from "./firebase";
import {useLive} from "./hooks";
import "./sponsorsPollsStyles";

interface Sponsor{
  id:string;title:string;main?:boolean;logo?:string;appBanner?:string;siteBanner?:string;
  bannerTime?:number;site?:string;phone?:string;scope?:"tournament"|"account";createdAt?:number;
  impressions?:number;clicks?:number
}
const Ico=({d,s=22}:{d:string;s?:number})=><svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={d}/></svg>;
const I={back:"M19 12H5M12 5l-7 7 7 7",plus:"M12 5v14M5 12h14",trophy:"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",user:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",img:"M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01",clock:"M12 8v4l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18"};

export default function Sponsors({cid,uid,onClose}:{cid:string;uid:string;onClose:()=>void}){
  const tList=useLive<Sponsor>(useMemo(()=>query(collection(db,"competitions",cid,"sponsors"),orderBy("createdAt","desc")),[cid])).d;
  const aList=useLive<Sponsor>(useMemo(()=>uid?query(collection(db,"users",uid,"sponsors"),orderBy("createdAt","desc")):null,[uid])).d;

  const [open,setOpen]=useState(false);
  const [ed,setEd]=useState<Sponsor|null>(null);
  const [title,setTitle]=useState("");
  const [main,setMain]=useState(false);
  const [time,setTime]=useState(7);
  const [site,setSite]=useState("");
  const [phone,setPhone]=useState("");
  const [logo,setLogo]=useState("");
  const [appB,setAppB]=useState("");
  const [siteB,setSiteB]=useState("");
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState("");

  const start=(x:Sponsor|null,scope:"tournament"|"account"="tournament")=>{
    setEd(x);
    setTitle(x?.title??"");
    setMain(!!x?.main);
    setTime(x?.bannerTime??7);
    setSite(x?.site??"");
    setPhone(x?.phone??"");
    setLogo(x?.logo??"");
    setAppB(x?.appBanner??"");
    setSiteB(x?.siteBanner??"");
    setMsg("");
    (window as unknown as {__spScope?:string}).__spScope=scope;
    setOpen(true);
  };

  const pick=async(f:File|null,set:(s:string)=>void)=>{
    if(!f)return;
    if(!f.type.startsWith("image/")||f.size>3*1024*1024){setMsg("Image only, max 3MB");return}
    try{
      const url=await uploadImg(`competitions/${uid}/${cid}/sponsors/${Date.now()}-${f.name.replace(/\s+/g,"_")}`,f);
      set(url);
    }catch{setMsg("Upload failed");}
  };

  const save=async()=>{
    if(title.trim().length<2){setMsg("Enter a title");return}
    setBusy(true);setMsg("");
    try{
      const scope=ed?.scope??((window as unknown as {__spScope?:string}).__spScope==="account"?"account":"tournament");
      const data={
        title:title.trim(),main,logo:logo||null,appBanner:appB||null,siteBanner:siteB||null,
        bannerTime:time,site:site.trim()||null,phone:phone.trim()||null,
        scope,createdAt:ed?.createdAt??Date.now(),
        impressions:ed?.impressions??0,clicks:ed?.clicks??0
      };
      if(scope==="account"){
        if(ed)await updateDoc(doc(db,"users",uid,"sponsors",ed.id),data);
        else await addDoc(collection(db,"users",uid,"sponsors"),data);
      }else{
        if(ed)await updateDoc(doc(db,"competitions",cid,"sponsors",ed.id),data);
        else await addDoc(collection(db,"competitions",cid,"sponsors"),data);
      }
      setOpen(false);
    }catch{setMsg("Could not save");}
    finally{setBusy(false);}
  };

  const del=async(x:Sponsor,scope:"tournament"|"account")=>{
    if(!confirm("Remove this sponsor?"))return;
    if(scope==="account")await deleteDoc(doc(db,"users",uid,"sponsors",x.id)).catch(()=>{});
    else await deleteDoc(doc(db,"competitions",cid,"sponsors",x.id)).catch(()=>{});
  };

  const Sec=({icon,label,items,scope}:{icon:string;label:string;items:Sponsor[];scope:"tournament"|"account"})=>(
    <div className="sp-sec">
      <div className="sp-sechead"><span className="ic"><Ico d={icon}/></span>{label}<span className="cnt">{items.length}</span></div>
      {items.length===0?<div className="sp-empty">No data yet</div>:
        items.map(x=><div key={x.id} className="sp-item" onClick={()=>start(x,scope)}>
          {x.logo?<img src={x.logo} alt=""/>:<div style={{width:52,height:52,borderRadius:10,background:"#eef2fb",display:"grid",placeItems:"center",fontWeight:800}}>{x.title.slice(0,2).toUpperCase()}</div>}
          <div className="g"><b>{x.title}</b><small>{x.main?"Main sponsor":""}{x.site?` · ${x.site}`:""}</small></div>
          <button type="button" onClick={e=>{e.stopPropagation();del(x,scope)}}>✕</button>
        </div>)}
    </div>
  );

  return(<div className="sp-page">
    <header className="sp-hd">
      <button onClick={onClose}>←</button>
      <h1>Sponsors</h1>
      <button onClick={()=>start(null)}>＋</button>
    </header>
    <div className="sp-body">
      <Sec icon={I.trophy} label="Registered in the tournament" items={tList} scope="tournament"/>
      <Sec icon={I.user} label="Registered in your account" items={aList} scope="account"/>
    </div>

    {open&&<div className="sp-ov" onClick={()=>setOpen(false)}>
      <div className="sp-sheet" onClick={e=>e.stopPropagation()}>
        <div className="sp-sheet-top"><h2>Sponsors</h2><button onClick={()=>setOpen(false)}>✕</button></div>

        <div className="sp-row">
          <label className="sp-logo">
            {logo?<img src={logo} alt=""/>:<><span>📷</span><small>150x150</small></>}
            <input type="file" accept="image/*" hidden onChange={e=>pick(e.target.files?.[0]??null,setLogo)}/>
          </label>
          <div className="sp-fl"><span>Title</span><input value={title} onChange={e=>setTitle(e.target.value)}/></div>
        </div>

        <label className="sp-chk"><input type="checkbox" checked={main} onChange={e=>setMain(e.target.checked)}/>Main sponsor</label>

        <div className="sp-ban">
          <div className="sp-ban-hd"><span><Ico d={I.img} s={18}/> App banner</span><small>805x453</small></div>
          <label className="sp-add">
            {appB?<img src={appB} alt=""/>:<><Ico d={I.plus}/><span>Add</span></>}
            <input type="file" accept="image/*" hidden onChange={e=>pick(e.target.files?.[0]??null,setAppB)}/>
          </label>
        </div>

        <div className="sp-ban">
          <div className="sp-ban-hd"><span><Ico d={I.img} s={18}/> Site banner</span><small>970x90</small></div>
          <label className="sp-add" style={{height:72}}>
            {siteB?<img src={siteB} alt=""/>:<><Ico d={I.plus}/><span>Add</span></>}
            <input type="file" accept="image/*" hidden onChange={e=>pick(e.target.files?.[0]??null,setSiteB)}/>
          </label>
        </div>

        <div className="sp-time"><span><Ico d={I.clock} s={18}/> Banner time</span><b>{time} Seconds</b></div>
        <input className="sp-range" type="range" min={1} max={15} value={time} onChange={e=>setTime(Number(e.target.value))}/>

        <div className="sp-fl"><span>Site</span><input placeholder="https://" value={site} onChange={e=>setSite(e.target.value)}/></div>
        <div className="sp-fl" style={{marginTop:14}}><span>Telephone</span><input value={phone} onChange={e=>setPhone(e.target.value)}/></div>

        {msg&&<p style={{color:"#d92d3a",fontWeight:700}}>{msg}</p>}
        <div className="sp-foot"><button className="sp-save" disabled={busy} onClick={save}>{busy?"Saving...":"Save"}</button></div>
      </div>
    </div>}
  </div>);
}
