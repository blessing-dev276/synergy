import { createHmac, timingSafeEqual } from "node:crypto";
const COOKIE="__Host-synergy_admin";
const ttl=8*60*60;
export function equal(a,b){if(typeof a!=="string"||typeof b!=="string")return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export function configured(){return typeof process.env.SYNERGY_ADMIN_PASSWORD==="string"&&process.env.SYNERGY_ADMIN_PASSWORD.length>=16;}
function signature(exp){return createHmac("sha256",process.env.SYNERGY_ADMIN_PASSWORD).update("synergy-admin-v1:"+exp).digest("hex");}
export function authenticated(req){if(!configured())return false;const value=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="))?.slice(COOKIE.length+1)||"";const [exp,sig]=value.split(".");return /^\d+$/.test(exp||"")&&Number(exp)>Math.floor(Date.now()/1000)&&Number(exp)<=Math.floor(Date.now()/1000)+ttl+1&&equal(sig,signature(exp));}
export function loginCookie(){const exp=Math.floor(Date.now()/1000)+ttl;return COOKIE+"="+exp+"."+signature(exp)+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age="+ttl;}
export function logoutCookie(){return COOKIE+"=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0";}
export function sameOrigin(req){const origin=req.headers.origin; if(!origin)return true;try{return new URL(origin).protocol==="https:"&&new URL(origin).host===req.headers.host;}catch{return false;}}
export function body(req){try{return typeof req.body==="string"?JSON.parse(req.body):req.body||{};}catch{return null;}}
export function json(res,status,data){res.setHeader("Cache-Control","no-store, private");res.setHeader("X-Content-Type-Options","nosniff");return res.status(status).json(data);}
