# Before You Eat · Know before you bite

**Your watch knows what you burn. Your glasses should know what you eat.**

A private, single-user hackathon MVP for Even Realities G2 + R1. Snap a meal/label/menu using the phone camera, speak through G2, review estimated nutrients, confirm a meal and consult the diary at the point of decision. The shared web UI has a phone-friendly dashboard and a G2 text preview.

## What is included

- Cloudflare Worker (JavaScript ES modules), D1 SQL migration, OpenAI vision/text structured responses and audio transcription.
- Even Hub SDK 0.0.14 adapter, app manifest, Vite web frontend and G2 display menu.
- Phone camera / album, G2 microphone push-to-talk, review, portion scaling, voice corrections, explicit save, idempotent meal writes.
- Food/label analysis, context-aware menu advice, conversational follow-up, recent-meal recall, six visible nutrition metrics (nine retained in the data schema), chronological date-filtered history, seven-day summary, preferences, JSON export and deletion.
- Private access token, per-instance daily AI-call ceiling, request size limits, output validation, missing-value handling, no raw image/audio retention in this app.
- GitHub Actions for build and Cloudflare deploy, including EHPK packaging from a supplied Worker URL.

## Status and limitations

Source implementation, not an already deployed service or tested EHPK. The authoring sandbox could not reach npm or external services. The seven Node tests pass using SQLite as a D1 test double and mocked AI requests; real SDK installation, Vite build, Wrangler runtime, OpenAI credentials, iPhone permissions and G2/R1 event/render timing still need verification. The actual G2 device is the acceptance gate. Dependency versions are initial selections and may require adjustment after npm installation; commit a package lock after the first successful build. Apple Health, real-time camera streaming, native barcode databases and push notifications are not included. The G2 has no camera; photo capture opens the phone camera. Nutrition values are approximate unless read from a clear label, and even label extraction may be wrong. Sugar means total sugar; added sugar remains unknown when absent. This is a general adult wellness prototype, not medical advice, and not suitable for clinical decisions or public multi-user deployment. The 1000-row export and 500-row daily-query limits are MVP constraints. Confirm hackathon track eligibility and approved integrations before submission.

## Fastest path with only an iPhone

Use GitHub Codespaces (or a cloud IDE / Devin connected to a new repository). No Mac is needed for this web-based MVP. GitHub and Cloudflare account access are required. Safari can use desktop website mode if the IDE is difficult to use on mobile.

1. Download `bitewise-source.zip`, open it in Files and unzip. Create a new private GitHub repository named `bitewise-g2` (with a README if you need a starting branch). Open **Code > Codespaces > Create codespace** on that repository. Upload the ZIP to the codespace using the file explorer's Upload option, then unzip in its terminal. Copy the contents of the `bitewise` directory, including `.github` and `.gitignore`, into the repository root, without committing the ZIP itself. Alternatively ask Devin to import the extracted files. The repo root must contain `package.json`, `wrangler.jsonc`, and `app.json`.
2. In Cloudflare Dashboard, enable Workers & Pages, create a D1 database named `bitewise` (Workers & Pages > D1), copy its database UUID and account ID. Replace `REPLACE_WITH_D1_DATABASE_ID` in `wrangler.jsonc` with the actual UUID. If deploying via terminal instead, `npx wrangler d1 create bitewise` creates it.
3. Obtain an OpenAI project API key with billing enabled. ChatGPT Plus is not an API subscription. Generate a long random private app token in the codespace: `openssl rand -hex 32`. Keep both credentials private. Set an OpenAI project budget / usage alerts too; app quota counts calls, not dollars.
4. In GitHub repository Settings > Secrets and variables > Actions, add `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `OPENAI_API_KEY`, `APP_TOKEN`. Create a scoped Cloudflare API token with Workers Scripts Edit and D1 Edit for your account; include additional account permissions only if deployment specifically requests them. Never commit secrets, and never use your OpenAI key as the client access token.
5. Commit and push code (including the database ID, which is a resource identifier, not a secret). On GitHub Actions, run **Deploy Cloudflare Worker**. Read the deployment output or Cloudflare dashboard to obtain the HTTPS `workers.dev` URL. On first deployment the workflow sets the two Worker secrets after code deployment; until then the API is fail-closed. A failed workflow can be rerun after fixing its configuration.
6. Open the Worker URL in Safari. Enter your private APP_TOKEN (URL can be blank on the hosted web app). Test text: `I had one cup of coffee with milk and two teaspoons of sugar`. Confirm the proposed meal and inspect Today's nutrition and History. Next upload a label photo and a restaurant menu. Ensure the label values and units make sense before logging.
7. In GitHub Actions run **Build Before You Eat** manually. Supply your bare HTTPS Worker origin, e.g. `https://bitewise.YOUR-SUBDOMAIN.workers.dev` (no path). The script patches the Even Hub network whitelist and builds the app against the configured origin. Download the `bitewise-build` artifact, unzip, and locate `bitewise.ehpk`. The EHPK is built by the workflow, not included in this source archive.
8. Sign in to [Even Hub developer portal](https://evenhub.evenrealities.com/) using the same account as your phone app. Create a private app / upload the EHPK under package ID `com.bitewise.nutrition` (change to your own unique reverse-domain ID if required before packaging). Install the private build via the Even Realities app (Me > Apps > Private builds, or the current equivalent). Enter the same private token in the app's phone UI; the Worker origin is prefilled. Grant camera/album/microphone permissions when asked. Test on G2 and R1.

**Alternative terminal deployment** from Codespaces or any Node 22 environment:

```sh
npm install
npm test
npx wrangler login
npx wrangler d1 create bitewise   # only if not already created
# Replace database_id in wrangler.jsonc with the actual UUID
npm run db:remote
npm run deploy
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put APP_TOKEN
# Set to the real URL printed by deploy:
VITE_API_URL=https://bitewise.YOUR-SUBDOMAIN.workers.dev npm run pack
```

For a local Worker, create `.dev.vars` (gitignored) with `OPENAI_API_KEY=...` and `APP_TOKEN=...` and use a valid D1 UUID in config; `npm run db:local`, then `npm run worker:dev`. Open localhost:8787. `npm run dev` proxies API calls to localhost:8787. Cloudflare Workers static assets host the same frontend; no separate Pages project is required.

## How to operate on G2

- Scroll/swipe up and down to move the highlighted menu selection; tap to activate. Double tap returns home or discards an unsaved draft. Verify event delivery and whether native text scrolling intercepts swipes on your firmware; use the phone controls as fallback. The UI uses a single event-capturing text container and serial redraws.
- Choose **Speak / log food**, speak naturally and tap again to stop; auto stop at 25 seconds. The G2 microphone provides 16 kHz mono PCM, wrapped as WAV and sent for transcription. No always-on recording.
- Choose **Scan food photo** or **Scan restaurant menu** to open the phone camera. Complete capture on the phone. The scan never automatically logs a meal.
- In review choose **Confirm & log**, **Half portion**, **Correct by voice**, or **Discard**. Correction is analyzed as a draft, not written until confirm.
- **Today’s nutrition** shows totals; **Food diary** shows confirmed entries in reverse chronological order. The phone dashboard can browse any date, export, change goals, and delete.

## G2 acceptance checklist / demo run

1. Pair G2 and R1, launch private app, connect via Worker token; ensure the screen appears without a second startup call.
2. Speak a meal; stop; confirm. Verify a single stored entry, correct local date and time, and daily totals. Repeat tap during write; no duplicates.
3. Photo a packaged drink's visible nutrition label. Test per-100g and per-serving conversion. Correct portion to half and confirm.
4. Photograph a plated meal; inspect estimate notes; correct `I ate only one roti, remove rice`; verify totals recompute. Discard a second scan; history must remain unchanged.
5. Scan an actual menu, choose follow-up `vegetarian only`; advice must use menu options and known intake, never log without confirmation. Verify earlier confirmed meals are still present after restarting app.
6. Try no network, camera cancellation, microphone denied, wrong token, oversized file, AI error, quota reached, app background mid-recording. Ensure no unintended saved meal.
7. Verify 576×288 G2 legibility and actual swipe/tap behavior; if needed use smaller text screens or a dedicated list container. Measure phone interactions and scan-to-result latency rather than claiming unmeasured speed.
8. For a judging account, create a separate Cloudflare Worker and D1 with synthetic demo data and a separate token. Never share your real personal diary or OpenAI key. If the organizer needs multiple testers, create a separate instance per tester or implement proper multi-user auth.

## Architecture

```
G2/R1 gestures + G2 mic  <--> Even Hub WebView (Vite frontend)
Phone camera / album    <-->          |
Safari web dashboard    <-->          | HTTPS, private app token
                                     v
                              Cloudflare Worker
                             /                 \
              D1 meals/settings/usage       OpenAI API
                                       vision + text + ASR
```

The Worker is the only place that holds the OpenAI key. The client stores a private instance token locally (including in Even SDK storage). This is intentionally simple single-user authentication, not a secure multi-tenant identity system. CORS reflects allowed origins; initial `ALLOWED_ORIGINS=*` permits opaque packaged WebView origins with bearer-token authorization, not cookie auth. Restrict it after testing the actual origin, rotate the token if exposed, and don't share it or use the prototype for sensitive medical data. Raw images/audio are only transiently handled by the app; OpenAI processing and retention are subject to its API data policies. Delete removes active D1 diary/settings; backups or Cloudflare Time Travel may retain historical versions for their configured retention period.

## API contract

All routes except health require `Authorization: Bearer <APP_TOKEN>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/analyze` | `{text,image?,mode,day,pending?}` -> structured meal/advice/clarify |
| POST | `/api/transcribe` | `{audio: data:audio/wav;base64,...}` -> `{text}` |
| POST | `/api/meals` | Confirm `{id,consumedAt,localDay,items}`; idempotent by ID |
| GET | `/api/meals?day=YYYY-MM-DD` | Confirmed meals and totals |
| GET | `/api/meals` | Recent export (max 1000) |
| DELETE | `/api/meals/:id` | Delete entry |
| GET/PUT | `/api/settings` | Optional goals and preferences |
| DELETE | `/api/data` | Delete meals and settings |

## Sources and next milestones

Official docs: https://hub.evenrealities.com/docs ; https://hub.evenrealities.com/docs/build/networking ; https://hub.evenrealities.com/docs/cli/builds ; https://developers.cloudflare.com/d1/get-started/ ; https://platform.openai.com/docs/overview .

After the hackathon: native HealthKit companion or user-run Apple Shortcut with consent; proper multi-user auth and per-user data access; opt-in food database lookup; independent nutrient validation; item-by-item edit UI; finer-grained nutrition uncertainty and audit trail; better weekly/monthly trends; explicit retention controls. Do not add external integrations until hackathon eligibility is confirmed.

### v0.5.4 display
The home, meal preview, diary and daily goal editor prioritize calories, total sugar, protein, fibre, carbs and total fat. Added sugar, saturated fat and sodium remain in the stored nutrition records and JSON export for compatibility but are not dashboard metrics or active AI goals. The G2 uses a shared 2 × 3 grid with larger typography and bars; the existing ring input and image transport are unchanged.

### v0.6.0: Ask Before You Eat
The default G2 action is now **Ask / Log**. Tap, speak, and tap again to finish. Ask a question about today's logged intake, compare two foods (e.g. “Rice or two rotis?”), preview a possible meal, or describe something you consumed. A comparison shows estimated calories, total sugar and protein for each option plus the projected daily totals. Choose Preview 1 or Preview 2 to see the full six-nutrient impact. Only **Log meal** writes to the diary. Use Ask to follow up; Home clears the short conversation. The assistant uses the current logged diary, optional nutrition goals and recent meals; estimates and advice are not medical guidance. The phone remains optional for voice workflows while the Even Hub app is open and connected.

Upgrade: deploy the Worker first (comparison response schema changed), then build and upload the new EHPK. No D1 migration or secret changes are required. Test voice questions, comparison, preview, discard and confirm on physical G2 before publishing.

### v0.6.1: Simplified display

Removed goal marker lines and redundant home subtitle; daily goal values and striped proposed intake remain visible. Renamed the menu action to Scan Menu.

### v0.6.2: Direct food diary

The fourth home action opens Food Diary directly, resets to today and refreshes the diary. The More submenu and manual Refresh today action have been removed. Existing refresh after meal logging and on return to the foreground remains.

### v0.6.3: Single-line home header
The home header combines the app name, Today, logged meal count and logged calorie total on one line, with no separate summary line or clock. The six nutrients keep their order and columns, with more vertical space on the home screen. The meal preview, action bar and SDK container geometry are unchanged.

### v0.7.0: Quick Glance and Make It Fit

- Meal analyses and selected comparison candidates open a graphical decision card. It shows the estimated meal, relevant budget impacts, and an explicit Not logged state. Details opens the existing six-nutrient preview.
- The decision is calculated from logged intake and configured goals; unknown values are not treated as zero. It describes budget alignment, not medical safety or permission to eat.
- Make It Fit asks the Worker for one practical, preference-aware modification. The full proposed alternative and original remain separate. Switch with Original / Suggestion, open Details, or confirm only the currently selected meal. No diary write occurs until Log meal.
- Nutrition advice and menu suggestions use the shared graphical status-icon and action-bar style. No new database migration or external service is required.
- Deploy the Worker before packaging and installing the new EHPK. The phone's glasses preview displays its bundled version to help identify stale builds. Existing native event capture and grayscale transport remain unchanged.
- Local tests use mocked AI and SDK rendering; verify on physical G2 before submission.

## v0.8.0: Before You Eat Connect (optional Telegram coaching)

This is still a private single-user instance, not a multi-client clinical service. Telegram messages are not end-to-end encrypted. Only share with trusted, verified recipients. Do not use for urgent medical issues. The app does not verify professional credentials.

1. In Telegram, contact the official @BotFather and use `/newbot` to create a separate bot. Keep its token private. In GitHub repository Actions secrets, add `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` (generate an independent random hex value, e.g. `openssl rand -hex 32`). Do not commit either value. The updated deployment workflow migrates D1 and installs both Worker secrets. If Telegram is not configured, ordinary nutrition features still work.
2. Deploy Worker, then open the phone web app on your Worker URL. Open **Connect**, then **Register bot webhook**. This uses the authenticated Worker to call Telegram, without exposing the bot token to the frontend. Configure it from the actual Worker URL, not a local development origin.
3. Create separate private pairing links for yourself and your nutritionist. Each recipient opens their link and taps Start within 15 minutes. Refresh connection and verify the displayed Telegram identity independently before approving. Approval alone does not enable automatic sharing.
4. Choose off, per meal, daily or weekly (Sunday) in Connect, select the verified recipients, local time and IANA timezone (e.g. `Asia/Kolkata`). Confirm consent and save. Cron runs every 15 minutes UTC and evaluates the chosen local timezone. Reports include six metrics and up to 20 chronological entries (totals include all selected meals). Weekly reports show seven-day totals, not daily goals. Reports show estimates and partial data, not clinical assessment. No automatic AI-generated observations in this release.
5. Use Ask / Log on G2: “Send today's report to my nutritionist”, “Share my latest meal with my nutritionist”, “What did my nutritionist say?”, “Tell my nutritionist I'm travelling tomorrow”, or “Stop sharing my reports”. For named meals, the app asks you to clarify rather than silently selecting the wrong meal. Review all pages of the draft and choose Send; nothing is sent by AI without confirmation. The phone Connect tab can also preview and send. The recipient can send plain text to the bot, which stores it as coach feedback. Read it on G2, reply by voice, or select Use advice to explicitly allow that message into future AI suggestions, including Make It Fit. Revoke removes it from future AI context.
6. Inspect recent delivery status in Connect. A sent status means Telegram accepted the message, not that a human read it. Uncertain means delivery could not be verified; no automatic resend (avoids duplicate messages). Reports run on the next eligible cron tick, not an exact-time SLA. A confirmed meal remains saved even if a Telegram delivery fails. Disable automatic sharing, disconnect individual recipients, or have a recipient send `/stop` to revoke pairing. Already sent Telegram messages cannot be recalled by this app. Disconnect clears that recipient's locally stored feedback and outbox; Delete all diary data also clears Connect data. Existing Telegram data may remain outside the Worker.

Do not make a live demo bot token or app access token public. Test with a second Telegram account and synthetic meals before sharing real information. No continuous listening, no background G2 notifications, and no claim that recipients are licensed nutritionists. Cloudflare/Telegram APIs must be tested on the deployed instance; the local tests mock both Telegram and AI calls.

## v0.8.1: Suggested daily goals

Settings → Nutrition plan offers a general 2,000 kcal FDA label reference, two personalized adult maintenance templates and custom / nutritionist goals. Personal estimates use the 2023 DRI adult energy equations as published by Health Canada (age, height, weight, sex-specific equation and typical activity), rounded to 50 kcal. Balanced allocates 50% carbohydrate, 20% protein, 30% fat; protein emphasis uses 45%, 25%, 30%. These are app-selected examples within adult DRI macronutrient ranges, not individually prescribed amounts. Fibre uses 14 g/1,000 kcal with a 25 g minimum (WHO general adult guidance). Total sugar is intentionally left unset because no universal total-sugar daily value exists. Free/added sugar recommendations are not interchangeable with total sugar.

Only adults for whom a general wellness plan is appropriate should use presets. For pregnancy, breastfeeding, medical conditions, eating disorder history or a clinician-directed diet, use clinician-provided custom goals. Values are planning amounts, not physiological ceilings or a calorie deficit. Fill suggested goals, review or edit, then explicitly save. Existing saved goals and food history are unchanged until saving. Profile inputs are transient browser-only data, not sent to the Worker or Telegram. Existing preference and focus text are preserved. Sources are linked in Settings.
