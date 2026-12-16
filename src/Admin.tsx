/* ================= OVERVIEW (NEW DASHBOARD DESIGN) ================= */
function Overview({stats,users,comps,logs,spStats,spBusy,onRefresh,onNav,t}:{
  stats:{users:number;tournaments:number;notifications:number;recentUsers:number;recentComps:number};
  users:Us[];comps:Cp[];logs:Lg[];
  spStats:{total:number;imp:number;clk:number;top:Sp[]};
  spBusy:boolean;onRefresh:()=>void;onNav:(k:Tab)=>void;t:Record<string,string>;
}){
  const newWeek=stats.recentUsers+stats.recentComps;
  return (
    <>
      {/* 4 gradient stat cards */}
      <div className="ad-stat-grid">
        <GStat tone="blue"   label="Total Users"   value={stats.users}         icon={I.users}    trend={`↑ +${stats.recentUsers} this week`}/>
        <GStat tone="pink"   label="Tournaments"   value={stats.tournaments}   icon={I.trophy}   trend={`↑ +${stats.recentComps} this week`}/>
        <GStat tone="green"  label="Notifications" value={stats.notifications} icon={I.bell}     trend="Total sent"/>
        <GStat tone="orange" label="New This Week" value={newWeek}              icon={I.calendar} trend={`${stats.recentUsers} users · ${stats.recentComps} events`}/>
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
            <MiniStat tone="p" icon={I.star}  bg="#6366f1" label="Total Sponsors" value={spStats.total}/>
            <MiniStat tone="b" icon={I.eye}   bg="#0ea5e9" label="Impressions"    value={spStats.imp}/>
            <MiniStat tone="g" icon={I.click} bg="#10b981" label="Clicks"         value={spStats.clk}/>
          </div>

          {spStats.top.length>0 && (
            <div className="ad-list" style={{marginTop:12}}>
              <div className="ad-sub">Top Performers</div>
              {spStats.top.slice(0,3).map((s,i)=>{
                const imp=Number(s.impressions||0);
                const clk=Number(s.clicks||0);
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
            </div>
          )}

          {!spBusy && spStats.total===0 && (
            <p style={{margin:"8px 0 0",color:"#64748b",fontWeight:600,fontSize:".86rem"}}>
              No sponsors yet. Create one in Sponsors settings.
            </p>
          )}
        </div>

        {/* Recent Users */}
        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.users} s={18}/>Recent Users</h3>
            <button className="ad-pill-btn" onClick={()=>onNav("u")}>
              View All <Ico d={I.arrowRight} s={13}/>
            </button>
          </div>

          {users.length===0 ? (
            <Empty label="No users yet"/>
          ) : (
            <div className="ad-list">
              {users.slice(0,4).map(u=>{
                const roleCls = u.role==="organizer" ? "role-organizer"
                              : u.role==="superadmin" ? "role-superadmin"
                              : u.role==="viewer"     ? "role-viewer"
                              : "role-player";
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
              })}
            </div>
          )}
        </div>

        {/* Quick Actions + Promo */}
        <div className="ad-stack">
          <div className="ad-card">
            <div className="ad-card-head">
              <h3><Ico d={I.zap} s={18}/>Quick Actions</h3>
            </div>
            <div className="ad-qa-stack">
              <a className="ad-qa purple" href="#/create">
                <Ico d={I.trophy} s={17}/>Create Tournament
              </a>
              <button type="button" className="ad-qa pink" onClick={()=>onNav("n")}>
                <Ico d={I.send} s={17}/>Send Notification
              </button>
              <button type="button" className="ad-qa navy" onClick={()=>onNav("u")}>
                <Ico d={I.users} s={17}/>Manage Users
              </button>
              <button type="button" className="ad-qa green" onClick={()=>onNav("l")}>
                <Ico d={I.list} s={17}/>View Logs
              </button>
            </div>
          </div>

          <div className="ad-promo">
            <div className="cup">🏆</div>
            <div>
              <b>LASHA ELITE</b>
              <div className="sub">EFOOTBALL LEAGUE</div>
              <small>Play • Compete • Win</small>
              <a className="join" href="#/">Join Now <Ico d={I.arrowRight} s={11}/></a>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Tournaments | Admin Activity */}
      <div className="ad-grid-2">
        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.trophy} s={18}/>Recent Tournaments</h3>
            <button className="ad-pill-btn" onClick={()=>onNav("c")}>
              View All <Ico d={I.arrowRight} s={13}/>
            </button>
          </div>
          {comps.length===0 ? (
            <Empty label="No tournaments yet"/>
          ) : (
            <div className="ad-list">
              {comps.slice(0,3).map(c=>(
                <a key={c.id} className="ad-tour-row" href={`#/competition/${c.id}`}>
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
              ))}
            </div>
          )}
        </div>

        <div className="ad-card">
          <div className="ad-card-head">
            <h3><Ico d={I.list} s={18}/>Admin Activity</h3>
          </div>
          {logs.length===0 ? (
            <Empty label="No activity yet"/>
          ) : (
            <div className="ad-list">
              {logs.slice(0,3).map(l=>{
                const meta=logMeta(l.action);
                return (
                  <div key={l.id} className="ad-row">
                    <span className="ad-act-icon" style={{background:meta.bg,color:meta.fg}}>
                      <Ico d={meta.icon} s={15}/>
                    </span>
                    <div className="grow">
                      <b>{(t as Record<string,string>)[l.action]??l.action}</b>
                      <small>{l.target} {l.detail}</small>
                    </div>
                    <span className="ad-time">{ago(l.createdAt)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ================= SMALL HELPERS ================= */
function GStat({tone,label,value,icon,trend}:{
  tone:"blue"|"pink"|"green"|"orange";
  label:string;value:number;icon:string;trend:string;
}){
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

function MiniStat({tone,icon,bg,label,value}:{
  tone:"p"|"b"|"g";icon:string;bg:string;label:string;value:number;
}){
  return (
    <div className={"ad-mini "+tone}>
      <span className="mic" style={{background:bg}}><Ico d={icon} s={14}/></span>
      <small>{label}</small>
      <b>{value}</b>
    </div>
  );
}

/* ================= COMPETITIONS TAB ================= */
function Competitions({list,q,setQ,onStatus,t}:{
  list:Cp[];q:string;setQ:(s:string)=>void;
  onStatus:(c:Cp,v:string)=>void;t:Record<string,string>;
}){
  return (
    <div className="ad-card">
      <h3><Ico d={I.trophy} s={18}/>{t.compsTab}<span className="cnt">{list.length}</span></h3>
      <div className="ad-search">
        <span className="ic"><Ico d={I.search} s={18}/></span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search competition or organizer…"/>
      </div>
      {list.length===0 ? (
        <Empty label={t.none}/>
      ) : (
        <div className="ad-list">
          {list.map(c=>(
            <div key={c.id} className="ad-row">
              <span className="ad-av"><Ico d={I.trophy} s={18}/></span>
              <div className="grow">
                <b>
                  {c.name}
                  {c.isPrivate && <span className="ad-badge priv" style={{marginLeft:6}}>PRIV</span>}
                </b>
                <small>
                  {c.organizerName||"—"}
                  {c.createdAt?" · "+new Date(c.createdAt.toMillis()).toLocaleDateString():""}
                </small>
              </div>
              <div className="act-group">
                <select
                  className="ad-select"
                  value={(c.status as string)||"prep"}
                  onChange={e=>onStatus(c,e.target.value)}
                >
                  <option value="prep">{t.prep}</option>
                  <option value="run">{t.sRun}</option>
                  <option value="done">{t.sDone}</option>
                </select>
                <a className="ad-btn icon" href={`#/competition/${c.id}`} title="Open" aria-label="Open">
                  <Ico d={I.external} s={16}/>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= USERS TAB ================= */
function Users({list,q,setQ,roleF,setRoleF,onRole,onSuspend,onDelete,wipeBusy,t}:{
  list:Us[];q:string;setQ:(s:string)=>void;
  roleF:RoleFilter;setRoleF:(r:RoleFilter)=>void;
  onRole:(u:Us,v:string)=>void;onSuspend:(u:Us,v:boolean)=>void;onDelete:(u:Us)=>void;
  wipeBusy:string;t:Record<string,string>;
}){
  const filters:[RoleFilter,string][]=[
    ["all","All"],
    ["organizer",t.rOrg],
    ["player",t.rPlayer],
    ["viewer",t.rView],
    ["suspended","Suspended"],
  ];
  return (
    <div className="ad-card">
      <h3><Ico d={I.users} s={18}/>{t.users}<span className="cnt">{list.length}</span></h3>
      <div className="ad-search">
        <span className="ic"><Ico d={I.search} s={18}/></span>
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search name, email or region…"/>
      </div>
      <div className="ad-filter-row">
        {filters.map(([k,l])=>(
          <button key={k} type="button" className={"ad-filter"+(roleF===k?" on":"")} onClick={()=>setRoleF(k)}>
            {l}
          </button>
        ))}
      </div>
      {list.length===0 ? (
        <Empty label={t.none}/>
      ) : (
        <div className="ad-list">
          {list.map(u=>(
            <div key={u.id} className="ad-row">
              <span className="ad-av">{(u.name||"?").slice(0,2).toUpperCase()}</span>
              <div className="grow">
                <b>
                  {u.name}
                  {u.suspended && <span className="ad-badge susp" style={{marginLeft:6}}>SUSPENDED</span>}
                  {u.deleted   && <span className="ad-badge del"  style={{marginLeft:6}}>DELETED</span>}
                </b>
                <small>
                  {u.email}
                  {u.region?" · "+u.region:""}
                  {u.createdAt?" · "+new Date(u.createdAt.toMillis()).toLocaleDateString():""}
                </small>
              </div>
              <div className="act-group">
                {u.role==="superadmin" ? (
                  <span className="ad-badge super">SUPER</span>
                ) : (
                  <select className="ad-select" value={u.role} onChange={e=>onRole(u,e.target.value)}>
                    <option value="organizer">{t.rOrg}</option>
                    <option value="player">{t.rPlayer}</option>
                    <option value="viewer">{t.rView}</option>
                  </select>
                )}
                {u.role!=="superadmin" && (
                  <>
                    <button
                      type="button"
                      className="ad-btn icon"
                      title={u.suspended?"Reactivate":"Suspend"}
                      onClick={()=>onSuspend(u,!u.suspended)}
                    >
                      <Ico d={u.suspended?I.undo:I.block} s={16}/>
                    </button>
                    <button
                      type="button"
                      className="ad-btn icon danger"
                      title="Delete user"
                      disabled={wipeBusy===u.id}
                      onClick={()=>onDelete(u)}
                    >
                      <Ico d={I.trash} s={16}/>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ================= NOTIFICATIONS TAB ================= */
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
          <button type="button" className={"ad-mode"+(mode==="global"?" on":"")}   onClick={()=>setMode("global")}>Global (everyone)</button>
          <button type="button" className={"ad-mode"+(mode==="targeted"?" on":"")} onClick={()=>setMode("targeted")}>To one user</button>
        </div>
        <form className="ad-form" onSubmit={sendN} noValidate>
          {mode==="targeted" && (
            <div className="ad-target-box">
              <label style={{display:"grid",gap:4,fontSize:".85rem",fontWeight:700,color:"#64748b"}}>
                Target user
                <input
                  value={targetQ}
                  onChange={e=>{setTargetQ(e.target.value);setTargetUid("")}}
                  placeholder="Search name or email…"
                  style={{width:"100%",height:44,border:"1.5px solid #e3e8f2",borderRadius:12,padding:"0 12px",font:"inherit",color:"#0f1b33"}}
                />
              </label>
              {targetMatches.length>0 && (
                <div className="ad-target-chips">
                  {targetMatches.map(u=>(
                    <button
                      type="button"
                      key={u.id}
                      className={"ad-target-chip"+(targetUid===u.id?" on":"")}
                      onClick={()=>{setTargetUid(u.id);setTargetQ(u.name+" · "+u.email)}}
                    >
                      {u.name} <small>{u.email}</small>
                    </button>
                  ))}
                </div>
              )}
              {targetUid && (
                <p style={{margin:"8px 0 0",fontSize:".8rem",color:"#64748b",fontWeight:600}}>
                  Selected: {targetUid}
                </p>
              )}
            </div>
          )}
          <label>Title<input value={nt} onChange={e=>setNt(e.target.value)} placeholder="Notification title"/></label>
          <label>Message<textarea rows={3} value={nb} onChange={e=>setNb(e.target.value)} placeholder="Write a message…"/></label>
          <button type="submit" className="ad-btn primary" style={{justifySelf:"flex-start",height:44,padding:"0 22px"}}>
            <Ico d={I.send} s={16}/> Send
          </button>
        </form>
      </div>

      <div className="ad-card">
        <h3><Ico d={I.bell} s={18}/>Sent notifications<span className="cnt">{nots.length}</span></h3>
        {nots.length===0 ? (
          <Empty label={t.none}/>
        ) : (
          <div className="ad-list">
            {nots.map(n=>(
              <div key={n.id} className="ad-row">
                <div className="grow">
                  <b>
                    {n.title}
                    {n.targetUid && <span className="ad-badge super" style={{marginLeft:6}}>TARGETED</span>}
                  </b>
                  <small style={{whiteSpace:"normal",lineHeight:1.35}}>{n.body}</small>
                  <small>
                    {when(n.createdAt)}
                    {n.targetUid?" · → "+n.targetUid.slice(0,8)+"…":""}
                  </small>
                </div>
                <button type="button" className="ad-btn icon danger" onClick={()=>delN(n)} title="Delete">
                  <Ico d={I.trash} s={16}/>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ================= LOGS TAB ================= */
function Logs({logs,acts,t}:{logs:Lg[];acts:Ac[];t:Record<string,string>}){
  return (
    <>
      <div className="ad-card">
        <h3><Ico d={I.list} s={18}/>Admin actions<span className="cnt">{logs.length}</span></h3>
        {logs.length===0 ? (
          <Empty label={t.none}/>
        ) : (
          <div className="ad-list">
            {logs.map(l=>(
              <div key={l.id} className="ad-row">
                <div className="grow">
                  <b>{(t as Record<string,string>)[l.action]??l.action}</b>
                  <small>{l.target} {l.detail}</small>
                </div>
                <small style={{color:"#94a3b8",fontWeight:600}}>{when(l.createdAt)}</small>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="ad-card">
        <h3><Ico d={I.trophy} s={18}/>Match results<span className="cnt">{acts.length}</span></h3>
        {acts.length===0 ? (
          <Empty label={t.none}/>
        ) : (
          <div className="ad-list">
            {acts.map(a=>(
              <div key={a.id} className="ad-row">
                <span className="ad-av">⚽</span>
                <div className="grow">
                  <b>{a.homePlayer} vs {a.awayPlayer}</b>
                  <small>{when(a.createdAt)}</small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ================= EMPTY STATE ================= */
function Empty({label}:{label:string}){
  return (
    <div className="ad-empty">
      <div className="ic"><Ico d={I.empty} s={22}/></div>
      <b>{label}</b>
      <small>Nothing to show yet</small>
    </div>
  );
}
