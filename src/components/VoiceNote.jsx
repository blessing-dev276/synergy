import {useEffect,useRef,useState} from "react";
export const MAX_VOICE_BYTES=650000;
const MAX_SECONDS=90;
const mimeTypes=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus","audio/webm","audio/ogg"];
const normalize=t=>{const mime=(t||"").split(";")[0].toLowerCase();return ["audio/mp4","audio/x-m4a","audio/m4a","video/mp4"].includes(mime)?"audio/mp4":mime;};
const allowed=new Set(["audio/webm","audio/ogg","audio/mp4","audio/mpeg","audio/wav"]);
export function encodeVoice(blob){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({mime:normalize(blob.type),base64:String(reader.result).split(",")[1]});reader.onerror=reject;reader.readAsDataURL(blob);});}
export default function VoiceNote({id,value,onChange,active,onActive,disabled,optional}){
 const [status,setStatus]=useState("idle"),[elapsed,setElapsed]=useState(0),[error,setError]=useState(""),[url,setUrl]=useState("");
 const rec=useRef(null),stream=useRef(null),timer=useRef(null),mounted=useRef(true),picker=useRef(null),startTime=useRef(0);
 function release(){clearInterval(timer.current);timer.current=null;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;}
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(rec.current&&rec.current.state!=="inactive"){rec.current.onstop=null;try{rec.current.stop();}catch{}}release();};},[]);
 useEffect(()=>{if(!value){setUrl("");return;}const u=URL.createObjectURL(value);setUrl(u);return()=>URL.revokeObjectURL(u);},[value]);
 function accept(blob){const mime=normalize(blob.type);if(!allowed.has(mime))throw Error("Choose a WebM, Ogg, M4A, MP3 or WAV audio recording.");if(!blob.size||blob.size>MAX_VOICE_BYTES)throw Error("Voice note must be under 650 KB. Record a shorter answer.");onChange(new Blob([blob],{type:mime}));}
 function stop(){if(rec.current?.state==="recording"){setStatus("processing");rec.current.stop();}}
 async function start(){
  if(disabled||active)return;setError("");setElapsed(0);onActive(id);setStatus("requesting");
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error("Recording is unavailable in this browser. Use the audio upload option below.");
   const s=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
   if(!mounted.current){s.getTracks().forEach(t=>t.stop());return;}stream.current=s;
   const mime=mimeTypes.find(t=>MediaRecorder.isTypeSupported(t));
   const r=new MediaRecorder(s,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:32000});rec.current=r;
   let chunks=[],size=0,failed=false;
   r.ondataavailable=e=>{if(e.data?.size){chunks.push(e.data);size+=e.data.size;if(size>MAX_VOICE_BYTES&&r.state==="recording")stop();}};
   r.onerror=()=>{failed=true;if(mounted.current){setError("Recording failed. Please try again.");setStatus("idle");onActive(null);}release();};
   r.onstop=()=>{release();if(!mounted.current)return;try{if(!failed)accept(new Blob(chunks,{type:r.mimeType||chunks[0]?.type}));}catch(e){setError(e.message);}finally{rec.current=null;setStatus("idle");onActive(null);}};
   r.start(500);startTime.current=Date.now();setStatus("recording");
   timer.current=setInterval(()=>{const n=Math.floor((Date.now()-startTime.current)/1000);setElapsed(Math.min(n,MAX_SECONDS));if(n>=MAX_SECONDS)stop();},200);
  }catch(e){release();if(mounted.current){setError(e.name==="NotAllowedError"?"Microphone permission was denied. Allow microphone access or upload an audio file.":e.message||"Could not access microphone.");setStatus("idle");onActive(null);}}
 }
 const recording=status==="recording",working=status!=="idle",locked=disabled||Boolean(active&&active!==id);
 return <div className="voice-note" id={id} role="group" aria-label="Voice note response">
  <div className="voice-note-header"><span className={"voice-icon"+(recording?" is-recording":"")}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg></span><div><strong>{recording?"Recording your answer…":value?"Voice note ready":optional?"Record a voice note (optional)":"Record your answer"}</strong><small>{recording?Math.floor(elapsed/60)+":"+String(elapsed%60).padStart(2,"0")+" / 1:30":status==="requesting"?"Waiting for microphone permission…":status==="processing"?"Preparing audio…":"Up to 90 seconds · listen before submitting"}</small></div></div>
  {url&&!working&&<audio controls preload="metadata" src={url} aria-label="Preview your voice note"/>}
  <div className="voice-note-actions">{recording?<button type="button" className="voice-stop" onClick={stop}>Stop recording</button>:<button type="button" className="btn btn-primary" disabled={locked||working} onClick={start}>{value?"Record again":"Record voice note"}</button>}
  <button type="button" className="btn btn-secondary" disabled={locked||working} onClick={()=>picker.current.click()}>Upload audio</button>
  {value&&!working&&<button type="button" className="voice-remove" disabled={locked} onClick={()=>{onChange(null);setError("");}}>Remove</button>}
  <input ref={picker} type="file" accept="audio/*,.m4a,.webm,.ogg,.mp3,.wav" hidden onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(!f||locked||working)return;setError("");try{accept(f);}catch(err){setError(err.message);}}}/></div>
  {error&&<p className="field-error" role="alert">{error}</p>}
 </div>;
}
