# VoiceDesk

VoiceDesk is a phone-based AI receptionist prototype using Twilio Programmable Voice, Twilio speech recognition, and the OpenAI Responses API.

## Features

- Twilio inbound voice webhook returning TwiML
- Speech capture through Twilio `<Gather input="speech">`
- Optional concise AI replies through OpenAI Responses API
- Twilio SDK signature validation when `TWILIO_AUTH_TOKEN` is configured
- Configurable greeting and fallback response
- Health endpoint reports whether Twilio and AI credentials are configured

## Run

```bash
npm install
cp .env.example .env
npm start
```

Deploy to a public HTTPS URL and set `PUBLIC_BASE_URL`, `TWILIO_AUTH_TOKEN`, and optionally `OPENAI_API_KEY`. Set the Twilio number's Voice webhook to `POST https://YOUR_HOST/voice`.

See [docs/SETUP.md](docs/SETUP.md) for the full checklist.

## Safety and limitations

This prototype captures a caller's spoken request and returns a spoken response. It does not make outbound calls, book appointments, access a CRM, or transfer calls. It must not be used for emergency dispatch. Add explicit caller notice/consent, persistent encrypted storage, retention controls, human escalation, and operational monitoring before production.

## License

MIT