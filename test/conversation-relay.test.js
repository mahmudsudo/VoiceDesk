import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
test("VoiceDesk uses Conversation Relay over an authenticated WebSocket",async()=>{
 const source=await fs.readFile(new URL("../server.js",import.meta.url),"utf8");
 assert.match(source,/new WebSocketServer/);
 assert.match(source,/<ConversationRelay/);
 assert.match(source,/validateRequest/);
 assert.match(source,/type:"text"/);
 assert.match(source,/applicationReconnect="true"/);
});
