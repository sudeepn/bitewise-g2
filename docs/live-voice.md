# Live Ask / Log (v0.8.2, experimental)

The G2 microphone streams PCM during an explicitly started Ask / Log session. The Worker authenticates the session using the existing app access token and forwards the audio to OpenAI's Realtime transcription endpoint, resampling 16 kHz mono PCM to 24 kHz. No OpenAI key is sent to the client, and no audio or transcript is persisted by the relay. OpenAI provider data handling remains subject to your API account settings.

The transcript updates while speaking, with a microphone level indicator and scrolling text. Tap once to finish and analyze; double tap to cancel. The maximum recording remains 25 seconds. Only the final transcript can enter the normal analysis or Telegram command flow. Nothing is logged or sent to Telegram merely because it appears in the transcript. Existing meal/message confirmation is unchanged.

## Upgrade

1. Deploy the v0.8.2 Worker using the existing deployment workflow and verify `/api/health` reports `0.8.2`.
2. Run the manual build workflow with the same HTTPS Worker origin. Packaging automatically adds its corresponding `wss://` origin to the Even Hub network allowlist. Upload the new EHPK to Even Hub.
3. Live transcription is enabled by default. In the phone app, Settings → Voice & glasses display → Disable live transcription restores recording-only mode. No new database, migration or secret is required. The existing OpenAI key must have access to Realtime transcription (`gpt-live-transcribe`). The Worker can disable the relay using `LIVE_TRANSCRIBE=off`, or select a compatible transcription model using `LIVE_TRANSCRIBE_MODEL` (the default is `gpt-live-transcribe`; other models may not provide text until commit).

If the network, provider, or model does not support the live session, the original local in-memory recording is sent to `/api/transcribe` after the user finishes. Partial text is never passed to analysis as a final result. A live session counts toward the existing daily AI quota; fallback transcription may incur an additional API request and cost. No continuously active microphone outside the explicit recording session.

## Verify on physical G2

- Say “I'm thinking of having butter chicken, two naan and a Coke.” Pause and keep speaking. Check text appears before tapping to finish, and the result retains all words.
- Say “Compare laksa and chicken rice.” Confirm comparison screen opens.
- Try a Telegram voice command with a paired test recipient. Confirm that no message is sent until the existing confirmation screen is used.
- Double tap during speech; verify microphone capture stops and no analysis or external message occurs.
- Disable live mode or test with a Worker that lacks the endpoint; confirm the original recording-based flow works. Re-enable it and test under representative background noise.

Automated tests use simulated WebSocket events and mock canvas calls. Actual OpenAI streaming, Cloudflare deployment, SDK permission enforcement and hardware rendering require testing. The app's existing README and screenshot assets are deliberately untouched so this patch can be applied before or after the separate documentation polish patch.

References: [OpenAI realtime transcription](https://developers.openai.com/api/docs/guides/realtime-transcription), [Cloudflare WebSockets](https://developers.cloudflare.com/workers/runtime-apis/websockets/), [Even Hub ASR template](https://github.com/even-realities/evenhub-templates/tree/main/asr).
