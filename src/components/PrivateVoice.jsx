import {useEffect,useRef,useState} from "react";
export default function PrivateVoice({recordId,field,label}){
 const [url,setUrl]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");const abort=useRef(null),objectUrl=useRef("");
 useEffect(()=>()=>{abort.current?.abort();if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);},[]);
 async function load(){setBusy(true);setError("");const controller=new AbortController();abort.current=controller;try{const r=await fetch("/api/prospects?voice="+encodeURIComponent(field)+"&id="+encodeURIComponent(recordId),{cache:"no-store",signal:controller.signal});const x=await r.json();if(!r.ok)throw Error(x.error||"Unable to load voice note");const bytes=Uint8Array.from(atob(x.base64),c=>c.charCodeAt(0));const u=URL.createObjectURL(new Blob([bytes],{type:x.mime}));if(objectUrl.current)URL.revokeObjectURL(objectUrl.current);objectUrl.current=u;setUrl(u);}catch(e){if(e.name!=="AbortError")setError(e.message);}finally{if(!controller.signal.aborted)setBusy(false);}}
 return <div className="private-voice"><strong>{label}</strong>{url?<audio controls preload="metadata" src={url}/>:<button type="button" className="workspace-button secondary" disabled={busy} onClick={load}>{busy?"Loading…":"Listen to voice note"}</button>}{error&&<p role="alert" className="workspace-muted">{error}</p>}</div>;
}
