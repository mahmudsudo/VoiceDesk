# VoiceDesk

VoiceDesk is a real-time phone receptionist built with **Twilio Conversation Relay** and the OpenAI Responses API.

## What it does

- Connects an inbound Twilio call to Conversation Relay over a secure WebSocket
- Uses Twilio for live speech recognition, turn detection, interruption handling, and speech synthesis
- Sends caller turns to an OpenAI model and returns spoken text responses
- Keeps short per-call conversational context, including after Conversation Relay reconnects
- Validates Twilio HTTP webhooks and WebSocket handshakes using the Twilio Node SDK

## Run

```bash
npm install
cp .env.example .env
npm start
```

Deploy to a public HTTPS/WSS host and configure `PUBLIC_BASE_URL`, `PUBLIC_WS_URL`, `TWILIO_AUTH_TOKEN`, and `OPENAI_API_KEY`. Set the Twilio number's Voice webhook to `POST https://YOUR_HOST/voice`.

See [docs/SETUP.md](docs/SETUP.md) for Twilio Console setup and testing.

## Limitations

This is a receptionist prototype, not a production booking or dispatch system. It cannot actually create appointments, transfer calls, access a CRM, or execute payments. The call log is in memory. Add consent/notice, encrypted persistent storage, retention controls, human escalation, and operational monitoring before production.

## License

MIT