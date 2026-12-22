# Twilio Conversation Relay + AI setup

VoiceDesk uses **Twilio Conversation Relay** for real-time speech recognition, turn detection, WebSocket transport, and text-to-speech. The OpenAI Responses API supplies the receptionist's reasoning and replies.

## 1. Deploy

Deploy to a public HTTPS host that supports WebSocket upgrades. Set:

- `PUBLIC_BASE_URL=https://YOUR_HOST`
- `PUBLIC_WS_URL=wss://YOUR_HOST/ws`
- `TWILIO_AUTH_TOKEN` from the Twilio Console
- `OPENAI_API_KEY` and optionally `OPENAI_MODEL`

The HTTP and WebSocket URLs must point to the same deployed service. Never commit secrets.

## 2. Enable Conversation Relay

In the Twilio Console, enable the Predictive and Generative AI/ML Features Addendum for Voice. Create or select a TwiML App and set its Voice URL to:

`POST https://YOUR_HOST/voice`

Assign that TwiML App to the phone number you will use for testing. The `/voice` endpoint returns `<Connect><ConversationRelay>` TwiML; Conversation Relay connects to `wss://YOUR_HOST/ws`.

## 3. Test a real call

Dial the Twilio number. VoiceDesk greets the caller, receives real-time `prompt` messages from Conversation Relay, sends the caller's turn to the OpenAI Responses API, and returns `text` tokens for Twilio to speak. It preserves a short conversation context and supports caller interruptions and Conversation Relay reconnection.

## Security and limitations

Twilio HTTP webhooks and WebSocket handshakes are signature-validated with the Twilio Node SDK when `TWILIO_AUTH_TOKEN` is set. Production mode refuses unsigned requests. Keep `PUBLIC_BASE_URL` and `PUBLIC_WS_URL` exact, including the correct host and path.

The agent can answer and clarify, but it must not claim to book, transfer, refund, or perform actions that have not actually happened. It does not connect to a CRM or schedule system. It must not be used for emergency dispatch. The call log is in memory and resets on restart; add encrypted persistence, caller notice/consent, retention controls, human escalation, and monitoring before production.

For local development without Twilio, leave `TWILIO_AUTH_TOKEN` empty and use `NODE_ENV=development`. A public HTTPS/WSS deployment, Twilio account/phone number, and API keys are required for a real call.