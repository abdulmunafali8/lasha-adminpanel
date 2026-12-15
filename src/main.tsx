import React from "react";
import {createRoot} from "react-dom/client";
import AdminGate from "./AdminGate";
import "./styles.css";

class Boundary extends React.Component<{children:React.ReactNode},{err:Error|null}>{
  state:{err:Error|null}={err:null};
  static getDerivedStateFromError(err:Error){return{err}}
  componentDidCatch(err:Error,info:React.ErrorInfo){console.error(err,info.componentStack)}
  render(){
    const e=this.state.err;
    if(!e)return this.props.children;
    return(<div style={{padding:24,color:"#10224d",fontFamily:"system-ui"}}>
      <h2>Admin panel error</h2>
      <pre style={{whiteSpace:"pre-wrap",fontSize:".8rem",overflowWrap:"anywhere"}}>{e.message}</pre>
      <button onClick={()=>location.reload()}>Reload</button>
    </div>);
  }
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Boundary>
      <AdminGate/>
    </Boundary>
  </React.StrictMode>
);
