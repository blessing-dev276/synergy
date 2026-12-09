import {useEffect,useState,useCallback} from "react";
import {Link,NavLink,Outlet,useLocation,useOutletContext} from "react-router-dom";
import logo from "../assets/images/logo-wordmark.png";
import AdminLogin from "../components/AdminLogin.jsx";
import {useAdminSession,adminLogout} from "../lib/useAdminSession.js";
const links=[["/admin","Overview","grid"],["/admin/prospects","Prospects","users"],["/admin/follow-ups","Follow-ups","calendar"],["/admin/analytics","Analytics","chart"],["/admin/gallery","Gallery","image"],["/admin/stories","Success stories","book"],["/admin/settings","Settings","settings"]];
const icons={grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",users:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6",calendar:"M3 5h18v16H3zM7 3v4M17 3v4M3 10h18M8 15h3M14 15h2",chart:"M3 3v18h18M7 16v-5M12 16V6M17 16v-8",image:"M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7h.01",book:"M4 3h16v18H4zM8 7h8M8 11h8M8 15h5",settings:"M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M5.6 18.4l2-2M16.4 7.6l2-2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",external:"M13 5h6v6M19 5l-9 9M19 13v6H5V5h6",exit:"M10 4H4v16h6M10 12h11M17 8l4 4-4 4",menu:"M4 6h16M4 12h16M4 18h16"};
export function AdminIcon({name}){return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]||icons.grid}/></svg>;}
export function useWorkspace(){return useOutletContext();}
export default function AdminWorkspace(){
 const {user,ready}=useAdminSession();
 const location=useLocation();
 const [menu,setMenu]=useState(false);
 useEffect(()=>{setMenu(false);},[location.pathname]);
 useEffect(()=>{const old=document.title;document.title="Admin workspace · SynergyTeam";const tag=document.createElement("meta");tag.name="robots";tag.content="noindex, nofollow";document.head.appendChild(tag);return()=>{tag.remove();document.title=old;};},[]);
 if(!ready)return <div className="workspace-login"><p>Checking secure session…</p></div>;
 if(!user)return <div className="workspace-login"><div className="workspace-login-card"><img src={logo} alt="SynergyTeam"/><div className="workspace-kicker">TEAM OPERATIONS</div><h1>Welcome to your command centre.</h1><p>Manage prospects, follow-ups and website content in one private workspace.</p><AdminLogin/><Link to="/" className="workspace-back">Return to public website</Link></div></div>;
 return <Workspace menu={menu} setMenu={setMenu}/>;
}
function Workspace({menu,setMenu}){
 const location=useLocation();
 const [records,setRecords]=useState([]),[cursor,setCursor]=useState(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[lastSync,setLastSync]=useState("");
 const reload=useCallback(async(next=null)=>{
  setLoading(true);setError("");
  try{const r=await fetch("/api/prospects"+(next?"?cursor="+encodeURIComponent(next):""),{cache:"no-store"});const x=await r.json();if(!r.ok)throw Error(x.error||"Could not load prospects");if(!Array.isArray(x.records))throw Error("Unexpected response");setRecords(old=>next?[...old,...x.records.filter(n=>!old.some(o=>o.id===n.id))]:x.records);setCursor(x.cursor||null);setLastSync(new Date().toISOString());}
  catch(e){setError(e.message);}finally{setLoading(false);}
 },[]);
 useEffect(()=>{reload();},[reload]);
 function updateRecord(record){setRecords(old=>old.map(r=>r.id===record.id?record:r));}
 const heading=links.find(([url])=>url===location.pathname)?.[1]||"Workspace";
 return <div className="workspace"><aside className={"workspace-sidebar"+(menu?" is-open":"")}><div className="workspace-brand"><img src={logo} alt="SynergyTeam"/><span>ADMIN WORKSPACE</span></div><div className="workspace-nav-label">OPERATIONS</div><nav aria-label="Admin navigation">{links.map(([to,label,icon],i)=><div key={to}>{i===4&&<div className="workspace-nav-label">WEBSITE MANAGEMENT</div>}<NavLink to={to} end={to==="/admin"}><AdminIcon name={icon}/>{label}</NavLink></div>)}</nav><div className="workspace-sidebar-footer"><a href="/" target="_blank" rel="noreferrer"><AdminIcon name="external"/> View website</a><button type="button" onClick={adminLogout}><AdminIcon name="exit"/> Sign out</button><small>Private · Authorized access only</small></div></aside>
 {menu&&<button className="workspace-overlay" aria-label="Close menu" onClick={()=>setMenu(false)}/>}
 <div className="workspace-main"><header className="workspace-top"><div><button className="workspace-menu" aria-label="Toggle navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}><AdminIcon name="menu"/></button><span>Admin / {heading}</span></div><div className="workspace-user"><span className="workspace-avatar">ST</span><div><strong>Administrator</strong><small>SynergyTeam</small></div></div></header><main className="workspace-content"><Outlet context={{records,cursor,loading,error,lastSync,reload,updateRecord}}/></main></div></div>;
}
