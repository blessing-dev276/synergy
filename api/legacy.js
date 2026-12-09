import { handler as h0 } from "../netlify/functions/gallery-publish.js";
import { handler as h1 } from "../netlify/functions/gallery-delete.js";
import { handler as h2 } from "../netlify/functions/stories-publish.js";
import { handler as h3 } from "../netlify/functions/stories-update.js";
import { handler as h4 } from "../netlify/functions/stories-delete.js";
import { handler as h5 } from "../netlify/functions/stories-reorder.js";
import { handler as h6 } from "../netlify/functions/refer-auth.js";
import { handler as h7 } from "../netlify/functions/tiktok-event.js";
import {authenticated,sameOrigin,body,json} from "../server/auth.js";
const handlers={"gallery-publish":h0,"gallery-delete":h1,"stories-publish":h2,"stories-update":h3,"stories-delete":h4,"stories-reorder":h5,"refer-auth":h6,"tiktok-event":h7};
const publicOps=new Set(["refer-auth","tiktok-event"]);
export default async function handler(req,res){
  const op=req.query?.op;
  if(typeof op!=="string"||!Object.hasOwn(handlers,op))return json(res,404,{error:"Unknown operation"});
  if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
  if(!sameOrigin(req))return json(res,403,{error:"Invalid origin"});
  const isAdmin=authenticated(req);
  if(!publicOps.has(op)&&!isAdmin)return json(res,401,{error:"Administrator login required"});
  if(!publicOps.has(op)&&!process.env.GITHUB_TOKEN)return json(res,503,{error:"Gallery and stories publishing require a repository-scoped GitHub token in Vercel."});
  if(op==="refer-auth"&&!process.env.REFER_PASSCODE)return json(res,503,{error:"Referral passcode not configured."});
  if(op==="tiktok-event"&&!process.env.TIKTOK_ACCESS_TOKEN)return json(res,503,{error:"TikTok server tracking not configured."});
  const b=body(req);if(!b)return json(res,400,{error:"Invalid JSON"});
  if(op==="tiktok-event"&&(typeof b.event_id!=="string"||b.event_id.length>160|| (b.email!==undefined&&typeof b.email!=="string")||(b.phone!==undefined&&typeof b.phone!=="string")))return json(res,400,{error:"Invalid event"});
  try{
    const result=await handlers[op]({httpMethod:"POST",body:JSON.stringify(b),headers:req.headers},{clientContext:{user:isAdmin?{role:"admin"}:null}});
    const parsed=JSON.parse(result.body);
    if(result.statusCode>=500)return json(res,result.statusCode,{error:"Operation failed. Check service configuration and logs."});
    return json(res,result.statusCode,parsed);
  }catch{return json(res,500,{error:"Operation failed"});}
}
