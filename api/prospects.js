import { randomUUID } from "node:crypto";
import { put, get, list, del } from "@vercel/blob";
import { authenticated, sameOrigin, body, json } from "../server/auth.js";
const PREFIX="prospects/";
const statuses=["New","Ready to start","Mentor call","Considering","Contacted","Qualified","Onboarded","Not proceeding"];
const fields=["name","phone","email","location","understanding","standout","interest","goal","concerns","timing","decision","source","video","statusOfApplicant","message"];
const voiceFields=["understanding","goal","concerns"];
const voicePath=(id,k)=>"prospect-voices/"+id+"/"+k+".json";
function validateVoice(v){
 if(!v||typeof v.mime!=="string"||typeof v.base64!=="string"||v.base64.length>866668||!/^[A-Za-z0-9+/]+={0,2}$/.test(v.base64))return null;
 const b=Buffer.from(v.base64,"base64");if(b.length<12||b.length>650000)return null;
 const mime=v.mime;
 const valid=mime==="audio/webm"?b.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):mime==="audio/ogg"?b.toString("ascii",0,4)==="OggS":mime==="audio/mp4"?b.toString("ascii",4,8)==="ftyp":mime==="audio/wav"?b.toString("ascii",0,4)==="RIFF"&&b.toString("ascii",8,12)==="WAVE":mime==="audio/mpeg"?b.toString("ascii",0,3)==="ID3"||(b[0]===255&&(b[1]&224)===224):false;
 return valid?{mime,base64:b.toString("base64")}:null;
}
function sanitize(value,n=1200){return typeof value==="string"?value.trim().slice(0,n):"";}
function pathname(id){return PREFIX+id+".json";}
function validId(id){return typeof id==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id);}
async function read(path){const result=await get(path,{access:"private",useCache:false});return result?.statusCode===200?JSON.parse(await new Response(result.stream).text()):null;}
async function write(record,overwrite=false){await put(pathname(record.id),JSON.stringify(record),{access:"private",addRandomSuffix:false,allowOverwrite:overwrite,contentType:"application/json"});}
export default async function handler(req,res){
  if(req.method!=="GET"&&!sameOrigin(req))return json(res,403,{error:"Invalid origin"});
  if(req.method!=="POST"&&!authenticated(req))return json(res,401,{error:"Login required"});
  if(!["POST","GET","PATCH"].includes(req.method))return json(res,405,{error:"Method not allowed"});
  try{
    if(req.method==="POST"){
      const b=body(req);if(!b||b.botcheck||b.consent!==true)return json(res,400,{error:"Invalid submission"});
      const record=Object.fromEntries(fields.map(k=>[k,sanitize(b[k],k==="name"||k==="phone"?120:1200)]));
      if(record.name.length<2||record.phone.replace(/\D/g,"").length<7||!["orientation","application"].includes(record.source))return json(res,400,{error:"Name and valid phone required"});
      const voices={};
      if(record.source==="orientation"){
        if(!record.standout||!["Learning Skills","Making Money","Both"].includes(record.interest)||!record.timing||!record.decision||!record.location)return json(res,400,{error:"Complete the orientation feedback"});
        for(const k of voiceFields){if(!b.voiceNotes?.[k])continue;const v=validateVoice(b.voiceNotes[k]);if(!v)return json(res,400,{error:"Invalid or oversized voice note. Please record again."});voices[k]=v;}
        if(!voices.understanding||!voices.goal)return json(res,400,{error:"Record the required voice notes before submitting."});
        for(const k of voiceFields)record[k]=voices[k]?"Voice note recorded":"";
      }
      const status=record.decision==="I'm ready to get started"?"Ready to start":record.decision==="I'd like to speak with a mentor"?"Mentor call":record.decision==="I'm still considering it"?"Considering":"New";
      const now=new Date().toISOString();const newRecord={...record,id:randomUUID(),status,notes:"",assignedTo:"",followUpDate:"",createdAt:now,updatedAt:now};
      const uploads=[];
      newRecord.voiceNotes=Object.keys(voices);
      try{for(const [k,v] of Object.entries(voices)){const blob=await put(voicePath(newRecord.id,k),JSON.stringify(v),{access:"private",addRandomSuffix:false,contentType:"application/json"});uploads.push(blob.url);}await write(newRecord);}
      catch(err){if(uploads.length)await del(uploads).catch(()=>{});throw err;}
      return json(res,201,{saved:true,id:newRecord.id});
    }
    if(req.method==="GET"){
      if(req.query?.voice!==undefined){
        const k=req.query.voice,id=req.query.id;
        if(!validId(id)||!voiceFields.includes(k))return json(res,400,{error:"Invalid voice note"});
        const record=await read(pathname(id));
        if(!record||!Array.isArray(record.voiceNotes)||!record.voiceNotes.includes(k))return json(res,404,{error:"Voice note not found"});
        const voice=await read(voicePath(id,k));return voice?json(res,200,voice):json(res,404,{error:"Voice note not found"});
      }
      const cursor=typeof req.query?.cursor==="string"?req.query.cursor:undefined;
      const result=await list({prefix:PREFIX,limit:100,cursor});
      const records=(await Promise.all(result.blobs.map(b=>read(b.pathname)))).filter(Boolean).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
      return json(res,200,{records,cursor:result.hasMore?result.cursor:null});
    }
    const b=body(req);
    if(!b||!validId(b.id)||!statuses.includes(b.status))return json(res,400,{error:"Invalid update"});
    const record=await read(pathname(b.id));if(!record)return json(res,404,{error:"Prospect not found"});
    if(b.updatedAt!==record.updatedAt)return json(res,409,{error:"This record changed. Refresh and try again."});
    if(b.followUpDate!==undefined&&b.followUpDate!==""&&!(typeof b.followUpDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(b.followUpDate)&&!Number.isNaN(Date.parse(b.followUpDate))&&new Date(b.followUpDate).toISOString().slice(0,10)===b.followUpDate))return json(res,400,{error:"Invalid follow-up date"});
    const updated={...record,status:b.status,notes:sanitize(b.notes,4000),assignedTo:b.assignedTo===undefined?(record.assignedTo||""):sanitize(b.assignedTo,120),followUpDate:b.followUpDate===undefined?(record.followUpDate||""):b.followUpDate,updatedAt:new Date().toISOString()};
    await write(updated,true);return json(res,200,{record:updated});
  }catch{ return json(res,503,{error:"Prospect storage unavailable. Try again."}); }
}
