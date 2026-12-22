# Twilio setup

1. Deploy VoiceDesk to a public HTTPS host.
2. Set `PUBLIC_BASE_URL` to the exact externally visible origin, with no trailing slash (for example `https://voicedesk.example.com`).
3. Set `TWILIO_AUTH_TOKEN` to the Auth Token from the Twilio Console. Keep it server-side.
4. In the Twilio phone-number configuration, set the incoming Voice webhook to `POST https://YOUR_HOST/voice`.
5. Set the call status callback to `POST https://YOUR_HOST/voice/status` if your Twilio configuration supports it.
6. Call the number and speak after the greeting.

The current first version uses Twilio speech recognition and a configurable acknowledgement, not a generative AI model. It is a voice-intake prototype. Add a vetted model, consent notice, retention policy, escalation rules, and emergency-call handling before real customer use.

For local development without a Twilio signature, leave `TWILIO_AUTH_TOKEN` empty and use `NODE_ENV=development`. Production must set both the token and exact public base URL. The in-memory call log resets on restart; connect a database before production.