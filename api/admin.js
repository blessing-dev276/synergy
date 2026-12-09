import {authenticated,configured,equal,loginCookie,logoutCookie,sameOrigin,body,json} from "../server/auth.js";
export default async function handler(req,res){
  if(req.method==="GET")return json(res,200,{authenticated:authenticated(req),configured:configured()});
  if(req.method!=="POST")return json(res,405,{error:"Method not allowed"});
  if(!sameOrigin(req))return json(res,403,{error:"Invalid origin"});
  const b=body(req);if(!b)return json(res,400,{error:"Invalid request"});
  if(b.action==="logout"){res.setHeader("Set-Cookie",logoutCookie());return json(res,200,{ok:true});}
  if(b.action!=="login")return json(res,400,{error:"Invalid action"});
  if(!configured())return json(res,503,{error:"Administrator access is not configured."});
  if(!equal(b.password,process.env.SYNERGY_ADMIN_PASSWORD)){await new Promise(r=>setTimeout(r,500));return json(res,401,{error:"Incorrect password"});}
  res.setHeader("Set-Cookie",loginCookie());return json(res,200,{ok:true});
}
