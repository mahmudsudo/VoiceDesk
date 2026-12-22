# VoiceDesk

A configurable phone-based AI receptionist built on Twilio Programmable Voice. It answers inbound calls, gathers caller intent, routes requests, and records call outcomes.

## Status

Early prototype scaffold. A public HTTPS deployment and Twilio credentials/phone number are required for live calls.

## Run

```bash
npm install
cp .env.example .env
npm start
```

Configure the Twilio phone number's Voice webhook as `POST https://YOUR_HOST/voice`. Configure the status callback as `POST https://YOUR_HOST/voice/status`.

Set `TWILIO_AUTH_TOKEN` to validate signed Twilio requests. Never expose account credentials in frontend code or commit `.env`.

## License

MIT