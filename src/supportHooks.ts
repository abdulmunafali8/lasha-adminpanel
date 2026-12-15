import {useEffect,useState} from "react";
import {collection,doc,onSnapshot,query,where} from "firebase/firestore";
import {db} from "./firebase";
/** Shin akwai amsar tallafi da mai amfani bai karanta ba? */
export function useSupportUnread(uid?:string){
const [u,setU]=useState(false);
useEffect(()=>{if(!uid){setU(false);return}return onSnapshot(doc(db,"supportChats",uid),s=>setU(!!s.data()?.userUnread),()=>setU(false))},[uid]);
return u}
/** Adadin tattaunawar tallafi da admin bai karanta ba (idan admin ne). */
export function useInboxUnread(on:boolean){
const [n,setN]=useState(0);
useEffect(()=>{if(!on){setN(0);return}return onSnapshot(query(collection(db,"supportChats"),where("adminUnread","==",true)),s=>setN(s.size),()=>setN(0))},[on]);
return n}
/** Bayanan tattaunawar tallafi ta mai amfani (misali ko ma'aikaci ya shiga). */
export function useChatDoc(uid?:string){
const [d,setD]=useState<{human?:boolean;humanAt?:{toMillis():number}|null}|null>(null);
useEffect(()=>{if(!uid){setD(null);return}return onSnapshot(doc(db,"supportChats",uid),s=>setD(s.exists()?(s.data() as {human?:boolean;humanAt?:{toMillis():number}|null}):null),()=>setD(null))},[uid]);
return d}
