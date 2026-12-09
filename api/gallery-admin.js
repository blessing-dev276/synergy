import {randomUUID,createHmac} from "node:crypto";
import {authenticated,sameOrigin,body,json,equal} from "../server/auth.js";
import {githubRequest,getBranchHead,createBlob,createTextBlob,commitTree,isSafePathSegment} from "../netlify/functions/_lib/github.js";
const folder="content/gallery";
const isSlug=s=>isSafePathSegment(s)&&s.length<=130;
const isDate=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const maxPhotos=250;
const token=(slug,path,sha)=>createHmac("sha256",process.env.SYNERGY_ADMIN_PASSWORD).update(JSON.stringify(["gallery-image-v1",slug,path,sha])).digest("hex");
function errorStatus(e){const m=String(e?.message||"").match(/failed: (\d{3})/);return m?Number(m[1]):0;}
async function getEvent(slug,ref){
 try{const f=await githubRequest("/contents/"+folder+"/"+slug+".json?ref="+encodeURIComponent(ref));return {...JSON.parse(Buffer.from(f.content,"base64").toString("utf8")),slug,revision:f.sha};}catch(e){if(errorStatus(e)===404)return null;throw e;}
}
async function allEvents(ref){
 let files;try{files=await githubRequest("/contents/"+folder+"?ref="+encodeURIComponent(ref));}catch(e){if(errorStatus(e)===404)return [];throw e;}
 if(!Array.isArray(files))throw Error("Invalid gallery directory");
 return (await Promise.all(files.filter(f=>f.type==="file"&&f.name.endsWith(".json")&&isSlug(f.name.slice(0,-5))).map(f=>getEvent(f.name.slice(0,-5),ref)))).filter(e=>e&&Array.isArray(e.photos)).sort((a,b)=>(b.date||"").localeCompare(a.date||""));
}
export default async function handler(req,res){
 if(!authenticated(req))return json(res,401,{error:"Administrator login required"});
 if(!["GET","POST"].includes(req.method))return json(res,405,{error:"Method not allowed"});
 if(req.method==="POST"&&!sameOrigin(req))return json(res,403,{error:"Invalid origin"});
 if(!process.env.GITHUB_TOKEN)return json(res,503,{error:"Configure GITHUB_TOKEN in Vercel and redeploy."});
 try{
  if(req.method==="GET"){const head=await getBranchHead();return json(res,200,{events:await allEvents(head.commitSha)});}
  const b=body(req);if(!b||!isSlug(b.slug))return json(res,400,{error:"Invalid event"});
  if(b.action==="stage"){
   const raw=b.base64;
   if(typeof raw!=="string"||raw.length>3000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))return json(res,400,{error:"Invalid or oversized JPEG. Choose a smaller picture."});
   const bytes=Buffer.from(raw,"base64");
   if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes[bytes.length-2]!==255||bytes[bytes.length-1]!==217)return json(res,400,{error:"Upload a valid JPEG image."});
   const path="/uploads/gallery/"+b.slug+"/"+randomUUID()+".jpg";
   const sha=await createBlob(raw);
   return json(res,200,{path,sha,receipt:token(b.slug,path,sha)});
  }
  if(!["save","delete"].includes(b.action))return json(res,400,{error:"Invalid operation"});
  const head=await getBranchHead(),current=await getEvent(b.slug,head.commitSha);
  if((current?.revision||null)!==(b.revision||null))return json(res,409,{error:"This event changed since it was opened. Refresh and try again."});
  const jsonPath=folder+"/"+b.slug+".json";
  if(b.action==="delete"){
   if(!current)return json(res,404,{error:"Event not found"});
   await commitTree({baseTreeSha:head.treeSha,parentCommitSha:head.commitSha,entries:[{path:jsonPath,mode:"100644",type:"blob",sha:null}],message:"Remove gallery event "+b.slug});
   return json(res,200,{deleted:true});
  }
  if(typeof b.title!=="string"||!b.title.trim()||b.title.trim().length>160||!isDate(b.date)||typeof b.description!=="string"||b.description.length>2000||!Array.isArray(b.photos)||b.photos.length<1||b.photos.length>maxPhotos)return json(res,400,{error:"Enter a title, valid date and 1–250 photos."});
  const entries=[],photos=[],existing=new Set(current?.photos||[]),seen=new Set();
  for(const photo of b.photos){
   if(!photo||typeof photo.path!=="string"||seen.has(photo.path))return json(res,400,{error:"Invalid or duplicate photo"});
   if(photo.sha||photo.receipt){
    if(!/^[a-f0-9]{40}$/.test(photo.sha||"")||!/^\/uploads\/gallery\/[a-zA-Z0-9._-]+\/[a-f0-9-]{36}\.jpg$/.test(photo.path)||!photo.path.startsWith("/uploads/gallery/"+b.slug+"/")||!equal(photo.receipt,token(b.slug,photo.path,photo.sha)))return json(res,400,{error:"Invalid photo upload receipt. Re-upload the image."});
    entries.push({path:"public"+photo.path,mode:"100644",type:"blob",sha:photo.sha});
   }else if(!existing.has(photo.path))return json(res,400,{error:"Existing photo is not part of this event."});
   seen.add(photo.path);photos.push(photo.path);
  }
  const {slug,revision,...old}=current||{};
  const updated={...old,title:b.title.trim(),date:b.date,description:b.description.trim(),photos};
  const sha=await createTextBlob(JSON.stringify(updated,null,2)+"\n");
  entries.push({path:jsonPath,mode:"100644",type:"blob",sha});
  await commitTree({baseTreeSha:head.treeSha,parentCommitSha:head.commitSha,entries,message:(current?"Update":"Create")+" gallery event "+b.title.trim()});
  return json(res,200,{event:{...updated,slug:b.slug,revision:sha}});
 }catch(e){
  const status=errorStatus(e);
  if(status===401||status===403)return json(res,502,{error:"GitHub rejected access. Check token permissions and expiration."});
  if(status===409||status===422)return json(res,409,{error:"GitHub changed during the save or rejected a photo. Refresh and retry."});
  return json(res,502,{error:"Gallery operation failed. Check GitHub connection and try again."});
 }
}
