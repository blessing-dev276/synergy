import { useEffect, useState } from "react";
const eventName="synergy-admin-session";
export function useAdminSession(){
  const [user,setUser]=useState(null),[ready,setReady]=useState(false);
  useEffect(()=>{let active=true;async function refresh(){try{const r=await fetch("/api/admin",{cache:"no-store"}),x=await r.json();if(active)setUser(x.authenticated?{email:"Administrator"}:null);}catch{if(active)setUser(null);}finally{if(active)setReady(true);}}refresh();window.addEventListener(eventName,refresh);return()=>{active=false;window.removeEventListener(eventName,refresh);};},[]);
  return {user,ready};
}
export async function adminLogin(password){const r=await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"login",password})});const x=await r.json();if(!r.ok)throw Error(x.error||"Login failed");window.dispatchEvent(new Event(eventName));}
export async function adminLogout(){await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"logout"})});window.dispatchEvent(new Event(eventName));}
export async function getIdentityToken(){return "";}
