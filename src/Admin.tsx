import {useEffect,useMemo,useRef,useState} from "react";
import {onAuthStateChanged,User} from "firebase/auth";
import {collection,doc,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,query,orderBy,limit,serverTimestamp,writeBatch} from "firebase/firestore";
import {auth,db} from "./firebase";
import {useLang} from "./i18n";
import {useLive} from "./hooks";
import SupportInbox from "./SupportInbox";

const APP_URL="https://lasha-elite.vercel.app";

type Ts={toMillis():number}|undefined;
const when=(x:Ts)=>x?new Date(x.toMillis()).toLocaleString():"";
const ago=(x:Ts)=>{
  if(!x)return "";
  const ms=x.toMillis();
  const m=Math.floor((Date.now()-ms)/60000);
  if(m<1)return "now";
  if(m<60)return m+"m";
  if(m<1440)return Math.floor(m/60)+"h";
  return Math.floor(m/1440)+"d";
};
interface Cp{id:string;name:string;organizerName?:string;status?:string;isPrivate?:boolean;ownerId?:string;createdAt?:Ts;followers?:string[]}
interface Us{id:string;name:string;email:string;role:string;country?:string;region?:string;createdAt?:Ts;suspended?:boolean;deleted?:boolean}
interface Nt{id:string;title:string;body:string;createdAt?:Ts;targetUid?:string|null}
interface Lg{id:string;action:string;target?:string;detail?:string;createdAt?:Ts}
interface Ac{id:string;homePlayer:string;awayPlayer:string;createdAt?:Ts}
interface Sp{id:string;title:string;main?:boolean;impressions?:number;clicks?:number;cid?:string;cname?:string}
type Tab="h"|"c"|"u"|"n"|"s"|"l";
type RoleFilter="all"|"organizer"|"player"|"viewer"|"suspended";

const ADMIN_CSS=`
/* ============ BASE LAYOUT ============ */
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

.ad-gstat{display:flex;align-items:center;gap:14px;border-radius:16px;padding:16px;color:#fff;box-shadow:0 6px 20px rgba(16,34,77,.15);transition:transform .15s}
.ad-gstat:hover{transform:translateY(-2px)}
.ad-gstat .ic{width:48px;height:48px;border-radius:14px;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:none;border:1px solid rgba(255,255,255,.15)}
.ad-gstat b{font-size:1.7rem;font-weight:800;line-height:1;display:block}
.ad-gstat .lbl{font-size:.78rem;font-weight:700;opacity:.9;margin-top:2px;text-transform:uppercase;letter-spacing:.05em}
.ad-gstat .trend{font-size:.72rem;font-weight:600;opacity:.85;margin-top:4px}
.ad-gstat.blue{background:linear-gradient(135deg,#2a4a8f,#10224d)}
.ad-gstat.pink{background:linear-gradient(135deg,#ec4899,#be185d)}
.ad-gstat.green{background:linear-gradient(135deg,#10b981,#047857)}
.ad-gstat.orange{background:linear-gradient(135deg,#f97316,#c2410c)}

.ad-grid-3{display:grid;gap:16px;margin-top:16px}
@media(min-width:900px){.ad-grid-3{grid-template-columns:1.2fr 1fr .9fr}}
.ad-grid-2{display:grid;gap:16px;margin-top:16px}
@media(min-width:900px){.ad-grid-2{grid-template-columns:1fr 1fr}}

.ad-card{background:#fff;border:1px solid #e3e8f2;border-radius:16px;padding:16px}
.ad-card-head{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.ad-card-head h3{margin:0;font-size:1rem;font-weight:800;color:#10224d;display:flex;align-items:center;gap:8px;flex:1}
.ad-pill-btn{background:#eef2fb;border:0;color:#2a4a8f;font:inherit;font-weight:700;font-size:.78rem;border-radius:999px;padding:6px 12px;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
.ad-pill-btn:hover{background:#e0e7ff}
.ad-pill-btn:disabled{opacity:.5;cursor:default}

.ad-sponsor-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:4px}
.ad-mini{background:#f8fafc;border:1px solid #e3e8f2;border-radius:12px;padding:10px;display:grid;gap:4px;text-align:center}
.ad-mini .mic{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:#fff;margin:0 auto}
.ad-mini small{font-size:.62rem;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.05em}
.ad-mini b{font-size:1.3rem;font-weight:800;color:#10224d;line-height:1}

.ad-sub{font-size:.72rem;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.06em;margin-bottom:6px;padding:0 4px}

.ad-rank{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;font-weight:900;font-size:.86rem;flex:none}
.ad-rank.gold{background:#fef3c7;color:#92400e}
.ad-rank.silver{background:#f1f5f9;color:#475569}
.ad-rank.bronze{background:#fed7aa;color:#9a3412}

.ad-perf-right{display:grid;justify-items:end;gap:4px;text-align:right}
.ad-perf-clicks{font-size:.85rem;font-weight:800;color:#10224d}

.ad-stack{display:grid;gap:16px}
.ad-qa-stack{display:grid;gap:8px}
.ad-qa{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;font:inherit;font-weight:800;font-size:.92rem;cursor:pointer;text-decoration:none;border:0;text-align:left;color:#fff;transition:transform .12s,box-shadow .12s}
.ad-qa.purple{background:linear-gradient(135deg,#8b5cf6,#6d28d9)}
.ad-qa.pink{background:linear-gradient(135deg,#ec4899,#be185d)}
.ad-qa.navy{background:linear-gradient(135deg,#2a4a8f,#10224d)}
.ad-qa.green{background:linear-gradient(135deg,#10b981,#047857)}
.ad-qa:hover{transform:translateX(2px);box-shadow:0 6px 14px rgba(0,0,0,.15)}

.ad-promo{background:linear-gradient(135deg,#0b1a3d 0%,#10224d 55%,#2a4a8f 100%);color:#fff;border-radius:16px;padding:18px;display:flex;gap:14px;align-items:center;box-shadow:0 8px 24px rgba(16,34,77,.25)}
.ad-promo .cup{font-size:2.4rem;line-height:1}
.ad-promo b{font-size:1.1rem;font-weight:900;letter-spacing:.04em}
.ad-promo .sub{font-size:.72rem;font-weight:800;color:#f2c14e;letter-spacing:.12em;margin-top:2px}
.ad-promo small{display:block;font-size:.76rem;color:#cbd3ea;font-weight:600;margin-top:6px}
.ad-promo .join{display:inline-flex;align-items:center;gap:5px;margin-top:10px;background:#f2c14e;color:#0b1a3d;font-weight:800;font-size:.8rem;padding:6px 12px;border-radius:999px;text-decoration:none}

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

.ad-tour-row{display:flex;align-items:center;gap:12px;padding:12px 4px;border-bottom:1px solid #eef2fb;text-decoration:none;color:inherit}
.ad-tour-row:last-child{border-bottom:0}
.ad-tour-row:hover{background:#f8fafc;border-radius:10px}
.ad-tour-left{display:flex;align-items:center;gap:10px;flex:1;min-width:0}
.ad-tour-icon{width:36px;height:36px;border-radius:10px;background:#eef2fb;color:#10224d;display:grid;place-items:center;flex:none}
.ad-tour-left b{font-size:.95rem;font-weight:800;color:#10224d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-tour-right{display:flex;align-items:center;gap:8px;flex:none}
.ad-date{font-size:.72rem;font-weight:700;color:#94a3b8}
.ad-tour-right svg{color:#cbd5e1}

.ad-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.66rem;font-weight:800;letter-spacing:.03em;text-transform:uppercase}
.ad-badge.prep{background:#eef2fb;color:#475569}
.ad-badge.run{background:#e6f6ec;color:#15803d}
.ad-badge.done{background:#fef3c7;color:#92400e}
.ad-badge.super{background:#e0e7ff;color:#3730a3}
.ad-badge.susp{background:#fdecea;color:#b3261e}
.ad-badge.del{background:#f1f5f9;color:#64748b}
.ad-badge.priv{background:#eef2fb;color:#475569}
.ad-badge.role-organizer{background:#dbeafe;color:#1d4ed8}
.ad-badge.role-superadmin{background:#e0e7ff;color:#3730a3}
.ad-badge.role-viewer{background:#f1f5f9;color:#475569}
.ad-badge.role-player{background:#dcfce7;color:#166534}

.ad-av{width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#eef2fb,#e1e8f7);display:grid;place-items:center;font-weight:800;color:#10224d;flex:none;font-size:.85rem;overflow:hidden}
.ad-av img{width:100%;height:100%;object-fit:cover}

.ad-act-icon{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;flex:none;font-weight:800}

.ad-time{font-size:.72rem;font-weight:700;color:#94a3b8;flex:none;min-width:36px;text-align:right}

.ad-btn{height:38px;border-radius:10px;border:1px solid #e3e8f2;background:#fff;color:#10224d;font:inherit;font-weight:700;font-size:.86rem;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:0 12px;transition:all .12s;flex:none;text-decoration:none}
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

.ad-sk{background:#eef2fb;border-radius:16px;height:110px;animation:ad-pulse 1.4s ease-in-out infinite}
@keyframes ad-pulse{0%,100%{opacity:.6}50%{opacity:1}}

@media(max-width:560px){
  .ad-row{flex-wrap:wrap}
  .ad-row .act-group{display:flex;gap:6px;margin-left:auto;width:100%;justify-content:flex-end}
  .ad-grid-3,.ad-grid-2{gap:12px}
}

/* ===== LASHA ADMIN PREMIUM UI/UX UPGRADE ===== */
.ad{background:#f4f6fc;color:#14213d;min-height:100dvh}
.ad-head{padding:24px 20px;background:radial-gradient(circle at 85% 10%, rgba(90,120,220,.35), transparent 35%),linear-gradient(120deg,#081735,#102c65 65%,#254b91)}
.ad-head-row{max-width:1400px}
.ad-logo{width:50px;height:50px;border-radius:15px;background:linear-gradient(135deg,#f5c451,#e4a51d);color:#10224d;border:none}
.ad-head h1{font-size:1.65rem;letter-spacing:-.6px}
.ad-head small{font-size:.82rem}
.ad-tabs{padding:12px 20px;gap:9px;scrollbar-width:none;background:rgba(255,255,255,.96)}
.ad-tab{padding:11px 17px;border:1px solid #e8edf6;transition:.2s ease}
.ad-tab.on{background:linear-gradient(135deg,#244b9a,#10224d);box-shadow:0 5px 14px rgba(16,34,77,.2)}
.ad-body{max-width:1400px;padding:24px 20px 50px}
.ad-stat-grid{gap:16px}
.ad-gstat{min-height:112px;border-radius:18px;padding:18px;box-shadow:0 5px 18px rgba(16,34,77,.10)}
.ad-gstat .ic{width:52px;height:52px;border-radius:16px}
.ad-gstat b{font-size:2rem}
.ad-grid-3,.ad-grid-2{gap:18px;margin-top:20px}
.ad-card{border:1px solid #e8edf5;border-radius:19px;padding:20px;box-shadow:0 4px 18px rgba(16,34,77,.045);transition:box-shadow .2s ease}
.ad-card:hover{box-shadow:0 8px 24px rgba(16,34,77,.08)}
.ad-card-head{margin-bottom:17px}
.ad-card-head h3,.ad-card h3{font-size:1.05rem;letter-spacing:-.2px}
.ad-mini{border-radius:15px;padding:13px 7px;background:#f7f9fd}
.ad-mini b{font-size:1.45rem}
.ad-row{padding:15px 5px;gap:13px}
.ad-av{width:43px;height:43px;border:1px solid #e5eaf5}
.ad-qa{min-height:47px;border-radius:13px;padding:13px 15px}
.ad-promo{border-radius:19px;min-height:145px;background:radial-gradient(circle at 90% 20%,rgba(255,255,255,.15),transparent 30%),linear-gradient(120deg,#071735,#102e70)}
.ad-btn,.ad-select{min-height:40px}
.ad-search input{height:49px;border-radius:13px}
.ad-form{gap:15px}
.ad-form input,.ad-form textarea{border-radius:13px;padding:13px}
.ad-filter{padding:9px 15px;transition:.2s ease}
.ad-toast{bottom:calc(24px + env(safe-area-inset-bottom))}

@media(min-width:900px){
  .ad-body{padding:28px 24px 60px}
  .ad-grid-3{grid-template-columns:1.15fr 1fr .9fr}
  .ad-grid-2{grid-template-columns:1fr 1fr}
}

@media(max-width:899px) and (min-width:561px){
  .ad-grid-3{grid-template-columns:1fr 1fr}
  .ad-grid-3 > :last-child{grid-column:1 / -1}
}

@media(max-width:560px){
  .ad-head{padding:18px 14px}
  .ad-head h1{font-size:1.25rem}
  .ad-head small{font-size:.72rem;max-width:220px;overflow:hidden;text-overflow:ellipsis}
  .ad-logo{width:43px;height:43px}
  .ad-tabs{padding:10px 12px;gap:7px}
  .ad-tab{padding:10px 13px;font-size:.82rem}
  .ad-body{padding:15px 12px 35px}
  .ad-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .ad-gstat{min-height:100px;padding:12px;gap:9px;border-radius:15px}
  .ad-gstat .ic{width:37px;height:37px;border-radius:11px}
  .ad-gstat b{font-size:1.55rem}
  .ad-gstat .lbl{font-size:.67rem}
  .ad-gstat .trend{font-size:.65rem}
  .ad-grid-3,.ad-grid-2{grid-template-columns:minmax(0,1fr);gap:12px;margin-top:13px}
  .ad-card{padding:15px;border-radius:16px;min-width:0}
  .ad-card-head h3,.ad-card h3{font-size:.95rem}
  .ad-sponsor-grid{gap:7px}
  .ad-mini{padding:10px 5px}
  .ad-mini small{font-size:.55rem}
  .ad-mini b{font-size:1.2rem}
  .ad-row{gap:9px;padding:12px 2px}
  .ad-row .grow{min-width:0}
  .ad-row b{font-size:.88rem}
  .ad-row small{font-size:.72rem}
  .ad-qa{min-height:46px;font-size:.85rem}
  .ad-promo{min-height:125px;padding:15px}
  .ad-promo .cup{font-size:2rem}
  .ad-btn{font-size:.78rem;padding:0 9px}
  .ad-select{max-width:145px;font-size:.77rem}
  .ad-tour-right{gap:5px}
  .ad-date{font-size:.65rem}
  .ad-form input,.ad-form textarea{font-size:16px}
  .ad-search input{font-size:16px}
}

.ad button:focus-visible,.ad a:focus-visible,.ad input:focus-visible,.ad select:focus-visible{outline:3px solid #7c9cf5;outline-offset:3px}
.ad button:active{transform:scale(.98)}
@media(prefers-reduced-motion:reduce){
  .ad *,.ad *::before,.ad *::after{animation-duration:.01ms !important;transition-duration:.01ms !important}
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
  refresh:"M21 12a9 9 0 0 1-9 9m9-9a9 9 0 0 0-9-9M3 12a9 9 0 0 1 9-9M3 12a9 9 0 0 0 9 9M3 12h4M17 12h4",
  arrowRight:"M5 12h14M12 5l7 7-7 7",
  zap:"M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  calendar:"M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  gamepad:"M6 11h4M8 9v4M15 12h.01M18 10h.01M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z",
  chevronRight:"M9 6l6 6-6 6",
};

if(typeof document!=="undefined"&&!document.getElementById("ad-css")){
  const s=document.createElement("style");s.id="ad-css";s.textContent=ADMIN_CSS;document.head.appendChild(s);
}

const roleLabel=(r:string,t:Record<string,string>)=>{
  if(r==="superadmin")return "Super Admin";
  if(r==="organizer")return t.rOrg||"Organizer";
  if(r==="player")return t.rPlayer||"Player";
  if(r==="viewer")return t.rView||"Viewer";
  return r||"—";
};
const statusLabel=(s:string|undefined,t:Record<string,string>)=>
  s==="run"?(t.sRun||"In progress"):s==="done"?(t.sDone||"Finished"):(t.prep||"In preparation");

const logMeta=(a:string)=>{
  if(a==="aDelUser")return{bg:"#fdecea",fg:"#b3261e",icon:I.trash};
  if(a==="aRole"||a==="aSusp")return{bg:"#eef2fb",fg:"#2a4a8f",icon:I.shield};
  if(a==="aNotify"||a==="aNotifyOne")return{bg:"#e0e7ff",fg:"#3730a3",icon:I.send};
  if(a==="aStatus")return{bg:"#e6f6ec",fg:"#15803d",icon:I.trophy};
  if(a==="aDel")return{bg:"#fef3c7",fg:"#92400e",icon:I.trash};
  return{bg:"#eef2fb",fg:"#10224d",icon:I.list};
};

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
    if(u){try{const s=await getDoc(doc(db,"users",u.uid));setOk(s.data()?.role==="superadmin")}catch{setOk(false)}}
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

  useEffect(()=>{if(enabled&&tab==="h")reloadSponsors()},[enabled,tab,comps.length]);

  if(user===undefined||ok===null)return <div className="ad"><Skeleton/></div>;
  if(!user||!ok)return <div className="ad"><Denied/></div>;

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
      try{const msgs=await getDocs(collection(db,"supportChats",u.id,"messages"));const b=writeBatch(db);msgs.docs.forEach(d=>b.delete(d.ref));if(msgs.size)await b.commit().catch(()=>{})}catch{}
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
    if(roleF==="suspended"){if(!u.suspended)return false}
    else if(roleF!=="all"){if(u.role!==roleF||u.suspended)return false}
    else if(u.suspended)return false;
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
    ?activeUsers.filter(u=>{const ql=targetQ.toLowerCase();return !u.suspended&&((u.name||"").toLowerCase().includes(ql)||(u.email||"").toLowerCase().includes(ql))}).slice(0,8)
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
    ["c",t.compsTab||"Competitions",I.trophy,comps.length],
    ["u",t.users||"Users",I.users,activeUsers.length],
    ["n",t.notifs||"Notifications",I.bell,nots.length],
    ["s",t.spInbox||"Support inbox",I.chat,undefined],
    ["l",t.logs||"Activity logs",I.list,undefined],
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
        <a className="ad-back" href={APP_URL} target="_blank" rel="noopener noreferrer" aria-label="Open main app" title="Open main app">
          <Ico d={I.external}/>
        </a>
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
      {tab==="h"&&<Overview stats={stats} users={activeUsers} comps={comps} logs={logs} spStats={spStats} spBusy={spBusy} onRefresh={reloadSponsors} onNav={setTab} t={t}/>}
      {tab==="c"&&<Competitions list={filteredComps} q={qC} setQ={setQC} onStatus={setStatus} t={t}/>}
      {tab==="u"&&<Users list={filteredUsers} q={qU} setQ={setQU} roleF={roleF} setRoleF={setRoleF} onRole={setRole} onSuspend={setSuspend} onDelete={wipeUser} wipeBusy={wipeBusy} t={t}/>}
      {tab==="n"&&<Notifs nots={nots} nt={nt} setNt={setNt} nb={nb} setNb={setNb} mode={notifMode} setMode={setNotifMode} targetUid={targetUid} setTargetUid={setTargetUid} targetQ={targetQ} setTargetQ={setTargetQ} targetMatches={targetMatches} sendN={sendN} delN={delN} t={t}/>}
      {tab==="s"&&<SupportInbox user={user} isAdmin onClose={()=>setTab("h")}/>}
      {tab==="l"&&<Logs logs={logs} acts={acts} t={t}/>}
    </div>
  </div>);
}

function Overview({stats,users,comps,logs,spStats,spBusy,onRefresh,onNav,t}:{
  stats:{users:number;tournaments:number;notifications:number;recentUsers:number;recentComps:number};
  users:Us[];comps:Cp[];logs:Lg[];
  spStats:{total:number;imp:number;clk:number;top:Sp[]};
  spBusy:boolean;onRefresh:()=>void;onNav:(k:Tab)=>void;t:Record<string,string>;
}){
  const newWeek=stats.recentUsers+stats.recentComps;
  return (
    <>
      <div className="ad-stat-grid">
        <GStat tone="blue"   label="Total Users"   value={stats.users}         icon={I.users}    trend={`↑ +${stats.recentUsers} this week`}/>
        <GStat tone="pink"   label="Tournaments"   value={stats.tournaments}   icon={I.trophy}   trend={`↑ +${stats.recentComps} this week`}/>
        <GStat tone="green"  label="Notifications" value={stats.notifications} icon={I.bell}     trend="Total sent"/>
        <GStat tone="orange" label="New This Week" value={newWeek}              icon={I.calendar} trend={`${stats.recentUsers} users · ${stats.recentComps} events`}/>
      </div>

      <div className="ad-grid-3">
        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.star} s={18}/>Top Sponsors</h3>
            <button className="ad-pill-btn" onClick={onRefresh} disabled={spBusy}>
              <Ico d={I.refresh} s={13}/>{spBusy?"…":"Refresh"}
            </button>
          </div>
          <div className="ad-sponsor-grid">
            <MiniStat tone="p" icon={I.star}  bg="#6366f1" label="Total Sponsors" value={spStats.total}/>
            <MiniStat tone="b" icon={I.eye}   bg="#0ea5e9" label="Impressions"    value={spStats.imp}/>
            <MiniStat tone="g" icon={I.click} bg="#10b981" label="Clicks"         value={spStats.clk}/>
          </div>
          {spStats.top.length>0&&<div className="ad-list" style={{marginTop:12}}>
            <div className="ad-sub">Top Performers</div>
            {spStats.top.slice(0,3).map((s,i)=>{
              const imp=Number(s.impressions||0);const clk=Number(s.clicks||0);
              const ctr=imp>0?((clk/imp)*100).toFixed(1):"0.0";
              return (
                <div key={i} className="ad-row">
                  <span className={"ad-rank "+(i===0?"gold":i===1?"silver":"bronze")}>#{i+1}</span>
                  <span className="ad-av">{(s.title||"?").slice(0,1).toUpperCase()}</span>
                  <div className="grow">
                    <b>{s.title}{s.main?" ⭐":""}</b>
                    <small>{s.cname||s.cid}</small>
                  </div>
                  <div className="ad-perf-right">
                    <span className="ad-perf-clicks">{clk} clicks</span>
                    <span className="ad-badge super">{ctr}% CTR</span>
                  </div>
                </div>
              );
            })}
          </div>}
          {!spBusy&&spStats.total===0&&<p style={{margin:"8px 0 0",color:"#64748b",fontWeight:600,fontSize:".86rem"}}>
            No sponsors yet. Create one in Sponsors settings.
          </p>}
        </div>

        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.users} s={18}/>Recent Users</h3>
            <button className="ad-pill-btn" onClick={()=>onNav("u")}>
              View All <Ico d={I.arrowRight} s={13}/>
            </button>
          </div>
          {users.length===0?<Empty label="No users yet"/>:
            <div className="ad-list">{users.slice(0,4).map(u=>{
              const roleCls=u.role==="organizer"?"role-organizer":u.role==="superadmin"?"role-superadmin":u.role==="viewer"?"role-viewer":"role-player";
              return (
                <div key={u.id} className="ad-row">
                  <span className="ad-av">{(u.name||"?").slice(0,2).toUpperCase()}</span>
                  <div className="grow">
                    <b>{u.name}</b>
                    <small>{u.email}</small>
                  </div>
                  <span className={"ad-badge "+roleCls}>{roleLabel(u.role,t)}</span>
                  <span className="ad-time">{ago(u.createdAt)||"new"}</span>
                </div>
              );
            })}</div>}
        </div>

        <div className="ad-stack">
          <div className="ad-card">
            <div className="ad-card-head"><h3><Ico d={I.zap} s={18}/>Quick Actions</h3></div>
            <div className="ad-qa-stack">
              <a className="ad-qa purple" href={`${APP_URL}/#/organize`} target="_blank" rel="noopener noreferrer"><Ico d={I.trophy} s={17}/>Create Tournament</a>
              <button type="button" className="ad-qa pink" onClick={()=>onNav("n")}><Ico d={I.send} s={17}/>Send Notification</button>
              <button type="button" className="ad-qa navy" onClick={()=>onNav("u")}><Ico d={I.users} s={17}/>Manage Users</button>
              <button type="button" className="ad-qa green" onClick={()=>onNav("l")}><Ico d={I.list} s={17}/>View Logs</button>
            </div>
          </div>

          <div className="ad-promo">
            <div className="cup">🏆</div>
            <div>
              <b>LASHA ELITE</b>
              <div className="sub">EFOOTBALL LEAGUE</div>
              <small>Play • Compete • Win</small>
              <a className="join" href={APP_URL} target="_blank" rel="noopener noreferrer">Join Now <Ico d={I.arrowRight} s={11}/></a>
            </div>
          </div>
        </div>
      </div>

      <div className="ad-grid-2">
        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.trophy} s={18}/>Recent Tournaments</h3>
            <button className="ad-pill-btn" onClick={()=>onNav("c")}>
              View All <Ico d={I.arrowRight} s={13}/>
            </button>
          </div>
          {comps.length===0?<Empty label="No tournaments yet"/>:
            <div className="ad-list">{comps.slice(0,3).map(c=>(
              <a key={c.id} className="ad-tour-row" href={`${APP_URL}/#/competition/${c.id}`} target="_blank" rel="noopener noreferrer">
                <div className="ad-tour-left">
                  <span className="ad-tour-icon"><Ico d={I.gamepad} s={16}/></span>
                  <b>{c.name}</b>
                </div>
                <div className="ad-tour-right">
                  <span className={"ad-badge "+((c.status as string)||"prep")}>{statusLabel(c.status,t)}</span>
                  <span className="ad-date">{c.createdAt?new Date(c.createdAt.toMillis()).toLocaleDateString():""}</span>
                  <Ico d={I.chevronRight} s={15}/>
                </div>
              </a>
            ))}</div>}
        </div>

        <div className="ad-card">
          <div className="ad-card-head"><h3><Ico d={I.list} s={18}/>Admin Activity</h3></div>
          {logs.length===0?<Empty label="No activity yet"/>:
            <div className="ad-list">{logs.slice(0,3).map(l=>{
              const meta=logMeta(l.action);
              return (
                <div key={l.id} className="ad-row">
                  <span className="ad-act-icon" style={{background:meta.bg,color:meta.fg}}><Ico d={meta.icon} s={15}/></span>
                  <div className="grow">
                    <b>{(t as Record<string,string>)[l.action]??l.action}</b>
                    <small>{l.target} {l.detail}</small>
                  </div>
                  <span className="ad-time">{ago(l.createdAt)}</span>
                </div>
              );
            })}</div>}
        </div>
      </div>
    </>
  );
}

function GStat({tone,label,value,icon,trend}:{tone:"blue"|"pink"|"green"|"orange";label:string;value:number;icon:string;trend:string}){
  return (
    <div className={"ad-gstat "+tone}>
      <span className="ic"><Ico d={icon} s={24}/></span>
      <div>
        <b>{value}</b>
        <div className="lbl">{label}</div>
        <div className="trend">{trend}</div>
      </div>
    </div>
  );
}

function MiniStat({tone,icon,bg,label,value}:{tone:"p"|"b"|"g";icon:string;bg:string;label:string;value:number}){
  return (
    <div className={"ad-mini "+tone}>
      <span className="mic" style={{background:bg}}><Ico d={icon} s={14}/></span>
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

function Competitions({list,q,setQ,onStatus,t}:{list:Cp[];q:string;setQ:(s:string)=>void;onStatus:(c:Cp,v:string)=>void;t:Record<string,string>}){
  return (
    <div className="ad-card">
      <h3><Ico d={I.trophy} s={18}/>{t.compsTab||"Competitions"}<span style={{marginLeft:"auto",background:"#eef2fb",color:"#10224d",fontSize:".78rem",fontWeight:800,borderRadius:999,padding:"2px 10px"}}>{list.length}</span></h3>
      <div className="ad-search">
        <span className="ic"><Ico d={I.search} s={18}/></span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search competition or organizer…"/>
      </div>
      {list.length===0?<Empty label={t.none||"Nothing here yet"}/>:
        <div className="ad-list">{list.map(c=>
          <div key={c.id} className="ad-row">
            <span className="ad-av"><Ico d={I.trophy} s={18}/></span>
            <div className="grow">
              <b>{c.name}{c.isPrivate&&<span className="ad-badge priv" style={{marginLeft:6}}>PRIV</span>}</b>
              <small>{c.organizerName||"—"}{c.createdAt?" · "+new Date(c.createdAt.toMillis()).toLocaleDateString():""}</small>
            </div>
            <div className="act-group">
              <select className="ad-select" value={(c.status as string)||"prep"} onChange={e=>onStatus(c,e.target.value)}>
                <option value="prep">{t.prep||"In preparation"}</option>
                <option value="run">{t.sRun||"In progress"}</option>
                <option value="done">{t.sDone||"Finished"}</option>
              </select>
              <a className="ad-btn icon" href={`${APP_URL}/#/competition/${c.id}`} target="_blank" rel="noopener noreferrer" title="Open in main app" aria-label="Open"><Ico d={I.external} s={16}/></a>
            </div>
          </div>)}
        </div>}
    </div>
  );
}

function Users({list,q,setQ,roleF,setRoleF,onRole,onSuspend,onDelete,wipeBusy,t}:{
  list:Us[];q:string;setQ:(s:string)=>void;
  roleF:RoleFilter;setRoleF:(r:RoleFilter)=>void;
  onRole:(u:Us,v:string)=>void;onSuspend:(u:Us,v:boolean)=>void;onDelete:(u:Us)=>void;
  wipeBusy:string;t:Record<string,string>;
}){
  const filters:[RoleFilter,string][]=[
    ["all","All"],
    ["organizer",t.rOrg||"Organizer"],
    ["player",t.rPlayer||"Player"],
    ["viewer",t.rView||"Viewer"],
    ["suspended","Suspended"],
  ];
  return (
    <div className="ad-card">
      <h3><Ico d={I.users} s={18}/>{t.users||"Users"}<span style={{marginLeft:"auto",background:"#eef2fb",color:"#10224d",fontSize:".78rem",fontWeight:800,borderRadius:999,padding:"2px 10px"}}>{list.length}</span></h3>
      <div className="ad-search">
        <span className="ic"><Ico d={I.search} s={18}/></span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name, email or region…"/>
      </div>
      <div className="ad-filter-row">
        {filters.map(([k,l])=><button key={k} type="button" className={"ad-filter"+(roleF===k?" on":"")} onClick={()=>setRoleF(k)}>{l}</button>)}
      </div>
      {list.length===0?<Empty label={t.none||"Nothing here yet"}/>:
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
                  <option value="organizer">{t.rOrg||"Organizer"}</option>
                  <option value="player">{t.rPlayer||"Player"}</option>
                  <option value="viewer">{t.rView||"Viewer"}</option>
                </select>}
              {u.role!=="superadmin"&&<>
                <button type="button" className="ad-btn icon" title={u.suspended?"Reactivate":"Suspend"} onClick={()=>onSuspend(u,!u.suspended)}><Ico d={u.suspended?I.undo:I.block} s={16}/></button>
                <button type="button" className="ad-btn icon danger" title="Delete user" disabled={wipeBusy===u.id} onClick={()=>onDelete(u)}><Ico d={I.trash} s={16}/></button>
              </>}
            </div>
          </div>)}
        </div>}
    </div>
  );
}

function Notifs({nots,nt,setNt,nb,setNb,mode,setMode,targetUid,setTargetUid,targetQ,setTargetQ,targetMatches,sendN,delN,t}:{
  nots:Nt[];nt:string;setNt:(s:string)=>void;nb:string;setNb:(s:string)=>void;
  mode:"global"|"targeted";setMode:(m:"global"|"targeted")=>void;
  targetUid:string;setTargetUid:(s:string)=>void;
  targetQ:string;setTargetQ:(s:string)=>void;targetMatches:Us[];
  sendN:(e:React.FormEvent)=>void;delN:(n:Nt)=>void;t:Record<string,string>;
}){
  return (
    <>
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
        <h3><Ico d={I.bell} s={18}/>Sent notifications<span style={{marginLeft:"auto",background:"#eef2fb",color:"#10224d",fontSize:".78rem",fontWeight:800,borderRadius:999,padding:"2px 10px"}}>{nots.length}</span></h3>
        {nots.length===0?<Empty label={t.none||"Nothing here yet"}/>:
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
    </>
  );
}

function Logs({logs,acts,t}:{logs:Lg[];acts:Ac[];t:Record<string,string>}){
  return (
    <>
      <div className="ad-card">
        <h3><Ico d={I.list} s={18}/>Admin actions<span style={{marginLeft:"auto",background:"#eef2fb",color:"#10224d",fontSize:".78rem",fontWeight:800,borderRadius:999,padding:"2px 10px"}}>{logs.length}</span></h3>
        {logs.length===0?<Empty label={t.none||"Nothing here yet"}/>:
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
        <h3><Ico d={I.trophy} s={18}/>Match results<span style={{marginLeft:"auto",background:"#eef2fb",color:"#10224d",fontSize:".78rem",fontWeight:800,borderRadius:999,padding:"2px 10px"}}>{acts.length}</span></h3>
        {acts.length===0?<Empty label={t.none||"Nothing here yet"}/>:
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
    </>
  );
}

function Empty({label}:{label:string}){
  return (
    <div className="ad-empty">
      <div className="ic"><Ico d={I.empty} s={22}/></div>
      <b>{label}</b>
      <small>Nothing to show yet</small>
    </div>
  );
}

function Skeleton(){
  return <div className="ad-body"><div className="ad-stat-grid">{[0,1,2,3].map(i=><div key={i} className="ad-sk"/>)}</div></div>;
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
