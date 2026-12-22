import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import twilio from "twilio";

const port = Number(process.env.PORT || 3000);
const token = process.env.TWILIO_AUTH_TOKEN || "";
const base = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");
const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const calls = [];
const conversations = new Map();

const escapeXml = value => String(value).replace(/[<>&'"]/g, c => ({
  "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;"
}[c]));
const xml = (res, body, status = 200) => {
  res.writeHead(status, { "content-type": "text/xml; charset=utf-8", "cache-control": "no-store" });
  res.end('<?xml version="1.0" encoding="UTF-8"?><Response>' + body + "</Response>");
};
async function readForm(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 32768) throw new Error("request too large");
  }
  return new URLSearchParams(raw);
}
function validTwilioRequest(req, params) {
  if (!token) return process.env.NODE_ENV !== "production";
  const signature = req.headers["x-twilio-signature"];
  if (!signature || !base) return false;
  return twilio.validateRequest(token, signature, base + req.url, Object.fromEntries(params.entries()));
}
async function answerWithAI(callSid, utterance) {
  if (!process.env.OPENAI_API_KEY) {
    return process.env.FALLBACK_REPLY || "Thank you. I've recorded your request for the team. Someone will follow up shortly.";
  }
  const history = conversations.get(callSid) || [];
  history.push("Caller: " + utterance);
  const transcript = history.slice(-12).join("\n").slice(-5000);
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      authorization: "Bearer " + process.env.OPENAI_API_KEY,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-5-mini",
      instructions: "You are VoiceDesk, a concise and professional AI phone receptionist. Respond naturally in one or two short spoken sentences. Ask one clarifying question if needed. Do not claim to book, transfer, refund, or perform actions that have not actually happened. Never ask for passwords, payment card details, or authentication codes. For emergencies, tell the caller to contact local emergency services directly. Be transparent that you are an AI assistant if asked.",
      input: "Conversation so far:\n" + transcript,
      max_output_tokens: 140
    }),
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("AI response provider HTTP " + response.status);
  const payload = await response.json();
  const answer = (payload.output_text || payload.output?.flatMap(item => item.content || []).map(item => item.text || "").filter(Boolean).join(" ") || "I’m sorry, I could not process that. Please leave a message and our team will follow up.").slice(0, 900);
  history.push("Receptionist: " + answer);
  conversations.set(callSid, history.slice(-12));
  return answer;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({
      ok: true, service: "voicedesk",
      twilioConfigured: !!token,
      aiConfigured: !!process.env.OPENAI_API_KEY,
      publicBaseConfigured: !!base
    }));
  }
  if (req.method === "GET" && ["/", "/index.html", "/style.css"].includes(url.pathname)) {
    try {
      const file = path.join(publicDir, url.pathname === "/" ? "index.html" : url.pathname.slice(1));
      const data = await readFile(file);
      res.writeHead(200, { "content-type": file.endsWith(".css") ? "text/css" : "text/html" });
      return res.end(data);
    } catch {
      res.writeHead(404);
      return res.end("not found");
    }
  }
  if (req.method === "POST" && url.pathname === "/voice") {
    const params = await readForm(req);
    if (!validTwilioRequest(req, params)) return xml(res, "<Say>Request validation failed.</Say>", 403);
    const action = params.get("action");
    const speech = params.get("SpeechResult") || "";
    const callSid = params.get("CallSid") || "unknown";
    const from = params.get("From") || "";
    if (action === "capture" || speech) {
      calls.unshift({ callSid, from, intent: speech, at: new Date().toISOString() });
      if (calls.length > 1000) calls.length = 1000;
      let reply;
      try {
        reply = await answerWithAI(callSid, speech || "The caller did not provide speech.");
      } catch (error) {
        console.error("AI reply failed:", error.message);
        reply = process.env.FALLBACK_REPLY || "Thank you. I've recorded your request for the team. Someone will follow up shortly.";
      }
      const callback = (base || "") + "/voice?action=capture";
      return xml(res, '<Gather input="speech" speechTimeout="auto" language="en-US" action="' +
        escapeXml(callback) + '" method="POST"><Say>' +
        escapeXml(reply + " Is there anything else I can help with?") +
        '</Say></Gather><Say>Thank you for calling. Goodbye.</Say><Hangup/>');
    }
    const callback = (base || "") + "/voice?action=capture";
    return xml(res, '<Gather input="speech" speechTimeout="auto" language="en-US" action="' +
      escapeXml(callback) + '" method="POST"><Say>' +
      escapeXml(process.env.GREETING || "Hello, you've reached VoiceDesk. This call may be processed by an AI assistant. Briefly tell me what you need.") +
      '</Say></Gather><Say>I did not hear a response. Please call again.</Say><Hangup/>');
  }
  if (req.method === "POST" && url.pathname === "/voice/status") {
    const params = await readForm(req);
    if (!validTwilioRequest(req, params)) return xml(res, "", 403);
    calls.unshift({
      callSid: params.get("CallSid"),
      status: params.get("CallStatus"),
      duration: params.get("CallDuration"),
      at: new Date().toISOString()
    });
    if (calls.length > 1000) calls.length = 1000;
    if (["completed", "busy", "failed", "no-answer", "canceled"].includes(params.get("CallStatus"))) conversations.delete(params.get("CallSid"));
    res.writeHead(204);
    return res.end();
  }
  if (req.method === "GET" && url.pathname === "/api/calls") {
    if (!process.env.DASHBOARD_TOKEN || req.headers.authorization !== "Bearer " + process.env.DASHBOARD_TOKEN) {
      res.writeHead(401, { "content-type": "application/json" });
      return res.end(JSON.stringify({ error: "unauthorized" }));
    }
    res.writeHead(200, { "content-type": "application/json" });
    return res.end(JSON.stringify({ calls: calls.slice(0, 100) }));
  }
  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not found" }));
});
server.listen(port, "0.0.0.0", () => console.log("VoiceDesk listening on", port));
