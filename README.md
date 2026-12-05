# Experian Shield

Experian Shield is an independent, English-first, mobile-friendly scam-checking app for people in India. It analyzes text, links, and call summaries users paste, focused on fake bank KYC, fake courier/parcel-fee requests, and digital-arrest or fake police/CBI approaches. The homepage is deliberately direct; supporting guides and urgent-help steps are available on separate pages. This educational project is not affiliated with Experian, any bank, or any government agency; it does not use Experian's logo or represent an official service.

## Pages

- `/` — paste a message or call summary and receive a risk level, plain-English explanation, warning signs, confidence estimate, safe next step, and the engine label.
- `/guides` — searchable guide directory. Individual guides are available at `/guides/bank-kyc`, `/guides/parcel-fee`, and `/guides/digital-arrest`; each includes pressure tactics, warning signs, safer actions, and a non-sensitive sample that can be sent to the checker.
- `/help` — non-judgmental steps for someone who may already have paid or shared details, including contacting a bank through an independently verified channel and the official Government of India cybercrime portal.
- `/monitoring` — private operational dashboard for authorized project owners.

## Analysis

The browser sends the submitted text to `POST /api/analyze`. The server calls the configured LLM for structured JSON, validates its output, and uses the local rule-based detector if the LLM credentials are absent, the service fails or times out, or its response is invalid. The interface shows which engine ran. A `SAFE` result is not proof of sender identity; the tool does not inspect live calls, accounts, devices, or links.

## Monitoring and privacy

The monitoring dashboard is protected by a high-entropy `MONITORING_DASHBOARD_TOKEN`, entered in the browser tab and not saved to local storage. It supports 24-hour, 7-day, and 30-day reporting windows; verdict, engine, and model/engine text filters; manual or 30-second refresh; expandable request metadata; and CSV export of the filtered metadata. It displays request counts, average latency, verdict counts, and input/output token usage.

Telemetry contains only timestamp, verdict, engine/model, latency, and token counts. It does not store submitted text, message links, IP addresses, or user identity. The Manus-managed deployment uses its managed MySQL database for durable metrics. The `/api/monitoring/summary` endpoint returns an error if no database is configured; do not treat an in-memory substitute as durable monitoring.

## Local development and tests

Use Node 22 and the pinned pnpm version (`pnpm@10.18.0`). Install with `pnpm install --frozen-lockfile`, then run `pnpm dev`. Run `pnpm test` for the complete Vitest suite, `pnpm check` for TypeScript validation, and `pnpm build` for production output. The built-in eight-case panel runs locally in the browser and does not send the samples to the LLM.

## Vercel deployment

`vercel.json` configures the Vite static build and the `api/[...path].ts` Node Function handler for the existing Express API. Import the GitHub repository into the Vercel project and use the repository root. In Vercel, configure production environment variables in the project settings—never commit their values:

- `MANUS_API_URL` and `MANUS_API_KEY` enable LLM analysis. If not set, the detector deliberately falls back to rule-based analysis.
- `DATABASE_URL` and `MONITORING_DASHBOARD_TOKEN` are required for durable monitoring and dashboard access. The dashboard token must contain at least 32 characters.

Before using a separate Vercel database, apply the Drizzle migration (`pnpm db:migrate`) against that database. The Manus-managed database is a separate resource and is not copied to Vercel.

The Manus-managed runtime supplies its own project and database credentials, but these are not automatically shared with a separate Vercel project. A successful Vercel build alone does not establish that the LLM or monitoring database is configured there. Confirm the production variables and run a safe sample request after deployment.

## Safety and limitations

- English-only text analysis is in scope. The classifier is intentionally limited to the three scam approaches above, with the eight built-in examples including safe messages and a family-money request.
- The app does not authenticate the sender, prove that a call is or is not AI-generated, or determine whether an agency/bank has contacted the user.
- LLM and heuristic analysis can be wrong. Results are guidance, not an official finding or report.
- Always verify through a bank, courier, or agency contact found independently. Never share OTPs, PINs, or passwords, click unknown links, or send money under pressure. Talk to a trusted person before paying.
- The project uses the full starter structure rather than a six-file implementation; generated dependencies/build output and all secret values are excluded from the Git repository.
