import {useEffect,useMemo,useRef,useState} from "react";
import {onAuthStateChanged,signOut,User} from "firebase/auth";
import {collection,doc,getDoc,getDocs,setDoc,addDoc,updateDoc,deleteDoc,query,orderBy,limit,serverTimestamp,writeBatch} from "firebase/firestore";
import {auth,db} from "./firebase";
import {useLang} from "./i18n";
import {useLive} from "./hooks";
import SupportInbox from "./SupportInbox";

type Ts={toMillis():number}|undefined;
const when=(x:Ts)=>x?new Date(x.toMillis()).toLocaleString():"";
const ago=(x:Ts)=>{
  if(!x)return "";
  const d=Date.now()-x.toMillis();
  const m=Math.floor(d/60000);
  if(m<1)return "now";
  if(m<60)return m+"m ago";
  const h=Math.floor(m/60);
  if(h<24)return h+"h ago";
  return Math.floor(h/24)+"d ago";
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
.ad{min-height:100vh;background:#eef2f9;color:#0f1b33;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}
.ad *{box-sizing:border-box}
.ad-shell{display:flex;min-height:100vh}

/* ===== SIDEBAR ===== */
.ad-side{width:248px;flex:none;background:linear-gradient(180deg,#0b1035 0%,#10194e 55%,#09112e 100%);color:#fff;display:flex;flex-direction:column;justify-content:space-between;padding:20px 16px;position:sticky;top:0;height:100vh;overflow-y:auto;border-right:1px solid #0a0f2a}
.ad-brand{display:flex;flex-direction:column;align-items:center;text-align:center;margin-bottom:18px;padding-top:2px}
.ad-brand-logo{width:58px;height:58px;border-radius:16px;background:linear-gradient(135deg,#3b82f6,#4338ca);display:grid;place-items:center;box-shadow:0 8px 20px rgba(59,130,246,.35);border:1px solid rgba(147,197,253,.45);position:relative}
.ad-brand-logo .crown{position:absolute;top:-11px;right:-6px;font-size:1.05rem}
.ad-brand-name{font-size:1.35rem;font-weight:900;font-style:italic;letter-spacing:.04em;margin-top:10px;line-height:1}
.ad-brand-name span{display:block;font-style:normal;color:#ec4899;font-size:1rem;font-weight:800;letter-spacing:.16em;margin-top:2px}
.ad-brand small{color:#a5b4fc;font-size:.74rem;font-weight:600;margin-top:5px}
.ad-nav{display:flex;flex-direction:column;gap:5px}
.ad-nav-btn{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:12px;border:0;background:transparent;color:#c7d2fe;font:inherit;font-size:.86rem;font-weight:700;cursor:pointer;transition:all .15s;text-align:left;width:100%}
.ad-nav-btn:hover{background:rgba(255,255,255,.06);color:#fff}
.ad-nav-btn.on{background:linear-gradient(90deg,#4f46e5,#3b82f6);color:#fff;box-shadow:0 8px 20px rgba(79,70,229,.35)}
.ad-nav-left{display:flex;align-items:center;gap:10px}
.ad-nav-badge{background:rgba(99,102,241,.4);color:#e0e7ff;border-radius:999px;padding:1px 8px;font-size:.68rem;font-weight:800}
.ad-nav-btn.on .ad-nav-badge{background:rgba(255,255,255,.22);color:#fff}
.ad-side-mid{margin-top:20px;padding-top:16px;border-top:1px solid rgba(99,102,241,.25);text-align:center}
.ad-side-mid .c{font-size:1.1rem}
.ad-side-mid b{display:block;font-size:.78rem;letter-spacing:.1em;margin-top:3px}
.ad-side-mid small{display:block;color:#a5b4fc;font-size:.66rem;font-weight:600;margin-top:3px}
.ad-side-foot{margin-top:16px;padding-top:14px;border-top:1px solid rgba(99,102,241,.25)}
.ad-me{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.ad-me-av{width:42px;height:42px;border-radius:50%;background:linear-gradient(135deg,#e0e7ff,#c7d2fe);color:#1e1b4b;display:grid;place-items:center;font-weight:800;font-size:.82rem;flex:none}
.ad-me-name{font-size:.82rem;font-weight:800;color:#fff;line-height:1.2;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-me-role{display:inline-block;margin-top:4px;font-size:.62rem;font-weight:800;background:rgba(99,102,241,.35);border:1px solid rgba(129,140,248,.35);color:#c7d2fe;padding:2px 8px;border-radius:999px}
.ad-logout{width:100%;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px;border-radius:12px;border:1px solid rgba(129,140,248,.35);background:rgba(255,255,255,.04);color:#c7d2fe;font:inherit;font-size:.84rem;font-weight:700;cursor:pointer;transition:all .15s}
.ad-logout:hover{background:rgba(255,255,255,.1);color:#fff}

/* ===== MAIN / HEADER ===== */
.ad-main{flex:1;min-width:0;display:flex;flex-direction:column}
.ad-head{background:linear-gradient(110deg,#0b1238 0%,#1a2670 55%,#3b1c7a 100%);color:#fff;padding:20px 26px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;box-shadow:0 4px 16px rgba(11,26,61,.2);position:relative;overflow:hidden}
.ad-head::after{content:"";position:absolute;right:-70px;top:-90px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle,rgba(168,85,247,.35),transparent 65%);pointer-events:none}
.ad-head h1{margin:0;font-size:1.6rem;font-weight:800;letter-spacing:-.3px}
.ad-head p{margin:3px 0 0;color:#c7d2fe;font-size:.8rem;font-weight:600}
.ad-head-right{display:flex;align-items:center;gap:12px;flex-wrap:wrap;position:relative;z-index:1}
.ad-online{display:inline-flex;align-items:center;gap:7px;background:rgba(16,185,129,.2);border:1px solid rgba(52,211,153,.4);color:#6ee7b7;font-size:.7rem;font-weight:800;padding:6px 12px;border-radius:999px}
.ad-online i{width:7px;height:7px;border-radius:50%;background:#34d399;display:inline-block;animation:ad-blink 1.6s infinite}
@keyframes ad-blink{0%,100%{opacity:1}50%{opacity:.35}}
.ad-head-email{font-size:.8rem;color:#e0e7ff;font-weight:600}
.ad-icon-btn{width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#fff;display:grid;place-items:center;cursor:pointer;text-decoration:none;transition:background .15s;flex:none}
.ad-icon-btn:hover{background:rgba(255,255,255,.22)}
.ad-only-mob{display:none}

/* ===== MOBILE TABS ===== */
.ad-tabs{display:none;position:sticky;top:0;z-index:30;background:#fff;border-bottom:1px solid #e3e8f2;padding:10px 12px;gap:8px;overflow-x:auto;scrollbar-width:none;box-shadow:0 2px 8px rgba(16,34,77,.06)}
.ad-tabs::-webkit-scrollbar{display:none}
.ad-tab{flex:none;display:flex;align-items:center;gap:7px;padding:9px 14px;border-radius:999px;border:1px solid #e3e8f2;background:#fff;color:#475569;font:inherit;font-weight:700;font-size:.84rem;cursor:pointer;transition:all .15s}
.ad-tab.on{background:#10224d;color:#fff;border-color:#10224d;box-shadow:0 4px 12px rgba(16,34,77,.28)}
.ad-tab .num{background:#eef2fb;color:#10224d;border-radius:999px;padding:1px 7px;font-size:.68rem;font-weight:800}
.ad-tab.on .num{background:rgba(255,255,255,.22);color:#fff}
@media(max-width:1023px){
  .ad-side{display:none}
  .ad-tabs{display:flex}
  .ad-only-mob{display:grid}
  .ad-head{padding:16px 16px}
  .ad-head h1{font-size:1.35rem}
}

/* ===== BODY ===== */
.ad-body{max-width:1280px;width:100%;margin:0 auto;padding:20px 22px 42px;display:flex;flex-direction:column;gap:18px}
@media(max-width:1023px){.ad-body{padding:14px 12px 34px}}

/* ===== GRADIENT STAT CARDS ===== */
.ad-stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
@media(max-width:1200px){.ad-stat-grid{grid-template-columns:repeat(2,1fr)}}
@media(max-width:560px){.ad-stat-grid{grid-template-columns:1fr}}
.ad-gstat{border-radius:18px;padding:18px;color:#fff;display:flex;align-items:center;gap:14px;box-shadow:0 10px 24px rgba(15,23,51,.12);position:relative;overflow:hidden;min-width:0}
.ad-gstat .ic{width:52px;height:52px;border-radius:14px;background:rgba(255,255,255,.2);display:grid;place-items:center;flex:none}
.ad-gstat b{font-size:1.8rem;font-weight:800;line-height:1.05;display:block}
.ad-gstat .lbl{font-size:.84rem;font-weight:600;color:rgba(255,255,255,.94);margin-top:2px}
.ad-gstat .trend{font-size:.7rem;font-weight:800;color:#fef9c3;margin-top:4px}
.ad-gstat.blue{background:linear-gradient(135deg,#2563eb,#0ea5e9)}
.ad-gstat.pink{background:linear-gradient(135deg,#db2777,#d946ef)}
.ad-gstat.green{background:linear-gradient(135deg,#059669,#14b8a6)}
.ad-gstat.orange{background:linear-gradient(135deg,#f59e0b,#f97316)}

/* ===== GRIDS ===== */
.ad-grid-3{display:grid;grid-template-columns:1.35fr 1fr .86fr;gap:16px;align-items:start}
@media(max-width:1180px){.ad-grid-3{grid-template-columns:1fr 1fr}}
@media(max-width:820px){.ad-grid-3{grid-template-columns:1fr}}
.ad-grid-2{display:grid;grid-template-columns:1.4fr 1fr;gap:16px;align-items:start}
@media(max-width:900px){.ad-grid-2{grid-template-columns:1fr}}
.ad-stack{display:flex;flex-direction:column;gap:16px;min-width:0}

/* ===== CARDS ===== */
.ad-card{background:#fff;border:1px solid #e6ebf5;border-radius:18px;padding:18px;box-shadow:0 6px 18px rgba(16,34,77,.04);min-width:0}
.ad-card h3{margin:0 0 12px;font-size:.98rem;font-weight:800;color:#10224d;display:flex;align-items:center;gap:8px}
.ad-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.ad-card-head h3{margin:0}
.ad-card h3 .cnt{margin-left:auto;background:#eef2fb;color:#10224d;font-size:.76rem;font-weight:800;border-radius:999px;padding:2px 10px}
.ad-card h3 .ref{background:none;border:0;color:#2a4a8f;font:inherit;font-weight:700;font-size:.82rem;cursor:pointer;margin-left:auto}
.ad-pill-btn{display:inline-flex;align-items:center;gap:5px;border:0;background:#eef2ff;color:#4338ca;font:inherit;font-size:.72rem;font-weight:800;padding:6px 11px;border-radius:999px;cursor:pointer;transition:background .12s;flex:none}
.ad-pill-btn:hover{background:#e0e7ff}
.ad-pill-btn:disabled{opacity:.5;cursor:default}
.ad-sub{margin:14px 0 8px;font-size:.82rem;font-weight:800;color:#10224d}

/* sponsors mini */
.ad-sponsor-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.ad-mini{border-radius:14px;padding:12px 8px;text-align:center;min-width:0}
.ad-mini.p{background:#f3e8ff}
.ad-mini.b{background:#e0f2fe}
.ad-mini.g{background:#dcfce7}
.ad-mini .mic{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;margin:0 auto 6px;color:#fff}
.ad-mini small{display:block;font-size:.66rem;font-weight:700;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ad-mini b{display:block;font-size:1.25rem;font-weight:800;color:#10224d;margin-top:2px;line-height:1.1}

/* ===== LISTS / ROWS ===== */
.ad-list{display:flex;flex-direction:column}
.ad-row{display:flex;align-items:center;gap:12px;padding:10px 4px;border-bottom:1px solid #eef2fb;min-width:0}
.ad-row:last-child{border-bottom:0}
.ad-row .grow{flex:1;min-width:0;display:grid;gap:2px}
.ad-row b{font-size:.9rem;font-weight:800;color:#10224d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-row small{font-size:.76rem;color:#64748b;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-av{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#eef2fb,#e1e8f7);display:grid;place-items:center;font-weight:800;color:#10224d;flex:none;font-size:.8rem;overflow:hidden}
.ad-av img{width:100%;height:100%;object-fit:cover}
.ad-rank{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:.68rem;font-weight:900;flex:none}
.ad-rank.gold{background:#fbbf24;color:#78350f}
.ad-rank.silver{background:#cbd5e1;color:#334155}
.ad-rank.bronze{background:#fb923c;color:#7c2d12}
.ad-perf-right{display:flex;align-items:center;gap:8px;flex:none}
.ad-perf-clicks{font-size:.78rem;font-weight:800;color:#10224d;white-space:nowrap}
.ad-time{color:#94a3b8!important;font-weight:600;font-size:.72rem;white-space:nowrap}

/* ===== BADGES ===== */
.ad-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.66rem;font-weight:800;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap}
.ad-badge.prep{background:#e0ecff;color:#1d4ed8}
.ad-badge.run{background:#e6f6ec;color:#15803d}
.ad-badge.done{background:#fef3c7;color:#92400e}
.ad-badge.super{background:#e0e7ff;color:#3730a3}
.ad-badge.susp{background:#fdecea;color:#b3261e}
.ad-badge.del{background:#f1f5f9;color:#64748b}
.ad-badge.priv{background:#eef2fb;color:#475569}
.ad-badge.role-player{background:#dbeafe;color:#1d4ed8}
.ad-badge.role-organizer{background:#dcfce7;color:#15803d}
.ad-badge.role-viewer{background:#e2e8f0;color:#475569}
.ad-badge.role-superadmin{background:#e0e7ff;color:#3730a3}

/* tournaments + activity */
.ad-tour-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px;border-radius:12px;border:1px solid #eef2fb;text-decoration:none;color:inherit;transition:background .12s;min-width:0}
.ad-tour-row:hover{background:#f8fafc}
.ad-tour-left{display:flex;align-items:center;gap:10px;min-width:0}
.ad-tour-left b{font-size:.86rem;font-weight:800;color:#10224d;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ad-tour-icon{width:32px;height:32px;border-radius:10px;background:#eef2fb;color:#2a4a8f;display:grid;place-items:center;flex:none}
.ad-tour-right{display:flex;align-items:center;gap:8px;color:#94a3b8;flex:none}
.ad-date{color:#64748b;font-weight:600;font-size:.72rem;white-space:nowrap}
.ad-act-icon{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;flex:none}

/* ===== QUICK ACTIONS + PROMO ===== */
.ad-qa-stack{display:flex;flex-direction:column;gap:10px}
.ad-qa{width:100%;height:46px;border-radius:12px;border:0;color:#fff;font:inherit;font-weight:800;font-size:.86rem;display:flex;align-items:center;justify-content:center;gap:8px;cursor:pointer;text-decoration:none;transition:transform .12s,filter .12s}
.ad-qa:hover{filter:brightness(1.07);transform:translateY(-1px)}
.ad-qa.purple{background:linear-gradient(90deg,#4f46e5,#7c3aed);box-shadow:0 8px 18px rgba(79,70,229,.28)}
.ad-qa.pink{background:linear-gradient(90deg,#db2777,#f43f5e);box-shadow:0 8px 18px rgba(219,39,119,.28)}
.ad-qa.navy{background:#132353;box-shadow:0 8px 18px rgba(19,35,83,.28)}
.ad-qa.green{background:linear-gradient(90deg,#059669,#22c55e);box-shadow:0 8px 18px rgba(5,150,105,.28)}
.ad-promo{border-radius:18px;background:linear-gradient(135deg,#1a1147,#3b1470 60%,#4a156b);color:#fff;padding:14px;display:flex;align-items:center;gap:12px;position:relative;overflow:hidden;box-shadow:0 10px 24px rgba(59,20,112,.3)}
.ad-promo .cup{font-size:2.7rem;line-height:1;filter:drop-shadow(0 4px 10px rgba(0,0,0,.35));flex:none}
.ad-promo b{display:block;font-size:.76rem;letter-spacing:.08em;color:#fcd34d}
.ad-promo .sub{font-size:.72rem;font-weight:800}
.ad-promo small{display:block;font-size:.66rem;color:#c4b5fd;margin-top:2px}
.ad-promo .join{margin-top:7px;display:inline-flex;align-items:center;gap:5px;background:#ec4899;color:#fff;font-size:.7rem;font-weight:800;padding:5px 10px;border-radius:8px;text-decoration:none;box-shadow:0 4px 10px rgba(236,72,153,.4)}

/* ===== TAB CONTENT CONTROLS (original) ===== */
.ad-search{position:relative;margin-bottom:12px}
.ad-search input{width:100%;height:46px;border:1.5px solid #e3e8f2;border-radius:14px;background:#fff;padding:0 14px 0 42px;font:inherit;font-size:.98rem;color:#0f1b33;outline:none;transition:border-color .15s,box-shadow .15s}
.ad-search input:focus{border-color:#2a4a8f;box-shadow:0 0 0 4px rgba(42,74,143,.15)}
.ad-search .ic{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8;pointer-events:none}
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
.ad-act-group,.ad-row .act-group{display:flex;align-items:center;gap:8px;flex:none}
.ad-form{display:grid;gap:10px}
.ad-form label{display:grid;gap:4px;font-size:.85rem;font-weight:700;color:#64748b}
.ad-form input,.ad-form textarea{width:100%;border:1.5px solid #e3e8f2;border-radius:12px;padding:12px 14px;font:inherit;font-size:.98rem;color:#0f1b33;background:#fff;outline:none;transition:border-color .15s,box-shadow .15s;resize:vertical}
.ad-form input:focus,.ad-form textarea:focus{border-color:#2a4a8f;box-shadow:0 0 0 4px rgba(42,74,143,.15)}
.ad-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#10224d;color:#fff;padding:12px 20px;border-radius:12px;font-weight:700;font-size:.95rem;box-shadow:0 12px 30px rgba(0,0,0,.35);z-index:99999;cursor:pointer;max-width:calc(100% - 32px)}
.ad-toast.err{background:#b3261e}
.ad-empty{text-align:center;padding:26px 12px;color:#64748b}
.ad-empty .ic{width:48px;height:48px;border-radius:50%;background:#eef2fb;color:#10224d;display:grid;place-items:center;margin:0 auto 10px}
.ad-empty b{display:block;font-size:.95rem;color:#10224d;margin-bottom:3px}
.ad-empty small{font-size:.82rem;font-weight:600}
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
.ad-sk{background:#e6ecf7;border-radius:18px;height:110px;animation:ad-pulse 1.4s ease-in-out infinite}
@keyframes ad-pulse{0%,100%{opacity:.6}50%{opacity:1}}
@media(max-width:560px){
  .ad-row{flex-wrap:wrap}
  .ad-row .act-group{display:flex;gap:6px;margin-left:auto;width:100%;justify-content:flex-end}
  .ad-sponsor-grid{grid-template-columns:1fr 1fr 1fr;gap:6px}
  .ad-gstat{padding:14px}
  .ad-gstat b{font-size:1.5rem}
  .ad-gstat .ic{width:44px;height:44px}
  .ad-head-email{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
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
  logout:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  calendar:"M3 4h18v18H3zM16 2v4M8 2v4M3 10h18",
  zap:"M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  refresh:"M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  arrowRight:"M5 12h14M12 5l7 7-7 7",
  chevronRight:"M9 18l6-6-6-6",
  gamepad:"M6 12h4M8 10v4M15 11h.01M18 13h.01M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.544-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z",
};

if(typeof document!=="undefined"&&!document.getElementById("ad-css")){
  const s=document.createElement("style");s.id="ad-css";s.textContent=ADMIN_CSS;document.head.appendChild(s);
}

const logMeta=(a:string):{icon:string;bg:string;fg:string}=>{
  if(a==="aNotify"||a==="aNotifyOne"||a==="aDel")return {icon:I.bell,bg:"#dcfce7",fg:"#15803d"};
  if(a==="aSusp")return {icon:I.block,bg:"#fdecea",fg:"#b3261e"};
  if(a==="aDelUser")return {icon:I.trash,bg:"#f1f5f9",fg:"#475569"};
  if(a==="aStatus"||a==="aRole")return {icon:I.shield,bg:"#e0e7ff",fg:"#4338ca"};
  return {icon:I.list,bg:"#e0e7ff",fg:"#4338ca"};
};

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
  const me=activeUsers.find(u=>u.id===user.uid);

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

  const doLogout=()=>{ void signOut(auth); };

  return(<div className="ad">
    {toast&&<div className={"ad-toast"+(toast.bad?" err":"")} role="alert" onClick={()=>setToast(null)}>{toast.m}</div>}

    <div className="ad-shell">
      {/* ===== SIDEBAR ===== */}
      <aside className="ad-side">
        <div>
          <div className="ad-brand">
            <div className="ad-brand-logo"><Ico d={I.shield} s={28}/><span className="crown">👑</span></div>
            <div className="ad-brand-name">LASHA<span>ELITE</span></div>
            <small>Admin Panel</small>
          </div>

          <nav className="ad-nav">
            {tabs.map(([k,l,ic,n])=>
              <button key={k} type="button" className={"ad-nav-btn"+(tab===k?" on":"")} onClick={()=>setTab(k)}>
                <span className="ad-nav-left"><Ico d={ic} s={17}/>{l}</span>
                {n!==undefined&&n>0&&<span className="ad-nav-badge">{n}</span>}
              </button>
            )}
          </nav>

          <div className="ad-side-mid">
            <div className="c">👑</div>
            <b>LASHA ELITE</b>
            <small>Play • Compete • Win</small>
          </div>
        </div>

        <div className="ad-side-foot">
          <div className="ad-me">
            <span className="ad-me-av">{(me?.name||user.email||"A").slice(0,2).toUpperCase()}</span>
            <div>
              <div className="ad-me-name">{me?.name||user.email}</div>
              <span className="ad-me-role">{roleLabel(me?.role||"superadmin",t)}</span>
            </div>
          </div>
          <button type="button" className="ad-logout" onClick={doLogout}>
            <Ico d={I.logout} s={16}/>Logout
          </button>
        </div>
      </aside>

      {/* ===== MAIN ===== */}
      <div className="ad-main">
        <header className="ad-head">
          <div>
            <h1>LASHA Admin</h1>
            <p>Manage your tournaments, users and more</p>
          </div>
          <div className="ad-head-right">
            <span className="ad-online"><i/>Online</span>
            <span className="ad-head-email">{user.email}</span>
            <a className="ad-icon-btn" href="#/" title="Back to site" aria-label="Back"><Ico d={I.back} s={17}/></a>
            <button type="button" className="ad-icon-btn ad-only-mob" onClick={doLogout} title="Logout" aria-label="Logout"><Ico d={I.logout} s={17}/></button>
          </div>
        </header>

        {/* mobile tabs */}
        <nav className="ad-tabs">
          {tabs.map(([k,l,ic,n])=>
            <button key={k} type="button" className={"ad-tab"+(tab===k?" on":"")} onClick={()=>setTab(k)}>
              <Ico d={ic} s={15}/>{l}{n!==undefined&&n>0&&<span className="num">{n}</span>}
            </button>
          )}
        </nav>

        <main className="ad-body">
          {tab==="h"&&<Overview stats={stats} users={activeUsers} comps={comps} logs={logs} spStats={spStats} spBusy={spBusy} onRefresh={reloadSponsors} onNav={setTab} t={t}/>}
          {tab==="c"&&<Competitions list={filteredComps} q={qC} setQ={setQC} onStatus={setStatus} t={t}/>}
          {tab==="u"&&<Users list={filteredUsers} q={qU} setQ={setQU} roleF={roleF} setRoleF={setRoleF} onRole={setRole} onSuspend={setSuspend} onDelete={wipeUser} wipeBusy={wipeBusy} t={t}/>}
          {tab==="n"&&<Notifs nots={nots} nt={nt} setNt={setNt} nb={nb} setNb={setNb} mode={notifMode} setMode={setNotifMode} targetUid={targetUid} setTargetUid={setTargetUid} targetQ={targetQ} setTargetQ={setTargetQ} targetMatches={targetMatches} sendN={sendN} delN={delN} t={t}/>}
          {tab==="s"&&<SupportInbox user={user} isAdmin onClose={()=>setTab("h")}/>}
          {tab==="l"&&<Logs logs={logs} acts={acts} t={t}/>}
        </main>
      </div>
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

/* ================= OVERVIEW (NEW DASHBOARD DESIGN) ================= */
function Overview({stats,users,comps,logs,spStats,spBusy,onRefresh,onNav,t}:{
  stats:{users:number;tournaments:number;notifications:number;recentUsers:number;recentComps:number};
  users:Us[];comps:Cp[];logs:Lg[];
  spStats:{total:number;imp:number;clk:number;top:Sp[]};
  spBusy:boolean;onRefresh:()=>void;onNav:(k:Tab)=>void;t:Record<string,string>;
}){
  const newWeek=stats.recentUsers+stats.recentComps;
  return <>
    {/* 4 gradient stat cards */}
    <div className="ad-stat-grid">
      <GStat tone="blue" label="Total Users" value={stats.users} icon={I.users} trend={`↑ +${stats.recentUsers} this week`}/>
      <GStat tone="pink" label="Tournaments" value={stats.tournaments} icon={I.trophy} trend={`↑ +${stats.recentComps} this week`}/>
      <GStat tone="green" label="Notifications" value={stats.notifications} icon={I.bell} trend="Total sent"/>
      <GStat tone="orange" label="New This Week" value={newWeek} icon={I.calendar} trend={`${stats.recentUsers} users · ${stats.recentComps} events`}/>
    </div>

    {/* Row: Top Sponsors | Recent Users | Quick Actions + Promo */}
    <div className="ad-grid-3">
      {/* Top Sponsors */}
      <div className="ad-card">
        <div className="ad-card-head">
          <h3><Ico d={I.star} s={18}/>Top Sponsors</h3>
          <button className="ad-pill-btn" onClick={onRefresh} disabled={spBusy}>
            <Ico d={I.refresh} s={13}/>{spBusy?"…":"Refresh"}
          </button>
        </div>

        <div className="ad-sponsor-grid">
          <MiniStat tone="p"
