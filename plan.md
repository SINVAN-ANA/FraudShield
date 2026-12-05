# Experian Shield — Plan and Design

## Product
Experian Shield is an independent English-first, first-contact scam checker for people in India who need a calm second opinion under pressure. The primary path is a large message/call-summary input, one clear “Check it” action, and a color-coded result with a plain-English explanation, warning signs, next step, confidence and engine label. It focuses on fake bank KYC, fake courier/parcel-fee requests, and digital-arrest/fake police/CBI approaches. It has a rule-based fallback if the LLM is unavailable. It is not affiliated with Experian or any bank or agency.

## Pages and project structure
- `client/src/pages/Home.tsx`: mobile-first checker, always-visible safety advice, the eight-case local test panel, and in-scope guide links.
- `client/src/pages/Guides.tsx`: searchable guide index and three separate scam-guide pages; sample links prefill the checker.
- `client/src/pages/Help.tsx`: practical, non-judgmental incident-response steps and official reporting link.
- `client/src/pages/Monitoring.tsx`: token-protected metrics dashboard with selectable windows, filters, refresh, row expansion, and CSV export.
- `client/src/App.tsx`: SPA routes; `public/manus-routes.json` lists each page route.
- `shared/fraud.ts`, `shared/scamGuides.ts`: shared detector examples and user-facing guide content.
- `server/analyzer.ts`, `server/_core/index.ts`: validated LLM analysis with rule-based fallback, analysis/monitoring APIs and Express serving.
- `server/db.ts`, `drizzle/`: database-backed aggregate telemetry. No submitted messages, links, IP addresses or identities are written to metrics.
- `api/[...path].ts`, `vercel.json`: Vercel Node Function entry for `/api/*` alongside the Vite static client.

## Design
Use a calm civic-editorial visual system: warm paper backgrounds and a deep ocean-blue anchor, with sage green, amber and red reserved for distinct risk/support meanings. A restrained serif display face is paired with high-legibility system sans-serif body text. The homepage keeps its main action at the top and offers secondary guide cards below the safety advice; it does not add a crowded menu. Guide pages use an editorial hero, search, scannable cards, warning-sign lists, and practical steps. Interactions are direct, keyboard-visible, responsive, and honor reduced-motion preferences.

## Safety and deployment decisions
- Never claim a result proves who sent a message or that AI/deepfake detection is certain.
- Never ask users to share OTPs, PINs, passwords, or other private credentials.
- Verify by opening an official app/site or independently finding the official number, rather than using a link/contact from the suspicious message.
- Telemetry is limited to time, verdict, engine/model, latency and token usage. Keep both the monitoring token and all service/database credentials in environment variables.
- Vercel deployment uses the root `vercel.json`; its project-specific LLM credentials and database DSN must be configured separately from the Manus-managed runtime.
