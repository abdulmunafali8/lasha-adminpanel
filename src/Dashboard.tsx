import {useCallback,useEffect,useMemo,useRef,useState} from "react";
import {onAuthStateChanged,signOut,User} from "firebase/auth";
import {collection,doc,getDoc,query,where,orderBy,limit,updateDoc,setDoc} from "firebase/firestore";
import "./desktop.css";
import OpenLinkDialog from "./OpenLinkDialog";
import {resolveAppLink} from "./appLink";
import {auth,db} from "./firebase";
import {useLang} from "./i18n";
import {useLive} from "./hooks";
import "./sheetStyles";
import {useRelevantIds} from "./useRelevant";
import {useSupportUnread,useInboxUnread} from "./supportHooks";
import SupportChat from "./SupportChat";
import SupportInbox from "./SupportInbox";
import SponsorBanner from "./SponsorBanner";
import {SUPPORT} from "./support";
import {Competition,Organizer,Activity} from "./types";
import {getTheme,setTheme,Theme} from "./theme";

const Logo=({url,name}:{url?:string;name:string})=>url?<img src={url} alt="" loading="lazy"/>:<span className="ph">{name.slice(0,2).toUpperCase()}</span>;
type L<T>={d:T[];loading:boolean;err:boolean};
const Ico=({d}:{d:string})=><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;
const Chev=()=><svg className="chv" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>;
const ChevDown=()=><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>;
const IC={trophy:"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3",bookmark:"M6 3h12v18l-6-4-6 4V3z",users:"M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6M20 19v-1a4 4 0 0 0-3-3.9M15 5.1a3 3 0 0 1 0 5.8",link:"M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",bell:"M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 21a2 2 0 0 0 4 0",user:"M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",globe:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",shield:"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",contacts:"M3 5h18v14H3zM8.5 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5.5 17c.5-2 2-3 3-3s2.5 1 3 3M14 9h5M14 13h4",yt:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M10 8.5v7l6-3.5z",doc:"M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",priv:"M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 11v5M12 8h.01",pin:"M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4",map:"M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zM9 3v15M15 6v15",lang:"M5 8l6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6",target:"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 12h.01"};

type Flt={c:boolean;cv:string;l:boolean;lv:string;k:"all"|"pub"|"org";r:boolean;rv:string;loc:boolean;locv:string;d:boolean;dv:number};
const DEF:Flt={c:false,cv:"NG",l:false,lv:"en",k:"all",r:false,rv:"Abia",loc:false,locv:"",d:false,dv:50};
const COUNTRIES:[string,string][]=[["NG","Nigeria"],["NE","Niger"],["GH","Ghana"],["CM","Cameroon"],["TD","Chad"],["SN","Senegal"],["ML","Mali"],["BF","Burkina Faso"],["CI","Côte d'Ivoire"],["TG","Togo"],["BJ","Benin"],["KE","Kenya"],["ZA","South Africa"],["EG","Egypt"],["GB","United Kingdom"],["US","United States"],["BR","Brasil"]];
const NG_STATES=["Abia","Adamawa","Akwa Ibom","Anambra","Bauchi","Bayelsa","Benue","Borno","Cross River","Delta","Ebonyi","Edo","Ekiti","Enugu","FCT - Abuja","Gombe","Imo","Jigawa","Kaduna","Kano","Katsina","Kebbi","Kogi","Kwara","Lagos","Nasarawa","Niger","Ogun","Ondo","Osun","Oyo","Plateau","Rivers","Sokoto","Taraba","Yobe","Zamfara"];

function getDistanceFromLatLonInKm(lat1:number,lon1:number,lat2:number,lon2:number){
  const R=6371;
  const dLat=(lat2-lat1)*(Math.PI/180);
  const dLon=(lon2-lon1)*(Math.PI/180);
  const a=Math.sin(dLat/2)*Math.sin(dLat/2)+Math.cos(lat1*(Math.PI/180))*Math.cos(lat2*(Math.PI/180))*Math.sin(dLon/2)*Math.sin(dLon/2);
  const c=2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
  return R*c;
}

function normalizeNgState(raw:string):string{
  const s=(raw||"").trim();
  if(!s)return "";
  if(/federal capital|abuja|fct/i.test(s))return "FCT - Abuja";
  const clean=s.replace(/\s+state$/i,"").trim();
  const m=NG_STATES.find(x=>x.toLowerCase()===clean.toLowerCase()||x.toLowerCase().includes(clean.toLowerCase())||clean.toLowerCase().includes(x.toLowerCase()));
  return m||"";
}

const Item=({d,label,href,onClick,badge,on,danger}:{d:string;label:string;href?:string;onClick?:()=>void;badge?:number;on?:boolean;danger?:boolean})=>{
  const body=<><Ico d={d}/><span className="di">{label}</span>{!!badge&&<em className="badge static">{badge}</em>}<Chev/></>;
  const cn="ditem"+(on?" on":"")+(danger?" danger":"");
  return href?<a className={cn} href={href} onClick={onClick}>{body}</a>:<button type="button" className={cn} onClick={onClick}>{body}</button>;
};

export default function Dashboard(){
  const {t,toggle,lang}=useLang();
  const [user,setUser]=useState<User|null>(null);
  const [photo,setPhoto]=useState("");
  const [q,setQ]=useState("");
  const [uCountry,setUCountry]=useState(()=>{try{return localStorage.getItem("uCountry")||"NG"}catch{return"NG"}});
  const [uState,setUState]=useState(()=>{try{return localStorage.getItem("uState")||""}catch{return""}});
  const [uLang,setULang]=useState(()=>{try{return localStorage.getItem("uLang")||"en"}catch{return"en"}});
  const [menu,setMenu]=useState(false);
  const [dlg,setDlg]=useState<""|"contacts"|"loc"|"theme"|"link"|"chat"|"inbox">("");
  const [moreO,setMoreO]=useState(false);
  const [fs,setFs]=useState(false);
  const [lv,setLv]=useState("");
  const [le,setLe]=useState(false);
  const closeLink=useCallback(()=>setDlg(""),[]);
  const [flt,setFlt]=useState<Flt>(()=>{try{return {...DEF,...JSON.parse(localStorage.getItem("dflt")||"{}")}}catch{return DEF}});
  const [dr,setDr]=useState<Flt>(flt);
  const [theme,setThemeS]=useState<Theme>(getTheme());
  const [isAdmin,setIsAdmin]=useState(false);
  const supUnread=useSupportUnread(user?.uid);
  const inboxN=useInboxUnread(isAdmin);
  const [ci,setCi]=useState(0);
  const [wide,setWide]=useState(()=>typeof matchMedia!=="undefined"&&matchMedia("(min-width:1024px)").matches);
  const [coords,setCoords]=useState<{lat:number,lng:number}|null>(null);
  const [tmpC,setTmpC]=useState(uCountry);
  const [tmpS,setTmpS]=useState(uState||"Abia");
  const [tmpL,setTmpL]=useState(uLang);
  const [tmpLoc,setTmpLoc]=useState<{lat:number,lng:number}|null>(coords);
  const autoTried=useRef(false);

  useEffect(()=>{
    if(typeof matchMedia==="undefined")return;
    const mq=matchMedia("(min-width:1024px)");
    const f=()=>setWide(mq.matches);
    f();mq.addEventListener("change",f);
    return()=>mq.removeEventListener("change",f);
  },[]);

  useEffect(()=>{
    return onAuthStateChanged(auth,async u=>{
      setUser(u);
      setIsAdmin(false);
      setPhoto("");
      if(u){
        try{
          const d=(await getDoc(doc(db,"users",u.uid))).data();
          if(d?.deleted||d?.suspended){await signOut(auth);return}
          setIsAdmin(d?.role==="superadmin");
          setPhoto(typeof d?.photoURL==="string"?d.photoURL:"");
          if(d?.country){
            const c=String(d.country).toUpperCase();
            setUCountry(c);
            try{localStorage.setItem("uCountry",c)}catch{}
          }
          if(d?.region){
            const st=normalizeNgState(String(d.region))||String(d.region);
            setUState(st);
            setTmpS(st);
            try{localStorage.setItem("uState",st)}catch{}
          }
        }catch{}
      }
    });
  },[]);

  useEffect(()=>{
    if(autoTried.current)return;
    autoTried.current=true;
    if(!uState){
      detectLocation(undefined,true);
    }
  },[]);

  const follow=useLive<Competition>(useMemo(()=>user?query(collection(db,"competitions"),where("followers","array-contains",user.uid)):null,[user]));
  const mine=useLive<Competition>(useMemo(()=>user?query(collection(db,"competitions"),where("ownerId","==",user.uid)):null,[user]));
  const act=useLive<Activity>(useMemo(()=>query(collection(db,"activity"),orderBy("createdAt","desc"),limit(60)),[]));
  const rel=useRelevantIds(user?.uid);
  const actMine={loading:act.loading||rel.loading,err:act.err,d:act.d.filter(a=>rel.ids.has(a.competitionId)).slice(0,5)};
  const orgs=useLive<Organizer>(useMemo(()=>query(collection(db,"organizers"),limit(60)),[]));
  const pubc=useLive<Competition>(useMemo(()=>query(collection(db,"competitions"),where("isPrivate","==",false),limit(60)),[]));
  const nots=useLive<{id:string;createdAt?:{toMillis():number};targetUid?:string|null}>(useMemo(()=>query(collection(db,"notifications"),orderBy("createdAt","desc"),limit(20)),[]));
  let seen=0;try{seen=Number(localStorage.getItem("seenN")||0)}catch{}
  const unread=nots.d.filter(n=>(!n.targetUid||n.targetUid===user?.uid)&&(n.createdAt?.toMillis()??0)>seen).length+act.d.filter(x=>rel.ids.has(x.competitionId)&&(x.createdAt?.toMillis()??0)>seen).length;

  const close=()=>setMenu(false);
  const go=(id:string)=>{setMenu(false);setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:"smooth"}),60)};
  const ha=lang==="ha";
  const LK=ha?{h:"Buɗe link",sub:"Manna link ɗin gasa, mai shirya ko rajistar ƙungiya da aka aiko maka.",ph:"Link",open:"Buɗe",bad:"Link ɗin bai dace ba"}:{h:"Open link",sub:"Paste the link to a championship, organizer or team registration shared with you.",ph:"Link",open:"Open",bad:t.linkBad};
  const openLink=()=>{setMenu(false);setLv("");setLe(false);setDlg("link")};
  const goLink=()=>{const to=resolveAppLink(lv);if(!to){setLe(true);return}setDlg("");location.hash=to};
  const nm=(user?.displayName||user?.email||"").trim();
  const ini=nm?nm.slice(0,2).toUpperCase():"?";
  const ago=(ms:number)=>{const m=Math.floor((Date.now()-ms)/60000);return m<1?t.now:m<60?`${m} ${t.min} ${t.ago}`:`${Math.floor(m/60)} ${t.hr} ${t.ago}`};
  const state=(x:{loading:boolean;err:boolean;d:unknown[]},sk?:"g"|"c")=>x.loading?(sk==="g"?<div className="grid" aria-busy="true">{[0,1,2,3].map(i=><div key={i} className="sk-org"><i className="sk-img"/><span><i className="sk-b1"/><i className="sk-b2"/></span></div>)}</div>:sk==="c"?<div className="hscroll" aria-busy="true">{[0,1].map(i=><div key={i} className="sk-card"><i className="sk-cv"/><i className="sk-b1"/><i className="sk-b2"/></div>)}</div>:<p className="muted">{t.loading}</p>):x.err?<p className="muted">{t.err}</p>:x.d.length===0?<p className="muted">{t.none}</p>:null;
  const cards=(x:L<Competition>,dots?:boolean)=>{const list=x.d.filter(c=>!(c as unknown as {parentId?:string}).parentId);return state({...x,d:list},"c")??<><div className="hscroll" onScroll={e=>{const el=e.currentTarget;const c=el.firstElementChild as HTMLElement|null;if(c)setCi(Math.round(el.scrollLeft/(c.offsetWidth+12)))}}>{list.map(c=><a key={c.id} className="card" href={`#/competition/${c.id}`}>
    <div className={"cover"+(c.coverUrl?"":" stripes")} style={c.coverUrl?{backgroundImage:`url(${c.coverUrl})`}:undefined}/>
    <div className="clogo"><Logo url={c.logoUrl} name={c.name}/></div><h3>{c.name}</h3><p className="muted">🏆 {c.organizerName}</p></a>)}</div>
    {dots&&list.length>1&&<div className="dots" aria-hidden="true">{list.map((c,i)=><i key={c.id} className={i===ci?"on":""}/>)}</div>}</>};

  const matchesFilter=(item:any,isOrg:boolean)=>{
    const text=(item.name||"").toLowerCase();
    if(q&&!text.includes(q.toLowerCase()))return false;
    if(flt.k==="org"&&!isOrg)return false;
    if(flt.k==="pub"&&isOrg)return false;
    if(flt.c&&(item.country||"").toUpperCase()!==flt.cv)return false;
    if(flt.r&&flt.rv&&!(item.region||"").toLowerCase().includes(flt.rv.toLowerCase()))return false;
    if(flt.loc&&flt.locv&&!coords){
      if(!(item.location||item.region||"").toLowerCase().includes(flt.locv.toLowerCase()))return false;
    }
    if(flt.d&&coords){
      if(item.lat&&item.lng){
        const dist=getDistanceFromLatLonInKm(coords.lat,coords.lng,item.lat,item.lng);
        if(dist>flt.dv)return false;
      }
    }
    return true;
  };

  const filteredPubc={...pubc,d:pubc.d.filter(c=>matchesFilter(c,false))};
  const filteredOrgs={
    ...orgs,
    d:orgs.d.filter(o=>{
      if(!matchesFilter(o,true))return false;
      if(flt.r&&flt.rv){ return true; }
      if(uState&&o.region){
        const or=normalizeNgState(o.region)||o.region;
        return or.toLowerCase()===uState.toLowerCase();
      }
      return true;
    })
  };

  const saveRegionToFirebase=(country:string,region:string)=>{
    if(!auth.currentUser)return;
    const uid=auth.currentUser.uid;
    updateDoc(doc(db,"users",uid),{country,region}).catch(()=>{});
    setDoc(doc(db,"organizers",uid),{country,region},{merge:true}).catch(()=>{});
  };

  const detectLocation=(setTarget?:(c:{lat:number,lng:number}|null)=>void,silent=false)=>{
    if(!navigator.geolocation){
      if(!silent)alert("Wayar ka ba ta da fasalin GPS (Geolocation).");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async pos=>{
        const c={lat:pos.coords.latitude,lng:pos.coords.longitude};
        setCoords(c);
        if(setTarget)setTarget(c);
        setTmpLoc(c);
        setDr(prev=>({...prev,loc:true,locv:`${c.lat.toFixed(4)}, ${c.lng.toFixed(4)}`,d:true}));
        try{
          const res=await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${c.lat}&longitude=${c.lng}&localityLanguage=en`);
          const data=await res.json();
          const countryCode=String(data?.countryCode||"NG").toUpperCase();
          if(countryCode==="NG"){
            const cand=String(data?.principalSubdivision||data?.city||data?.locality||"");
            const st=normalizeNgState(cand);
            if(st){
              setUCountry("NG");
              setUState(st);
              setTmpC("NG");
              setTmpS(st);
              try{
                localStorage.setItem("uCountry","NG");
                localStorage.setItem("uState",st);
              }catch{}
              saveRegionToFirebase("NG",st);
            }
          }
        }catch{}
      },
      ()=>{
        if(!silent)alert("An kasa gano inda kake. Ka tabbatar ka kunna GPS sannan ka bai wa browser izini.");
      }
    );
  };

  const locLabel=uState
    ? (uState.includes("FCT")?`${uState}, ${uCountry}`:`${uState} State, ${uCountry}`)
    : uCountry;

  const headEl=(<header className="dh"><button aria-label={t.menu} className="ib" onClick={()=>setMenu(true)}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button><div className="brand"><svg viewBox="0 0 48 40" width="44" height="37" aria-hidden="true"><path d="M3 12c0 14 8 22 19 24-4-5-6-11-5-18z" fill="#17c25b"/><path d="M45 12c0 14-8 22-19 24 4-5 6-11 5-18z" fill="#17c25b"/><path d="M16 14h16l-1 8c-.6 4-3 6-7 6s-6.4-2-7-6zM21 28h6v4h4v3H17v-3h4z" fill="#fff"/><path d="M17 11l3-5 4 4 4-4 3 5z" fill="#f5c542"/></svg><b>LASHA</b><span>ELITE</span></div>
  <a aria-label={t.notifs} className="ib bell" href="#/notifications"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 22a2.5 2.5 0 0 0 2.4-2H9.6A2.5 2.5 0 0 0 12 22zm7-6v-5a7 7 0 0 0-5-6.7V3.5a2 2 0 0 0-4 0v.8A7 7 0 0 0 5 11v5l-2 2v1h18v-1z"/></svg>{unread>0&&<em className="badge">{unread}</em>}</a></header>);

  const searchEl=(<div className="search ds"><svg className="si" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/></svg><input value={q} onChange={e=>setQ(e.target.value)} placeholder={t.search} aria-label={t.search}/><button className="fb" aria-label={t.flT} onClick={()=>{setDr(flt);setFs(true)}}><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/></svg></button></div>);

  const mainEl=(<main lang={lang}>
    {user&&<SponsorBanner scope="account" uid={user.uid} variant="app" label="Sponsored"/>}
    <section id="follow" style={{display:flt.k==="org"?"none":"block"}}><div className="sh"><h2>{t.follow}</h2><a href="#/following">{t.all} →</a></div>{user?cards(follow,true):<p className="muted">{t.login}</p>}</section>
    <section style={{display:flt.k==="org"?"none":"block"}}><div className="sh"><h2>{t.flPub}</h2></div>{cards(filteredPubc)}</section>
    <section style={{display:flt.k==="org"?"none":"block"}}><div className="sh"><h2>{t.recent}</h2><a href="#/notifications">{t.all} →</a></div>
      {state(actMine)??actMine.d.map(a=><a key={a.id} className="act" href={`#/competition/${a.competitionId}`}><span className="ai">⚽</span>
        <div className="grow"><b>{t.newRes}: "{a.homePlayer}" vs "{a.awayPlayer}"</b><p className="muted">{a.createdAt?ago(a.createdAt.toMillis()):""}</p></div><span className="chev">›</span></a>)}</section>
    <section id="orgs" style={{display:flt.k==="pub"?"none":"block"}}>
      <p className="eyebrow">{t.discover}</p>
      <h2>{t.orgs}</h2>
      <button type="button" className="orgloc" onClick={()=>{setTmpC(uCountry);setTmpS(uState||"Abia");setTmpL(uLang);setTmpLoc(coords);setDlg("loc");}}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight:6}}><path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5"/></svg>
        {locLabel}<span style={{marginLeft:6}}>▾</span>
      </button>
      {state(filteredOrgs,"g")??<><div className="grid org-grid">{(moreO?filteredOrgs.d:filteredOrgs.d.slice(0,8)).map(o=><a key={o.id} className="org" href={`#/organizer/${o.id}`}>
        <div className="ol"><Logo url={o.logoUrl} name={o.name}/></div>
        <div className="org-info"><b>{o.name}</b><p className="muted">📍 {o.region?`${o.region}, ${o.country}`:o.country}</p></div>
      </a>)}</div>{!moreO&&filteredOrgs.d.length>8&&<button type="button" className="orgmore" onClick={()=>setMoreO(true)}>{t.exploreOrgs} →</button>}</>}
    </section>
    {user&&<section style={{display:flt.k==="org"?"none":"block"}}><div className="sh"><h2>{t.mine}</h2></div>{cards(mine)}</section>}
  </main>);

  const navInner=(<>
    <div className="dhead">
      <a className="dprof" href={user?"#/me":"#/signin"} onClick={close}>
        <span className="av">{(photo||user?.photoURL)?<img src={photo||user?.photoURL||""} alt=""/>:<b>{ini}</b>}</span>
        <span className="dn">{user?nm:t.btnIn}</span>
        <Chev/>
      </a>
    </div>
    <div className="dbody">
      {wide&&<Item d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" label={t.home} href="#/" on/>}
      <p className="dsec">{t.tournaments}</p>
      <Item d={IC.trophy} label={t.organize} href={user?"#/organize":"#/signin"} onClick={close}/>
      <Item d={IC.bookmark} label={t.follow} href="#/following" onClick={close}/>
      <Item d={IC.users} label={t.orgsShort} onClick={()=>go("orgs")}/>
      <Item d={IC.link} label={t.openLink} onClick={openLink}/>
      <p className="dsec">{t.helpSec}</p>
      <Item d={IC.contacts} label={t.contactsT} onClick={()=>{setMenu(false);setDlg("contacts")}}/>
      {SUPPORT.youtube&&<Item d={IC.yt} label={t.ytT} onClick={()=>{close();window.open(SUPPORT.youtube,"_blank","noopener")}}/>}
      <Item d={IC.doc} label={t.termsT} onClick={()=>{close();location.hash="#/terms"}}/>
      <Item d={IC.priv} label={t.privPolicy} onClick={()=>{close();location.hash="#/privacy"}}/>
      <p className="dsec">{t.prefs}</p>
      <Item d={IC.pin} label={`${t.locationT}: ${locLabel}`} onClick={()=>{setMenu(false);setTmpC(uCountry);setTmpS(uState||"Abia");setTmpL(uLang);setTmpLoc(coords);setDlg("loc");}}/>
      <Item d={IC.globe} label={t.lang} onClick={toggle}/>
      <Item d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" label={`${t.appTheme}: ${theme==="dark"?t.themeDark:theme==="system"?t.themeSystem:t.themeLight}`} onClick={()=>{setMenu(false);setDlg("theme")}}/>
      <p className="dsec">{t.userSec}</p>
      <Item d={IC.bell} label={t.notifs} href="#/notifications" onClick={close} badge={unread}/>
      <Item d={IC.user} label={user?t.account:t.btnIn} href={user?"#/me":"#/signin"} onClick={close}/>
      {isAdmin&&<Item d={IC.shield} label={t.admin} href="#/admin" onClick={close}/>}
      {isAdmin&&<Item d={IC.contacts} label={t.spInbox} badge={inboxN||undefined} onClick={()=>{setMenu(false);setDlg("inbox")}}/>}
      {user&&<Item d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" label={t.signout} onClick={()=>{close();signOut(auth)}} danger/>}
    </div>
  </>);

  return(<div className={"app"+(wide?" desk":"")}>
    {fs&&<div className="sf-modal">
      <div className="sf-header"><div><h2>{t.flT}</h2><p>{t.flSub}</p></div><button className="sf-x" onClick={()=>setFs(false)}>✕</button></div>
      <div className="sf-card"><div className="sf-card-left"><div className={`sf-checkbox ${dr.c?'on':''}`} onClick={()=>setDr({...dr,c:!dr.c})}/><span className="sf-icon"><Ico d={IC.globe}/></span><div className="sf-info"><small>{t.flCountry}</small><select value={dr.cv} onChange={e=>setDr({...dr,cv:e.target.value,c:true,rv:"Abia"})}>{COUNTRIES.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></div></div><span className="sf-chev"><ChevDown/></span></div>
      <div className="sf-card"><div className="sf-card-left"><div className={`sf-checkbox ${dr.r?'on':''}`} onClick={()=>setDr({...dr,r:!dr.r})}/><span className="sf-icon"><Ico d={IC.map}/></span><div className="sf-info"><small>{t.region}</small>{dr.cv==="NG"?(<select value={dr.rv} onChange={e=>setDr({...dr,rv:e.target.value,r:true})}>{NG_STATES.map(s=><option key={s} value={s}>{s}</option>)}</select>):(<input value={dr.rv} onChange={e=>setDr({...dr,rv:e.target.value,r:true})} placeholder="e.g. Region"/>)}</div></div><span className="sf-chev"><ChevDown/></span></div>
      <div className="sf-card"><div className="sf-card-left"><div className={`sf-checkbox ${dr.l?'on':''}`} onClick={()=>setDr({...dr,l:!dr.l})}/><span className="sf-icon"><Ico d={IC.lang}/></span><div className="sf-info"><small>{t.flLang}</small><select value={dr.lv} onChange={e=>setDr({...dr,lv:e.target.value,l:true})}><option value="en">English</option><option value="ha">Hausa</option></select></div></div><span className="sf-chev"><ChevDown/></span></div>
      <div className="sf-card"><div className="sf-card-left"><div className={`sf-checkbox ${dr.loc?'on':''}`} onClick={()=>setDr({...dr,loc:!dr.loc})}/><span className="sf-icon"><Ico d={IC.target}/></span><div className="sf-info"><small>{t.location}</small><input value={dr.locv} onChange={e=>setDr({...dr,locv:e.target.value,loc:true})} placeholder="-" className="sf-input-transparent"/></div></div><button className="sf-chev" onClick={()=>detectLocation()} style={{background:"none",border:"none",cursor:"pointer",fontSize:"1.2rem",color:"#fff"}}>↻</button></div>
      <div className="sf-toggle-card"><div className="sf-toggle-row"><b>{t.maxDistance}</b><button className={`sf-switch ${dr.d?'on':''}`} onClick={()=>{if(!dr.d&&!coords)detectLocation();else setDr({...dr,d:!dr.d})}}/></div>{dr.d?(<div className="sf-slider-row"><input type="range" min="5" max="500" step="5" value={dr.dv} onChange={e=>setDr({...dr,dv:Number(e.target.value)})} className="sf-slider"/><b className="sf-slider-val">{dr.dv} km</b></div>):(<small style={{color:"#94a3b8"}}>{t.enableLoc}</small>)}</div>
      <h3 style={{fontSize:"1.2rem",margin:"0 0 16px",color:"#fff"}}>{t.tournamentAndOrganizers}</h3>
      <div className="sf-pills">{(["all","pub","org"] as const).map(k=><button key={k} className={`sf-pill ${dr.k===k?'on':''}`} onClick={()=>setDr({...dr,k})}>{k==="all"?t.flAllC:k==="pub"?t.publicChamp:t.orgsShort}</button>)}</div>
      <div className="sf-footer"><button className="sf-btn" onClick={()=>{setFlt(DEF);setDr(DEF);setFs(false)}}>{t.clearFilters}</button><button className="sf-btn primary" onClick={()=>{setFlt(dr);setFs(false)}}>{t.save}</button></div>
    </div>}

    {dlg==="loc"&&<div className="loc-ov" onClick={()=>setDlg("")}>
      <div className="loc-card" role="dialog" aria-label={t.locationT} onClick={e=>e.stopPropagation()}>
        <div className="loc-top">
          <div className="loc-ic"><Ico d={IC.pin}/></div>
          <button className="loc-x" onClick={()=>setDlg("")}>✕</button>
        </div>
        <h2>{t.locationT}</h2>
        <p className="loc-sub">Choose your country, region and language to see content that matters to you.</p>
        <div className="loc-dd">
          <select value={tmpC} onChange={e=>{setTmpC(e.target.value);if(e.target.value==="NG"&&!NG_STATES.includes(tmpS))setTmpS("Abia")}}>{COUNTRIES.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>
          <span className="loc-chev"><ChevDown/></span>
        </div>
        <div className="loc-dd">
          {tmpC==="NG"?(<select value={tmpS} onChange={e=>setTmpS(e.target.value)}>{NG_STATES.map(s=><option key={s} value={s}>{s}</option>)}</select>):(<input value={tmpS} onChange={e=>setTmpS(e.target.value)} placeholder="Region"/>)}
          <span className="loc-chev"><ChevDown/></span>
        </div>
        <div className="loc-dd">
          <select value={tmpL} onChange={e=>setTmpL(e.target.value)}><option value="en">English</option><option value="ha">Hausa</option></select>
          <span className="loc-chev"><ChevDown/></span>
        </div>
        <div className="loc-gps">
          <span className="loc-tar"><Ico d={IC.target}/></span>
          <span className="loc-gpstxt">{tmpLoc?`${tmpLoc.lat.toFixed(4)}, ${tmpLoc.lng.toFixed(4)}`:"Location not available"}</span>
          <button className="loc-ref" onClick={()=>detectLocation(setTmpLoc)}>↻</button>
        </div>
        <div className="loc-btns">
          <button className="loc-cancel" onClick={()=>setDlg("")}>Cancel</button>
          <button className="loc-save" onClick={()=>{
            setUCountry(tmpC);
            const st=tmpC==="NG"?(normalizeNgState(tmpS)||tmpS):tmpS;
            setUState(st);
            setULang(tmpL);
            try{localStorage.setItem("uCountry",tmpC);localStorage.setItem("uState",st);localStorage.setItem("uLang",tmpL)}catch{}
            saveRegionToFirebase(tmpC,st);
            setDlg("");
          }}>Save</button>
        </div>
      </div>
    </div>}

    {dlg==="link"&&<OpenLinkDialog title={LK.h} sub={LK.sub} placeholder={LK.ph} cancel={t.cancel} open={LK.open} value={lv} error={le?LK.bad:""} onChange={v=>{setLv(v);setLe(false)}} onClose={closeLink} onSubmit={goLink}/>}
    {dlg==="theme"&&<div className="sh-wrap" onClick={()=>setDlg("")}><div className="sh-sheet" role="dialog" aria-label={t.appTheme} onClick={e=>e.stopPropagation()}>
      <h2 className="th-h">{t.appTheme}</h2><p className="sh-sub">{t.themeSub}</p>
      {([["system",t.themeSystem,t.themeSystemD,"M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2"],["light",t.themeLight,t.themeLightD,"M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"],["dark",t.themeDark,t.themeDarkD,"M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"]] as [Theme,string,string,string][]).map(([k,n,s,d])=><button type="button" key={k} className={"th-opt"+(theme===k?" on":"")} onClick={()=>{setTheme(k);setThemeS(k);setDlg("")}}><Ico d={d}/><span><b>{n}</b><small>{s}</small></span>{theme===k&&<i className="th-ck">✓</i>}</button>)}
    </div></div>}
    {dlg==="chat"&&<SupportChat user={user} onClose={()=>setDlg("")}/>}
    {dlg==="inbox"&&<SupportInbox user={user} isAdmin={isAdmin} onClose={()=>setDlg("")}/>}
    {dlg==="contacts"&&<div className="mo-wrap" onClick={()=>setDlg("")}><div className="ct-box" role="dialog" aria-label={t.contactsT} onClick={e=>e.stopPropagation()}><h2>{t.contactsT}</h2>
      <button type="button" className="ct-row ct-chat" onClick={()=>setDlg("chat")}><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path fill="#d9d4e5" d="M5 3h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-5 4V4a1 1 0 0 1 1-1z"/><path fill="#2a2a33" d="M8 8h8v1.6H8zM8 11.5h5v1.6H8z"/></svg><span><b>{t.chatSupport}</b><small>{t.chatHere}</small></span>{supUnread&&<i className="ct-dot"/>}</button>
      {SUPPORT.email&&<a className="ct-row" href={"mailto:"+SUPPORT.email}><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path fill="#d9d4e5" d="M3 5h18a1 1 0 0 1 1 1v.6l-10 6-10-6V6a1 1 0 0 1 1-1zM2 8.9l10 6 10-6V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/></svg><span>{SUPPORT.email}</span></a>}
      {SUPPORT.whatsapp&&<a className="ct-row" href={"https://wa.me/"+SUPPORT.whatsapp.replace(/\D/g,"")} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path fill="#3dbb4a" d="M5 3h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-5 4V4a1 1 0 0 1 1-1z"/></svg><span>WhatsApp</span></a>}
      {SUPPORT.telegram&&<a className="ct-row" href={SUPPORT.telegram} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path fill="#1e88e5" d="M5 3h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-5 4V4a1 1 0 0 1 1-1z"/></svg><span>Telegram</span></a>}
      {!(SUPPORT.email||SUPPORT.whatsapp||SUPPORT.telegram)&&<p className="ct-none">{t.none}</p>}
    </div></div>}

    {wide?<div className="shell"><nav className="drawer side" aria-label={t.menu}><div className="sbrand"><b>LASHA</b><span>ELITE</span></div>{navInner}</nav><div className="dmain">{headEl}{searchEl}{mainEl}</div></div>
      :<>{headEl}{menu&&<div className="scrim" onClick={close}><nav className="drawer" onClick={e=>e.stopPropagation()}>{navInner}</nav></div>}{searchEl}{mainEl}</>}
  </div>);
                 }
