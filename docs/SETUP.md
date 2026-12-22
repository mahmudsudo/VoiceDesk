# Twilio + AI setup

1. Deploy VoiceDesk to a public HTTPS host.
2. Set `PUBLIC_BASE_URL` to the exact externally visible origin, with no trailing slash (for example `https://voicedesk.example.com`).
3. Set `TWILIO_AUTH_TOKEN` to the Auth Token from the Twilio Console. Keep it server-side.
4. Optionally set `OPENAI_API_KEY` and `OPENAI_MODEL` to enable concise AI-generated spoken responses. Without this key, VoiceDesk uses the configured fallback acknowledgement.
5. In the Twilio phone-number configuration, set the incoming Voice webhook to `POST https://YOUR_HOST/voice`.
6. Set the call status callback to `POST https://YOUR_HOST/voice/status` if your Twilio configuration supports it.
7. Call the number and speak after the greeting.

Twilio uses a signed webhook and receives TwiML in response. Production must set both `TWILIO_AUTH_TOKEN` and the exact public base URL. The app validates the request signature before processing caller input.

The AI receptionist is intentionally limited: it can acknowledge and clarify, but it must not claim to book, transfer, refund, or perform actions that have not occurred. It does not make outbound calls or execute CRM actions. Do not use for emergency dispatch. Add caller consent, retention controls, escalation rules, and a persistent encrypted call store before production.

For local development without a Twilio signature, leave `TWILIO_AUTH_TOKEN` empty and use `NODE_ENV=development`. The in-memory call log resets on restart. Protect `/api/calls` with a strong `DASHBOARD_TOKEN` before exposing it.