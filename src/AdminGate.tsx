import {useEffect,useState,FormEvent} from "react";
import {onAuthStateChanged,signInWithEmailAndPassword,signOut,User} from "firebase/auth";
import {doc,getDoc} from "firebase/firestore";
import {auth,db} from "./firebase";
import Admin from "./Admin";

export default function AdminGate(){
  const [user,setUser]=useState<User|null|undefined>(undefined);
  const [ok,setOk]=useState<boolean|null>(null);
  const [email,setEmail]=useState("");
  const [pw,setPw]=useState("");
  const [busy,setBusy]=useState(false);
  const [err,setErr]=useState("");

  useEffect(()=>{
    return onAuthStateChanged(auth,async u=>{
      setUser(u);
      setOk(null);
      if(u){
        try{
          const s=await getDoc(doc(db,"users",u.uid));
          setOk(s.data()?.role==="superadmin");
        }catch{ setOk(false); }
      }else{ setOk(false); }
    });
  },[]);

  const login=async(e:FormEvent)=>{
    e.preventDefault();
    setErr("");setBusy(true);
    try{
      await signInWithEmailAndPassword(auth,email.trim(),pw);
    }catch{
      setErr("Invalid email or password.");
    }finally{ setBusy(false); }
  };

  const out=async()=>{ try{ await signOut(auth); }catch{} };

  if(user===undefined){
    return <div style={{display:"grid",placeItems:"center",minHeight:"100vh",color:"#10224d",fontWeight:700}}>
      Checking session…
    </div>;
  }

  if(!user){
    return(
      <div style={{minHeight:"100vh",background:"linear-gradient(135deg,#0b1a3d,#10224d 60%,#2a4a8f)",display:"grid",placeItems:"center",padding:20}}>
        <form onSubmit={login} noValidate style={{background:"#fff",borderRadius:24,padding:32,width:"min(92vw,420px)",boxShadow:"0 20px 60px rgba(0,0,0,.4)"}}>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:8}}>
            <div style={{width:48,height:48,borderRadius:14,background:"#10224d",color:"#fff",display:"grid",placeItems:"center",fontSize:22}}>🛡</div>
            <div>
              <div style={{fontSize:"1.4rem",fontWeight:900,color:"#10224d",letterSpacing:-.3}}>LASHA Admin</div>
              <div style={{fontSize:".82rem",color:"#64748b",fontWeight:600}}>Restricted access</div>
            </div>
          </div>
          <label style={{display:"block",marginTop:16,fontSize:".85rem",fontWeight:700,color:"#475569"}}>
            Email
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"
              style={{width:"100%",marginTop:6,padding:14,borderRadius:10,border:"1.5px solid #cfd6e6",fontSize:"1rem"}}/>
          </label>
          <label style={{display:"block",marginTop:14,fontSize:".85rem",fontWeight:700,color:"#475569"}}>
            Password
            <input type="password" value={pw} onChange={e=>setPw(e.target.value)} autoComplete="current-password"
              style={{width:"100%",marginTop:6,padding:14,borderRadius:10,border:"1.5px solid #cfd6e6",fontSize:"1rem"}}/>
          </label>
          {err&&<p style={{color:"#d92d3a",fontWeight:700,marginTop:12,marginBottom:0}}>{err}</p>}
          <button disabled={busy} style={{width:"100%",marginTop:18,height:52,border:0,borderRadius:14,background:"#10224d",color:"#fff",fontWeight:800,fontSize:"1rem",cursor:busy?"default":"pointer",opacity:busy?.6:1}}>
            {busy?"Signing in…":"Sign in"}
          </button>
          <p style={{marginTop:16,fontSize:".78rem",color:"#94a3b8",textAlign:"center"}}>
            Only superadmin accounts can access this panel.
          </p>
        </form>
      </div>
    );
  }

  if(ok===null){
    return <div style={{display:"grid",placeItems:"center",minHeight:"100vh",color:"#10224d",fontWeight:700}}>
      Verifying permissions…
    </div>;
  }

  if(!ok){
    return(
      <div style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:20,background:"#f3f5fa"}}>
        <div style={{background:"#fff",borderRadius:24,padding:32,width:"min(92vw,420px)",textAlign:"center",boxShadow:"0 12px 40px rgba(16,34,77,.15)"}}>
          <div style={{width:64,height:64,borderRadius:"50%",background:"#fdecea",color:"#d92d3a",display:"grid",placeItems:"center",margin:"0 auto 16px",fontSize:28}}>⛔</div>
          <h2 style={{color:"#10224d",margin:"0 0 8px",fontSize:"1.3rem"}}>Access denied</h2>
          <p style={{color:"#64748b",margin:"0 0 20px"}}>
            Signed in as <b>{user.email}</b>, but this account is not a superadmin.
          </p>
          <button onClick={out} style={{padding:"12px 24px",borderRadius:12,border:0,background:"#10224d",color:"#fff",fontWeight:800,cursor:"pointer"}}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return <Admin/>;
}
