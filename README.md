<div align="center">
  <img src="docs/icon.png" width="48" height="48" alt="Before You Eat icon" />
  <h1>Before You Eat</h1>
  <p><strong>Know before you bite.</strong></p>
  <p>Voice-first nutrition decision intelligence for Even G2 + R1</p>
  <p><strong>Even G2 · OpenAI · Cloudflare Workers + D1 · Telegram</strong></p>
  <p>Hackathon prototype · v0.8.1</p>
</div>

> Your watch tracks what you burn. Your phone tracks what you've eaten. Your glasses help you decide what to eat next.

Before You Eat is a personalized nutrition companion that brings AI and human coaching into the moment of food choice. Instead of opening a phone app to search for food and interpret nutritional information, speak naturally, glance at the impact of a possible meal, explore a practical alternative and confirm what you actually eat using the ring.

Whether you're dining with friends, choosing a snack at work or navigating an unfamiliar menu while travelling, the app helps you make informed decisions without losing touch with the world around you.

**Speak. Glance. Decide. Explore. Connect. Improve.**

<!-- DEMO VIDEO: Add a public YouTube or other accessible demo URL here before submitting. A link is not included until the actual video is available. -->

[See the screenshots](#screenshots) · [Try the demo walkthrough](#demo-walkthrough) · [Set up your own instance](#setup) · [Telegram coaching](#telegram-setup-optional) · [Tests](#testing-and-acceptance)

## Why G2?

Food decisions happen at restaurant tables, in supermarkets, at buffets and in social situations. The value of the glasses is the interaction, not just a smaller dashboard.

| Conventional phone-centric workflow | Before You Eat on G2 |
| --- | --- |
| Open an app and search for food | Ask a question or describe food using push-to-talk |
| Interpret nutrient tables | See the most relevant projected impacts in Quick Glance |
| Work out alternatives manually | Request Make It Fit for a practical modification |
| Log food after the event | Preview before eating; confirm actual intake afterwards |
| Check a separate messaging app | Read nutritionist feedback and compose replies by voice |

The voice workflow is designed to require no phone interaction after initial setup, while the app is open and connected to G2. The phone is the companion for onboarding, detailed history, camera and album capture, and Telegram recipient configuration. **G2 has no camera; food and menu photographs use the connected phone.** There is no always-on microphone or background glasses notification service.

## Screenshots

The following 576 × 288 images are rendered from the v0.8.1 graphical UI using synthetic demo data. They are not photographs through the G2 lenses or records of actual meals. Exact rendering and legibility depend on device/firmware.

| Quick Glance | Make It Fit |
| --- | --- |
| ![Meal impact decision](docs/screenshots/01-quick-glance.png) | ![Modified meal suggestion](docs/screenshots/02-make-it-fit.png) |
| Understand the proposed meal's estimated impact. | Explore a small change without losing the original meal. |
| **Daily nutrition dashboard** | **Compare local dishes** |
| ![Six nutrient budgets](docs/screenshots/03-daily-dashboard.png) | ![Two food choices compared](docs/screenshots/04-compare-local-food.png) |
| Review calories, total sugar, protein, fibre, carbohydrates and fat. | Evaluate alternatives against the same confirmed diary. |
| **Nutritionist feedback** | **Detailed projection** |
| ![Telegram coaching message](docs/screenshots/05-nutritionist-feedback.png) | ![Six nutrient projected totals](docs/screenshots/06-meal-details.png) |
| Read, reply and explicitly approve guidance for AI context. | Solid bars show logged intake; stripes show proposed additions. |

**Explore unfamiliar cuisines**

![Menu assistant](docs/screenshots/07-scan-menu.png)

Scan a local menu with the phone and review contextual recommendations on the glasses. Dishes, ingredients and portions vary; the assistant provides estimates, not guarantees of ingredient or allergy safety.

## What makes it different

- **Personal Nutrition Plan:** optional general adult reference goals, personalized maintenance estimates and a custom nutritionist plan. Edit values before explicitly saving.
- **Ask / Log:** natural voice or text questions, conversational follow-ups, food comparisons and recall of recent confirmed meals when unambiguous.
- **Quick Glance:** computes projected intake against configured goals and highlights the relevant budget impacts. Unknown values stay unknown. A status describes budget alignment, not whether eating a food is medically safe.
- **Make It Fit:** requests a modest, preference-aware modification of a proposed meal. Switch between original and alternative, open the full six-nutrient preview, then log only the food actually consumed. Neither proposal is saved automatically.
- **Scan Food / Scan Menu:** use phone images of meals, packaged nutrition labels and menus; get label-derived values when readable or marked estimates otherwise. Discover food in unfamiliar cuisines using your goals, preferences and logged intake.
- **Food Diary:** timestamped confirmed entries, daily and seven-day views, date filters, JSON export and deletion.
- **Before You Eat Connect:** optional two-way Telegram reporting and feedback. Read coach messages on G2, reply using voice and bring approved advice into future AI suggestions.

## Demo walkthrough

Use synthetic diary entries and a separate, consenting Telegram test account. Responses and numbers are generated at runtime and may differ from the screenshots.

1. **Personalize:** in phone Settings choose a nutrition plan, review the proposed goals and save. Log representative earlier meals.
2. **Speak and glance:** choose Ask / Log and say “I'm thinking of having butter chicken, two naan and a Coke.” Show Quick Glance, then Details. The proposed meal must not appear in the diary yet.
3. **Make it fit:** request an alternative, show the differences and switch back to the original. Confirm only after deciding what was actually consumed. Demonstrate the R1 selection and updated dashboard.
4. **Explore Singapore:** scan a real hawker centre menu with the phone. Ask “I want to try something local. What would complement what I've eaten today?” Compare dishes such as laksa and chicken rice by voice. Do not imply that an option is available unless the menu supports it.
5. **Connect:** say “Send today's report to my nutritionist.” Review all pages and confirm Send. Show the actual Telegram report being received. Have the paired coach send feedback such as “Consider tofu or dal for extra protein.”
6. **Improve:** ask “What did my nutritionist say?”, read the message, reply by voice and select Use advice. Ask for a new meal suggestion based on that guidance. Show that automatic sharing can be disabled and guidance revoked.

The first three steps demonstrate why the app belongs on glasses. The last two demonstrate meaningful Telegram read/write integration: reports go out, human feedback comes back, and explicitly approved advice can inform the next food decision.

## Architecture

```mermaid
flowchart TD
    G[Even G2 display and microphone] <-->|SDK / ring events| UI[Even Hub phone WebView / Vite UI]
    R[R1 ring] --> UI
    CAM[Phone camera and album] --> UI
    B[Safari companion] <-->|HTTPS / bearer token| W[Cloudflare Worker]
    UI <-->|HTTPS / bearer token| W
    W <-->|Structured nutrition / transcription| AI[OpenAI API]
    W <-->|Meals, goals, feedback, consent and outbox| DB[(Cloudflare D1)]
    CRON[Cloudflare Cron every 15 minutes] --> W
    W -->|Reports and confirmed replies| TG[Telegram Bot API]
    TG -->|Authenticated webhook| W
    TG <-->|Private bot chat| C[User / nutrition coach]
```

The Worker is the only component that holds provider credentials. The frontend uses a private instance token. The AI receives recent confirmed meal context, configured goals and explicitly approved coaching feedback. Deterministic client-side calculations project nutrients; the AI provides food estimates, comparisons and practical suggestions. External messaging intent is routed separately from nutrition AI, and the AI cannot silently send Telegram messages.

| Layer | Implementation |
| --- | --- |
| G2 / R1 | Even Hub SDK 0.0.14, monochrome canvas graphics, text fallback, event-capture container |
| Frontend | JavaScript ES modules, Vite 6, phone dashboard and G2 preview |
| Backend | Cloudflare Workers, Wrangler 4, HTTPS JSON API |
| Storage | D1 / SQLite, migrations for meals/settings and coaching |
| AI | OpenAI structured responses with `gpt-4.1-mini` by default; `gpt-4o-mini-transcribe` for voice |
| Telegram | Bot API, secret-token authenticated webhook, recipient approval, scheduled and manual reports |
| Delivery | GitHub Actions, Even Hub CLI, EHPK package |

## Setup

### Prerequisites

- Node.js 22 and npm (GitHub Codespaces works, including on iPhone with a browser).
- Cloudflare account with Workers and D1 access.
- OpenAI project API key with API billing enabled. A ChatGPT subscription alone is not an API subscription.
- Even Realities app and G2 / R1 for hardware testing. The web dashboard can be tested without glasses.
- Telegram account and bot token only if using Connect.

### 1. Clone and install

Clone this repository or create your own fork/private deployment repository. Work in the repository root.

```bash
git clone https://github.com/sudeepn/bitewise-g2.git
cd bitewise-g2
npm install
npm test
```

The app requires no separate Pages project or native iOS build. Each deployer should use their own database and credentials. If building a separate app listing, choose a unique reverse-domain package ID in `app.json`; when updating an existing listing, preserve its package ID.

### 2. Create your D1 database

In Cloudflare, find **Storage & databases → D1 SQL database**, create a database named `bitewise` and copy its UUID. Alternatively:

```bash
npx wrangler login
npx wrangler d1 create bitewise
```

In `wrangler.jsonc`, set the D1 `database_id` to your own UUID (replace `REPLACE_WITH_D1_DATABASE_ID` or the existing instance's ID). Keep the binding `DB` and database name `bitewise`. Both migrations are in `migrations/`; never point an independent demo at someone else's database. If the Worker name `bitewise` conflicts with another app in your account, choose a distinct Worker name.

### 3. Set private credentials

For GitHub Actions, open **Settings → Secrets and variables → Actions** in your deployment repository.

| Repository secret | Required | Purpose |
| --- | --- | --- |
| `CLOUDFLARE_API_TOKEN` | Yes | Scoped deployment token with Workers Scripts Edit and D1 Edit; grant any additional account permissions required by your deployment |
| `CLOUDFLARE_ACCOUNT_ID` | Yes | Your Cloudflare account ID |
| `OPENAI_API_KEY` | Yes | OpenAI project key, backend only |
| `APP_TOKEN` | Yes | Private instance access token, at least 24 characters |
| `TELEGRAM_BOT_TOKEN` | Optional | Complete BotFather token, without a `bot` prefix |
| `TELEGRAM_WEBHOOK_SECRET` | Optional | Independent random secret for webhook verification |

Generate independent random app and webhook secrets with `openssl rand -hex 32` (run separately for each). Never commit credentials, `.dev.vars`, `.env` files, private pairing links or diary exports. Set an OpenAI project budget and usage alerts. The configured daily AI call limit defaults to 100 calls per UTC day; it is not a dollar cap.

### 4. Deploy the Worker

**Recommended: GitHub Actions**

In **Actions → Deploy Cloudflare Worker**, select **Run workflow** on your configured branch. The workflow installs dependencies, runs tests, builds Vite assets, applies remote D1 migrations, deploys the Worker and installs the Worker secrets. If both optional Telegram secrets are supplied, it installs those too.

**Alternative: terminal deployment**

```bash
npm run db:remote
npm run deploy
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put APP_TOKEN
# Optional Telegram configuration (both are needed):
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_WEBHOOK_SECRET
```

Copy the bare HTTPS Worker origin printed by the deployment. For example, `https://bitewise.YOUR-SUBDOMAIN.workers.dev` (replace the placeholder).

```bash
curl https://bitewise.YOUR-SUBDOMAIN.workers.dev/api/health
```

Expected version response:

```json
{"ok":true,"version":"0.8.1"}
```

Health confirms the Worker version, not whether credentials, D1 or AI requests work. Open the Worker origin in Safari, enter your private `APP_TOKEN` and connect. When visiting the hosted app, the Worker URL may be left blank. Test a text food description and confirm an actual entry. Inspect Today and History. Never enter the OpenAI or Telegram token in the app's connection form.

### 5. Build and install on Even G2

Use **Actions → Build Before You Eat → Run workflow** and enter the deployed Worker origin in `worker_url`. An automatic push build runs tests and builds the web assets; **the manually triggered workflow is required to generate the EHPK**.

Or from the terminal:

```bash
VITE_API_URL=https://bitewise.YOUR-SUBDOMAIN.workers.dev npm run pack
```

The packaging script sets the network whitelist in `app.json` to your Worker origin. The workflow artifact is `bitewise-build`; download and unzip it to obtain `bitewise.ehpk`. The package ID is `com.bitewise.nutrition` and the manifest name is `Before You Eat`.

Upload the EHPK through the [Even Hub developer portal](https://hub.evenrealities.com/) under the matching application listing. Install the private build through your Even Realities phone app using the same account. Connect G2 and R1, grant the required permissions and enter your private `APP_TOKEN` in the companion UI. The Worker URL should be preconfigured in the package.

Minimum versions declared in the manifest: Even Realities app 2.2.9 and SDK 0.0.14. Portal controls may vary by release. The listing's display name and icon are managed separately from the manifest; `docs/icon.png` is the proposed 24 × 24 listing icon.

### Local development

Create a gitignored `.dev.vars` in the repo root with your own values:

```dotenv
OPENAI_API_KEY=YOUR_PRIVATE_OPENAI_KEY
APP_TOKEN=YOUR_LONG_RANDOM_INSTANCE_TOKEN
```

Use a valid D1 UUID in `wrangler.jsonc`, then:

```bash
npm run db:local
npm run worker:dev
```

Open `http://localhost:8787`. For Vite hot reload, run `npm run dev` in a second terminal and open its printed URL; `/api` is proxied to port 8787. Local D1 state is independent of remote D1. Telegram webhook setup requires a public HTTPS Worker URL, not localhost.

## Telegram setup (optional)

Connect is disabled for automatic reporting by default. This is a single-user private instance, not a public clinical messaging system. Only use consenting, trusted recipients; the app does not verify professional credentials.

1. In Telegram open [@BotFather](https://t.me/BotFather), send `/newbot` and create your own bot. Copy its full API token. Configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` as described above and deploy the Worker. Use a separate random webhook secret (letters, digits, `_` or `-`; 1–256 characters).
2. Open the **actual deployed Worker URL** in Safari, connect with `APP_TOKEN`, navigate to **Connect**, and tap **Register bot webhook**.
3. Tap **Create pairing link** under My Telegram or Nutritionist. Send the appropriate private link to the intended recipient. The link expires after 15 minutes. Each recipient opens the link and taps Start. Use different Telegram accounts for the two roles.
4. Back in **Before You Eat → Connect**, tap **Refresh connection**. Verify the displayed Telegram identity independently and select **Approve recipient**. The bot's pairing message refers to Settings, but the actual approval button is on Connect in v0.8.1.
5. Under Send report now, preview a report, confirm the send and verify receipt. Approval alone does not enable recurring reports.
6. If desired, select frequency (off, per meal, daily, weekly on Sunday), local delivery time, IANA timezone such as `Asia/Kolkata` and approved recipients. Confirm consent and save. Cron evaluates the local schedule every 15 minutes, so exact-time delivery is not guaranteed.
7. Ask the coach to send a plain-text message to the bot. Read it from Connect or ask G2 to retrieve it. Select Use advice only if you want it sent as context for future AI recommendations. Revoke removes it from future context.

| Ask / Log voice command | Result |
| --- | --- |
| “Send today's report to my nutritionist” | Preview today's confirmed nutrition report |
| “Send my weekly report to my nutritionist” | Preview seven-day totals and diary |
| “Share my latest meal with my nutritionist” | Preview the most recent confirmed meal |
| “What did my nutritionist say?” | Retrieve the latest feedback |
| “Tell my nutritionist I'm travelling tomorrow” | Draft a message for review and confirmation |
| “What should I eat based on my nutritionist's advice?” | Ask the AI using approved guidance |
| “Stop sharing my reports” | Disable automatic reports |

Manual messages require confirmation; review all draft pages on G2 before selecting Send. Named-meal sharing asks for clarification rather than silently choosing a different meal. Reports contain six nutrition metrics and up to 20 chronological entries; totals include all selected rows within the query. Weekly totals are not compared against daily goals. AI-generated daily observations are not implemented.

The app tracks delivery attempts and avoids automatic duplicate retries when delivery is uncertain. A sent status means Telegram accepted the request, not that a person read it. Meal confirmation remains independent of Telegram success. Stop sharing or disconnect recipients at any time; recipients can send `/stop` to disconnect. Already sent messages cannot be recalled by this app.

## Using the glasses

The home screen has four direct actions: **Ask / Log · Scan food · Scan Menu · Food Diary**.

- Scroll/swipe to move the selection; tap to activate. Double tap returns home, cancels recording or discards an unconfirmed draft (from Details it returns to Quick Glance). Device/firmware gesture behavior should be tested.
- For voice, tap Ask / Log, speak naturally and tap again to stop; recording auto-stops at 25 seconds. The app wraps G2 microphone PCM as WAV for transcription.
- A meal opens Quick Glance. Choose Details, Make It Fit, Log meal or Discard. Confirm only what was actually eaten. Comparison options open the same preview. General answers and menu suggestions support follow-up questions.
- Food Diary opens today's confirmed meals. Use the phone History tab to browse other dates, export JSON or delete entries.
- If graphical transfers are unreliable, use Settings → Glasses display → Use text mode. The phone preview and arrow/Tap/Back buttons offer a fallback and help diagnose rendering.

### Nutrition planning

The general reference preset uses FDA 2,000 kcal label values. Personalized maintenance uses 2023 DRI adult energy equations (age, height, weight, sex-specific equation and activity); the app-selected balanced and protein-emphasis templates use 50/20/30 and 45/25/30 percent carbohydrate/protein/fat energy allocations. Fibre uses 14 g per 1,000 kcal with a 25 g minimum. These are editable adult wellness estimates, not weight-loss or medical prescriptions. Total sugar is intentionally unset by presets because no universal total-sugar daily maximum exists. Added/free sugar guidance is not interchangeable with total sugar.

For age under 19, pregnancy, breastfeeding, medical conditions, eating disorder history or clinician-directed diets, do not use these generic presets. Seek professional guidance as appropriate. Raw profile inputs remain transient in the browser; only saved goals are sent to the Worker. Goals are not permission to eat or strict physiological limits.

## Privacy, safety and limitations

- Private single-user authentication with one bearer token, not multi-tenant identity or authorization. Keep the deployment private even if the **source repository** is public; do not share a live access token with judges or embed it in an EHPK.
- The Worker validates structured AI output, handles missing values explicitly, limits request size and caps daily AI calls. Meal IDs make repeated confirmations idempotent. Estimates can be wrong, including label extraction, ingredient and portion estimates; verify before saving. No diagnosis, treatment, allergy-safety guarantee or clinical decision support.
- Raw food images and audio are transiently processed and not retained by the app. OpenAI processing and retention remain subject to its API data policies. Recent meals, preferences and approved coach guidance may be included in analysis requests.
- Automatic Telegram sharing requires approved recipients and explicit consent. Private bot chats are **not end-to-end encrypted**. Do not share confidential medical records. Feedback and consent are stored in D1; delete all diary data also deletes local coaching records. Provider copies and Cloudflare backups/Time Travel may remain under their respective policies.
- Default `ALLOWED_ORIGINS=*` supports packaged WebView origins with bearer authentication, not cookies. Restrict the setting after testing the required origins. Rotate exposed tokens.
- This MVP limits daily queries to 500 meals and recent exports to 1,000 rows. Apple Health, passive food detection, background G2 notifications, a multi-client nutritionist portal and clinical validation are not implemented.

## Testing and acceptance

```bash
npm test
```

The v0.8.1 source has 56 passing automated tests using SQLite as a D1 test double and mocked AI, Telegram and SDK rendering. Tests cover nutrition normalization, missing values, meal idempotency, projected totals, comparisons, Make It Fit, goal presets, gesture decoding, graphical layouts, authenticated pairing, consent, scheduled reporting and feedback revocation. They do not replace live provider, firmware or device testing.

Before publishing or recording the demo:

- [ ] Verify the Worker health version and the phone's bundled version in Glasses preview both show v0.8.1.
- [ ] Test physical G2/R1 tap, scroll, back, voice recording and all graphical screens; check text fallback.
- [ ] Verify photo capture, label estimates, local menu follow-ups and diary timestamps.
- [ ] Verify original/suggestion toggling and discard never write; confirm a meal once and verify no duplicate.
- [ ] Test Telegram pairing, approval, report receipt, feedback, voice reply, advice consent/revocation and scheduled delivery with synthetic data.
- [ ] Test wrong token, missing credentials, provider failure, unavailable network and denied microphone/camera permissions.
- [ ] Confirm no personal data or secrets appear in the public source, commit history, screenshots, CI logs, artifacts or demo video.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| Old menu or branding | Compare `/api/health`, `app.json` and the bundled version shown beside Glasses preview. Run the manual EHPK workflow after committing changes; install its new artifact. Update the Even Hub listing name separately. |
| Incorrect access token | Check the Worker secret `APP_TOKEN` and the app connection; do not substitute an API key. |
| AI provider error | Verify the OpenAI project key, API billing, model access and quota. |
| Telegram request failed on both Register and Create pairing link | Both call Telegram `getMe`. Check the full bot token in the production Worker and rotate if needed. Update the matching GitHub secret too, or a future deployment may overwrite it. The current app shows a generic provider error, not the underlying Telegram reason. |
| Register fails but pairing link is created | Verify HTTPS Worker origin and webhook secret format. Register from the hosted Worker UI. |
| Pairing requested | Refresh connection in the Connect tab, independently verify identity, and approve. Do not type a bare `/start` instead of opening the private pairing link. |
| Reports not arriving | Confirm recipient approval, report frequency, timezone, recent delivery status and Cron configuration. An uncertain delivery is not automatically retried. |
| G2 graphics or gestures fail | Test the current EHPK, use the phone preview controls and switch to text mode as a fallback. |

## Repository layout and API

```text
app.json                  Even Hub manifest / permissions
src/main.js               App, diary and coaching workflows
src/glass-graphics.js      Monochrome graphical rendering
src/decision.js           Deterministic Quick Glance logic
src/impact.js             Projected nutrition calculations
src/goal-presets.js       Adult nutrition planning presets
src/connect.js            Telegram voice intent / message pagination
worker/index.mjs          HTTP API, AI and scheduled execution
worker/connect.mjs        Pairing, feedback, reports and Telegram API
worker/nutrition.mjs      Nutrition validation and normalization
migrations/               D1 schema and coaching tables
tests/                    Node test suite
.github/workflows/        Build / deploy automation
docs/screenshots/         Synthetic-data rendered app previews
```

Except health and the separately authenticated Telegram webhook, API calls require `Authorization: Bearer <APP_TOKEN>` (CORS preflight excluded).

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Version check |
| POST | `/api/analyze` | Text/image, mode, local day, pending items, context → structured meal/advice/clarify/compare |
| POST | `/api/transcribe` | Base64 WAV → text |
| GET / POST | `/api/meals` | Read confirmed meals (optional `day=YYYY-MM-DD`) / confirm meal |
| DELETE | `/api/meals/:id` | Delete confirmed meal |
| GET / PUT | `/api/settings` | Read or update goals and preferences |
| DELETE | `/api/data` | Delete diary, settings and local Connect records |
| GET | `/api/connect/status` | Pairing, schedule, feedback and delivery status |
| POST | `/api/connect/setup`, `/invite`, `/approve`, `/disconnect` | Register and manage recipients (all under `/api/connect/`) |
| PUT | `/api/connect/settings` | Save explicit report schedule |
| POST | `/api/connect/preview`, `/send`, `/advice` | Draft, confirm send, approve/revoke feedback (all under `/api/connect/`) |
| POST | `/api/telegram/webhook` | Incoming messages; `X-Telegram-Bot-Api-Secret-Token` authentication |

## Beyond the hackathon

Before You Eat has potential as an everyday wellness companion, a food literacy assistant for travellers and an extension of existing nutrition coaching programs. Moving from private prototypes to a shared coaching platform would require multi-user identity and isolation, professional consent and retention controls, independent nutrient validation, robust delivery monitoring and further usability testing. No commercial traction or clinical effectiveness is claimed.

## References

- [Even Hub documentation](https://hub.evenrealities.com/docs)
- [Cloudflare D1](https://developers.cloudflare.com/d1/get-started/) and [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- [OpenAI API](https://platform.openai.com/docs/overview) and [Telegram Bot API](https://core.telegram.org/bots/api)
- [FDA nutrition label guidance](https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label)
- [Health Canada DRI energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html) and [macronutrient reference values](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html)
- [WHO healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)

---

<div align="center">
  <strong>AI intelligence. Human expertise. Real-world decisions.</strong><br />
  Before You Eat. Know before you bite.
</div>
