import { useState } from "react";
import MuxPlayer from "@mux/mux-player-react/lazy";
import VoiceNote,{encodeVoice} from "../components/VoiceNote.jsx";
import { Link } from "react-router-dom";
import PageMeta from "../components/PageMeta.jsx";
import { SITE } from "../data/site.js";
import { whatsappLink } from "../lib/whatsapp.js";

const choices = ["I'm ready to get started","I'd like to speak with a mentor","I'm still considering it"];
const fields = [
  ["name","Full name","text"],["phone","WhatsApp number","tel"],["location","City / location","text"],
  ["understanding","In your own words, what did you understand?","voice"],
  ["standout","What stood out most to you?","textarea"],
  ["interest","What are you interested in?","select",["Learning Skills","Making Money","Both"]],
  ["goal","What would you like to achieve?","voice"],["concerns","Any questions or concerns? (optional)","voice"],
  ["timing","When would you like to start?","select",["As soon as possible","This week","This month","Not sure yet"]],
  ["decision","What would you like to do next?","select",choices]
];
function videoSource(raw) {
  try {
    const u=new URL(raw);
    if(u.protocol!=="https:")return null;
    const h=u.hostname.toLowerCase();
    if(h==="player.mux.com"){
      const id=u.pathname.match(/^\/([a-zA-Z0-9_-]+)\/?$/)?.[1];
      if(id)return {type:"mux",id};
    }
    if(h==="youtu.be" || ["youtube.com","www.youtube.com","m.youtube.com","www.youtube-nocookie.com"].includes(h)){
      const id=h==="youtu.be"?u.pathname.split("/")[1]:u.searchParams.get("v")||u.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      if(id&&/^[\w-]{11}$/.test(id))return {type:"embed",url:"https://www.youtube-nocookie.com/embed/"+id};
    }
    if(h==="drive.google.com"){
      const id=u.pathname.match(/\/file\/d\/([\w-]+)/)?.[1]||u.searchParams.get("id");
      if(id&&/^[\w-]+$/.test(id))return {type:"embed",url:"https://drive.google.com/file/d/"+id+"/preview"};
    }
    if(/\.(mp4|webm)$/i.test(u.pathname))return {type:"video",url:u.href};
  }catch{/* Not configured. */}
  return null;
}
const video=videoSource(import.meta.env.VITE_ORIENTATION_VIDEO_URL);

export default function Orientation(){
  const [step,setStep]=useState(1);
  const [form,setForm]=useState({});
  const [voices,setVoices]=useState({});
  const [activeVoice,setActiveVoice]=useState(null);
  function changeVoice(k,v){setVoices(prev=>({...prev,[k]:v}));setError("");}
  const [watched,setWatched]=useState(false);
  const [ended,setEnded]=useState(false);
  const [playerError,setPlayerError]=useState(false);
  const [consent,setConsent]=useState(false);
  const [sending,setSending]=useState(false);
  const [sent,setSent]=useState(false);
  const [emailSent,setEmailSent]=useState(false);
  const [error,setError]=useState("");
  const [botcheck,setBotcheck]=useState("");
  function change(k,v){setForm(prev=>({...prev,[k]:v}));setError("");}
  function advance(n){setStep(n);window.scrollTo({top:0,behavior:"smooth"});}
  const feedback=["SynergyTeam orientation feedback",...fields.map(([k,label,type])=>label+": "+(type==="voice"?(voices[k]?(sent?"Voice note available in the private admin dashboard":"Voice note recorded — send separately if needed"):"Not provided"):(form[k]||"Not provided"))),"Video: "+(ended?"Playback reached the end":"Self-reported watched")].filter(Boolean).join("\n");
  async function submit(e){
    e.preventDefault();
    if(sending||botcheck||activeVoice)return;
    if(!consent||fields.some(([k,,type])=>k!=="concerns"&&(type==="voice"?!voices[k]:!form[k]?.trim()))||form.phone.replace(/\D/g,"").length<7){
      setError("Complete all required fields, record the required voice notes, and enter a valid WhatsApp number.");return;
    }
    setSending(true);setError("");
    try{
      const voiceNotes=Object.fromEntries(await Promise.all(Object.entries(voices).filter(([,v])=>v).map(async ([k,v])=>[k,await encodeVoice(v)])));
      const saved=await fetch("/api/prospects",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...form,voiceNotes,source:"orientation",video:ended?"Playback reached the end":"Self-reported watched",consent,botcheck})});
      const result=await saved.json();
      if(!saved.ok||!result.saved)throw Error(result.error||"Could not save feedback");
      setSent(true);
      const emailFeedback=["SynergyTeam orientation feedback",...fields.map(([k,label,type])=>label+": "+(type==="voice"?(voices[k]?"Voice note saved in private admin dashboard":"Not provided"):(form[k]||"Not provided"))),"Video: "+(ended?"Playback reached the end":"Self-reported watched")].join("\n");
      if(!SITE.web3formsAccessKey){advance(3);return;}
      try {
      const r=await fetch("https://api.web3forms.com/submit",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({access_key:SITE.web3formsAccessKey,subject:"Synergy orientation feedback: "+form.decision,from_name:"SynergyTeam orientation",...form,message:emailFeedback,botcheck:""})});
      const result=await r.json();
      setEmailSent(r.ok&&result.success===true);
      }catch{setEmailSent(false);}
      advance(3);
    }catch(err){setSent(false);setError(err.message||"Could not save feedback. Your recordings are still here; try again.");}
    finally{setSending(false);}
  }
  return <>
    <PageMeta title="Business Orientation" description="Watch the SynergyTeam business orientation and share your feedback."/>
    <section className="orientation-hero"><div className="wrap orientation-wrap">
      <div className="eyebrow on-dark">SynergyTeam · Business Orientation</div>
      <h1>Understand the opportunity. <span>Choose your next step.</span></h1>
      <p>Learn how our training, mentorship and business community work before deciding whether to join.</p>

    </div></section>
    <section className="orientation-body"><div className="wrap orientation-wrap">
      <ol className="orientation-progress" aria-label="Orientation steps">
        {["Watch","Share feedback","Next step"].map((label,i)=><li key={label} className={step>=i+1?"current":""} aria-current={step===i+1?"step":undefined}><span>{i+1}</span>{label}</li>)}
      </ol>
      {step===1&&<div className="form-card orientation-card">
        <div className="eyebrow">Step 01</div><h2>Watch the business orientation</h2><p>Pay attention to how we work, how we support members and what is expected of you.</p>
        {video?<div className="orientation-player">{video.type==="mux"?<MuxPlayer playbackId={video.id} streamType="on-demand" loading="page" preload="metadata" metadata={{video_title:"SynergyTeam Business Orientation"}} onEnded={()=>{setEnded(true);setWatched(true);}} onError={()=>setPlayerError(true)} onPlaying={()=>setPlayerError(false)} style={{width:"100%",height:"100%"}}/>:video.type==="video"?<video src={video.url} controls playsInline preload="metadata" onEnded={()=>{setEnded(true);setWatched(true);}}/>:<iframe src={video.url} title="SynergyTeam business orientation" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy"/>}</div>:<div className="orientation-placeholder"><h3>Request the orientation video</h3><p>The video is not embedded yet. Ask your mentor for it, then return to share your feedback.</p><a className="btn btn-primary" href={whatsappLink("Hi SynergyTeam, please send me the business orientation video.")} target="_blank" rel="noreferrer">Request on WhatsApp</a></div>}
        {playerError&&video?.type==="mux"&&<p role="alert" className="orientation-small">Video not loading? <a href={"https://player.mux.com/"+video.id} target="_blank" rel="noreferrer">Open the video directly</a> and return here afterwards.</p>}
        {ended&&<p role="status" className="orientation-small">Playback reached the end. You can continue to feedback.</p>}
        <label className="checkbox-row"><input type="checkbox" checked={watched} onChange={e=>setWatched(e.target.checked)}/><span>I have watched the business orientation video.</span></label>
        <button className="btn btn-primary btn-block" disabled={!watched} onClick={()=>advance(2)}>Continue to feedback →</button>
        <p className="orientation-small">Physical training is around LAUTECH, Ogbomoso. Outside Ogbomoso? Ask for an orientation call.</p>
      </div>}
      {step===2&&<form className="form-card orientation-card" onSubmit={submit}>
        <div className="eyebrow">Step 02</div><h2>Tell us what you took away</h2><p>Your answers help your mentor understand what you need next.</p>
        {fields.map(([k,label,type,options])=><div className="field" key={k}><label htmlFor={"orientation-"+k}>{label}</label>
          {type==="voice"?<VoiceNote id={"orientation-"+k} value={voices[k]} onChange={v=>changeVoice(k,v)} active={activeVoice} onActive={setActiveVoice} disabled={sending} optional={k==="concerns"}/>:type==="textarea"?<textarea id={"orientation-"+k} value={form[k]||""} onChange={e=>change(k,e.target.value)} required={k!=="concerns"} maxLength={1200}/>:type==="select"?<select id={"orientation-"+k} value={form[k]||""} onChange={e=>change(k,e.target.value)} required><option value="">Select one…</option>{options.map(o=><option key={o}>{o}</option>)}</select>:<input id={"orientation-"+k} type={type} value={form[k]||""} onChange={e=>change(k,e.target.value)} required maxLength={120}/>}
        </div>)}
        <div className="hp-field" aria-hidden="true"><input aria-label="Company" tabIndex={-1} autoComplete="off" value={botcheck} onChange={e=>setBotcheck(e.target.value)}/></div>
        <label className="checkbox-row"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I agree SynergyTeam may securely store my voice notes, answers and contact details to follow up. I understand income is not guaranteed and business participation may involve separate costs. <Link to="/privacy">Privacy</Link> · <Link to="/disclaimer">Income disclaimer</Link>.</span></label>
        {error&&<p className="field-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" type="submit" disabled={sending||Boolean(activeVoice)}>{sending?"Sending…":"Submit feedback →"}</button>
        <button className="orientation-back" type="button" disabled={sending||Boolean(activeVoice)} onClick={()=>advance(1)}>Back to video</button>
      </form>}
      {step===3&&<div className="form-card orientation-card">
        <div className="eyebrow">Step 03</div><h2>{sent?"Thank you for sharing your feedback.":"Your feedback is ready to send."}</h2>
        <p role="status">{sent?"Your feedback was securely saved for the team.":"Your feedback could not be saved. Send your prepared feedback on WhatsApp."}</p>
        {sent&&emailSent&&<p className="orientation-small">Email notification was also accepted.</p>}<h3>{form.decision}</h3><p>{form.decision===choices[0]?"Complete your application and discuss the next training session with your mentor.":form.decision===choices[1]?"Message the team to arrange a conversation.":"Take the time you need. Contact your mentor whenever you are ready."}</p>
        <div className="orientation-actions"><a className="btn btn-primary" href={whatsappLink(feedback)} target="_blank" rel="noreferrer">{sent?"Continue on WhatsApp":"Send feedback on WhatsApp"}</a>{form.decision===choices[0]&&<Link className="btn btn-secondary" to="/join">Complete application</Link>}<Link className="btn btn-secondary" to="/gallery">Explore our gallery</Link></div>
        {!sent&&<p className="orientation-small">WhatsApp opens a prepared message; tap Send to deliver it.</p>}
      </div>}
      <p className="orientation-small">No obligation to join. Make an informed decision at your own pace.</p>
    </div></section>
  </>;
}
