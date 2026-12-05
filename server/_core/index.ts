import "dotenv/config";
import express from "express";
import { timingSafeEqual } from "node:crypto";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { analyzeMessage } from "../analyzer";
import { getAnalysisMetrics, recordAnalysisMetric } from "../db";

async function createApplication() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.post("/api/analyze", async (req, res) => {
    const startedAt = Date.now();
    const message = req.body?.message;
    if (typeof message !== "string" || !message.trim()) {
      res.status(400).json({ error: "Paste a message or call summary to check." });
      return;
    }
    if (message.length > 4000) {
      res.status(413).json({ error: "Please keep the message under 4,000 characters." });
      return;
    }
    try {
      const analysis = await analyzeMessage(message.trim());
      try {
        await recordAnalysisMetric({
          riskLevel: analysis.risk_level,
          engine: analysis.engine,
          model: analysis.model,
          latencyMs: Date.now() - startedAt,
          inputTokens: analysis.input_tokens,
          outputTokens: analysis.output_tokens,
        });
      } catch (error) {
        console.warn("[Metrics] Failed to record request metadata:", error instanceof Error ? error.message : "unknown error");
      }
      res.set("Cache-Control", "no-store").json(analysis);
    } catch {
      res.status(500).json({ error: "We couldn’t check that just now. Please try again." });
    }
  });
  app.get("/api/monitoring/summary", async (req, res) => {
    const expected = process.env.MONITORING_DASHBOARD_TOKEN ?? "";
    const authorization = req.headers.authorization ?? "";
    const provided = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    const expectedBytes = Buffer.from(expected);
    const providedBytes = Buffer.from(provided);
    const authorized = expectedBytes.length >= 32 && expectedBytes.length === providedBytes.length && timingSafeEqual(expectedBytes, providedBytes);
    if (!authorized) {
      res.set("Cache-Control", "no-store").status(401).json({ error: "Dashboard token is missing or incorrect." });
      return;
    }
    try {
      const range = req.query.range === "7d" || req.query.range === "30d" ? req.query.range : "24h";
      res.set("Cache-Control", "no-store").json(await getAnalysisMetrics(range));
    } catch (error) {
      console.error("[Metrics] Dashboard query failed:", error instanceof Error ? error.message : "unknown error");
      res.status(503).json({ error: "Monitoring data is temporarily unavailable." });
    }
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerOAuthRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // Manus/Docker serve static files from Express; Vercel serves the built client separately.
  if (process.env.NODE_ENV === "development") {
    const { setupVite } = await import("./vite");
    await setupVite(app, server);
  } else if (process.env.VERCEL !== "1") {
    const { serveStatic } = await import("./vite");
    serveStatic(app);
  }

  return { app, server };
}

const applicationPromise = createApplication();

export default async function serverlessHandler(req: express.Request, res: express.Response) {
  const { app } = await applicationPromise;
  return app(req, res);
}

if (process.env.VERCEL !== "1") {
  applicationPromise.then(({ server }) => {
  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
  }).catch(error => { console.error(error); process.exit(1); });
}
