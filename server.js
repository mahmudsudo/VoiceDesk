import http from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";
const port=Number(process.env.PORT||3000), token=process.env.TWILIO_AUTH_TOKEN||"", base=process.env.PUBLIC_BASE_URL||"";
const calls=[];
const escapeXml=s=>String(s).replace(/[<>&'"]/g,c=>({"<":"&lt;",">":"&gt;","&":"&amp;","'":"&apos;",'"':"&quot;"}[c]));
const xml=(res,body,status=200)=>{res.writeHead(status,{"content-type":"text/xml; charset=utf-8","cache-control":"no-store"});res.end('<?xml version="1.0" encoding="UTF-8"?><Response>'+body+"</Response>");};
async function read(req){let s="";for await(const c of req)s+=c;return new URLSearchParams(s);}
function validTwilio(req,params){
 if(!token)return process.env.NODE_ENV!=="production";
 const signature=req.headers["x-twilio-signature"]; if(!signature||!base)return false;
 const url=base+req.url; const data=[...params.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([k,v])=>k+v).join("");
 const expected=createHmac("sha1",token).update(url+data).digest("base64");
 const a=Buffer.from(signature),b=Buffer.from(expected);return a.length===b.length&&timingSafeEqual(a,b);
}
const prompt=process.env.GREETING||"Hello, you've reached VoiceDesk. I can help with appointments, support, or a message. Briefly tell me what you need after the tone.";
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,"http://localhost");
 if(req.method==="GET"&&u.pathname==="/health"){res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({ok:true,service:"voicedesk",twilioConfigured:!!token,publicBaseConfigured:!!base}));}
 if(req.method==="GET"&&u.pathname==="/") {res.writeHead(200,{"content-type":"text/html"});return res.end('<h1>VoiceDesk</h1><p>Twilio voice agent webhook is ready.</p><p>Configure your Twilio number to POST /voice.</p>');}
 if(req.method==="POST"&&u.pathname==="/voice"){
  const p=await read(req);if(!validTwilio(req,p))return xml(res,"<Say>Request validation failed.</Say>",403);
  const action=p.get("action"),speech=p.get("SpeechResult")||"",callSid=p.get("CallSid")||"unknown",from=p.get("From")||"";
  if(action==="capture"||speech){calls.unshift({callSid,from,intent:speech,at:new Date().toISOString()});const reply=process.env.FALLBACK_REPLY||"Thank you. I've recorded your request for the team. Someone will follow up shortly.";return xml(res,"<Say>"+escapeXml(reply)+"</Say><Hangup/>");}
  const callback=base? ' action="'+escapeXml(base+"/voice?action=capture")+'"': ' action="/voice?action=capture"';
  return xml(res,'<Gather input="speech" speechTimeout="auto" language="en-US"'+callback+' method="POST"><Say>'+escapeXml(prompt)+'</Say></Gather><Say>I did not hear a response. Please call again.</Say><Hangup/>');
 }
 if(req.method==="POST"&&u.pathname==="/voice/status"){const p=await read(req);if(!validTwilio(req,p))return xml(res,"",403);calls.unshift({callSid:p.get("CallSid"),status:p.get("CallStatus"),duration:p.get("CallDuration"),at:new Date().toISOString()});return xml(res,"");}
 if(req.method==="GET"&&u.pathname==="/api/calls"){if(!process.env.DASHBOARD_TOKEN||req.headers.authorization!=="Bearer "+process.env.DASHBOARD_TOKEN){res.writeHead(401);return res.end(JSON.stringify({error:"unauthorized"}));}res.writeHead(200,{"content-type":"application/json"});return res.end(JSON.stringify({calls:calls.slice(0,100)}));}
 res.writeHead(404,{"content-type":"application/json"});res.end(JSON.stringify({error:"not found"}));
});
server.listen(port,"0.0.0.0",()=>console.log("VoiceDesk listening on",port));
