import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Clock3,
  Cpu,
  Download,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import "../monitoring.css";

type RiskLevel = "SAFE" | "SUSPICIOUS" | "LIKELY_SCAM";
type Engine = "LLM" | "rule-based";
type Range = "24h" | "7d" | "30d";
type Metrics = {
  summary: {
    requestCount: number;
    averageLatencyMs: number;
    inputTokens: number;
    outputTokens: number;
  };
  verdicts: Array<{ riskLevel: RiskLevel; count: number }>;
  recent: Array<{
    createdAt: string | Date;
    riskLevel: RiskLevel;
    engine: Engine;
    model: string | null;
    latencyMs: number;
    inputTokens: number;
    outputTokens: number;
  }>;
};

const format = (value: number) => Number(value ?? 0).toLocaleString();
const rangeLabel: Record<Range, string> = {
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
};

function downloadCsv(rows: Metrics["recent"]) {
  const columns = ["timestamp", "verdict", "engine", "model", "latency_ms", "input_tokens", "output_tokens"];
  const lines = rows.map(row => [
    new Date(row.createdAt).toISOString(),
    row.riskLevel,
    row.engine,
    row.model ?? "",
    row.latencyMs,
    row.inputTokens,
    row.outputTokens,
  ]);
  const csv = [columns, ...lines]
    .map(line => line.map(value => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "experian-shield-metrics.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function Monitoring() {
  const [token, setToken] = useState("");
  const [entered, setEntered] = useState(false);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState<Range>("24h");
  const [verdictFilter, setVerdictFilter] = useState("all");
  const [engineFilter, setEngineFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const loadMetrics = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/monitoring/summary?range=${range}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load monitoring data.");
      setMetrics(data as Metrics);
      setUpdatedAt(new Date());
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load monitoring data.");
    } finally {
      setLoading(false);
    }
  }, [range, token]);

  useEffect(() => {
    if (!entered || !token) return;
    void loadMetrics();
    if (!autoRefresh) return;
    const timer = window.setInterval(() => void loadMetrics(), 30_000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, entered, loadMetrics, token]);

  const recent = metrics?.recent ?? [];
  const filteredRecent = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return recent.filter(row => {
      const verdictMatches = verdictFilter === "all" || row.riskLevel === verdictFilter;
      const engineMatches = engineFilter === "all" || row.engine === engineFilter;
      const textMatches = !normalizedSearch || `${row.model ?? ""} ${row.engine} ${row.riskLevel}`.toLowerCase().includes(normalizedSearch);
      return verdictMatches && engineMatches && textMatches;
    });
  }, [engineFilter, recent, search, verdictFilter]);

  if (!entered) {
    return (
      <main className="monitor-page">
        <a className="monitor-back" href="/">← Experian Shield</a>
        <section className="monitor-lock">
          <ShieldCheck size={36} aria-hidden="true" />
          <h1>Private monitoring</h1>
          <p>Enter the monitoring access token configured for this deployment. It stays in this browser tab only.</p>
          <form onSubmit={event => { event.preventDefault(); setEntered(true); }}>
            <label htmlFor="monitor-token">Dashboard access token</label>
            <input
              id="monitor-token"
              type="password"
              autoComplete="current-password"
              value={token}
              onChange={event => setToken(event.target.value)}
              required
              minLength={32}
            />
            <button type="submit">Open dashboard</button>
          </form>
          {error && <p role="alert">{error}</p>}
        </section>
      </main>
    );
  }

  if (error && !metrics) {
    return (
      <main className="monitor-page">
        <a className="monitor-back" href="/">← Experian Shield</a>
        <section className="monitor-lock">
          <ShieldAlert size={36} aria-hidden="true" />
          <h1>Couldn’t open dashboard</h1>
          <p role="alert">{error}</p>
          <button onClick={() => { setEntered(false); setToken(""); setError(""); }}>Try another token</button>
        </section>
      </main>
    );
  }

  const summary = metrics?.summary;
  const verdicts = metrics?.verdicts ?? [];
  const totalVerdicts = verdicts.reduce((sum, item) => sum + Number(item.count), 0);

  return (
    <main className="monitor-page">
      <header className="monitor-header">
        <div className="monitor-header-top">
          <a href="/">← Experian Shield</a>
          <span className="private-label"><ShieldCheck size={15} aria-hidden="true" /> PRIVATE DASHBOARD</span>
        </div>
        <h1>Detection monitoring</h1>
        <p>{rangeLabel[range]} · Message content is never stored · Independent project, not affiliated with Experian.</p>
      </header>

      <section className="monitor-toolbar" aria-label="Dashboard controls">
        <label className="monitor-control">
          <span>Reporting window</span>
          <select value={range} onChange={event => setRange(event.target.value as Range)}>
            <option value="24h">Last 24 hours</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </label>
        <div className="monitor-actions">
          <button type="button" className="monitor-button secondary" onClick={() => setAutoRefresh(value => !value)} aria-pressed={autoRefresh}>
            {autoRefresh ? "Auto-refresh: On" : "Auto-refresh: Off"}
          </button>
          <button type="button" className="monitor-button" onClick={() => void loadMetrics()} disabled={loading}>
            <RefreshCw size={17} className={loading ? "refreshing" : ""} aria-hidden="true" />
            {loading ? "Refreshing…" : "Refresh now"}
          </button>
          <button type="button" className="monitor-button secondary" onClick={() => downloadCsv(filteredRecent)} disabled={!filteredRecent.length}>
            <Download size={17} aria-hidden="true" /> Export filtered CSV
          </button>
        </div>
        <p className="monitor-updated" aria-live="polite">
          {updatedAt ? `Updated ${updatedAt.toLocaleTimeString()}` : "Loading monitoring data…"}
          {autoRefresh && " · refreshes every 30 seconds"}
        </p>
      </section>

      {error && <p className="monitor-notice" role="status"><AlertCircle size={18} /> Refresh failed: {error}. Showing the last loaded data.</p>}
      {loading && !metrics && <p className="monitor-notice" role="status">Loading monitoring data…</p>}

      {metrics && <>
        <section className="metric-cards" aria-label="Summary metrics">
          <article><Activity aria-hidden="true" /><span>Detection requests</span><strong>{format(summary?.requestCount ?? 0)}</strong><small>{rangeLabel[range]}</small></article>
          <article><Clock3 aria-hidden="true" /><span>Average latency</span><strong>{format(Math.round(summary?.averageLatencyMs ?? 0))} ms</strong><small>Includes model and fallback</small></article>
          <article><Cpu aria-hidden="true" /><span>Model tokens</span><strong>{format((summary?.inputTokens ?? 0) + (summary?.outputTokens ?? 0))}</strong><small>{format(summary?.inputTokens ?? 0)} in · {format(summary?.outputTokens ?? 0)} out</small></article>
        </section>

        <section className="monitor-panel">
          <div className="monitor-panel-heading">
            <div><h2>Verdict mix</h2><p>Choose a verdict to filter the recent detections below.</p></div>
            <span>{format(totalVerdicts)} total</span>
          </div>
          <div className="verdict-bars">
            {(["LIKELY_SCAM", "SUSPICIOUS", "SAFE"] as const).map(level => {
              const count = Number(verdicts.find(item => item.riskLevel === level)?.count ?? 0);
              const pct = totalVerdicts ? Math.round((count / totalVerdicts) * 100) : 0;
              return (
                <button
                  className={`verdict-row ${verdictFilter === level ? "is-selected" : ""}`}
                  type="button"
                  key={level}
                  onClick={() => setVerdictFilter(current => current === level ? "all" : level)}
                  aria-pressed={verdictFilter === level}
                >
                  <span>{level.replace("_", " ")}</span>
                  <span className="verdict-track"><i className={`bar-${level.toLowerCase()}`} style={{ width: `${totalVerdicts ? Math.max(2, (count / totalVerdicts) * 100) : 0}%` }} /></span>
                  <strong>{format(count)}</strong><small>{pct}%</small>
                </button>
              );
            })}
          </div>
        </section>

        <section className="monitor-panel">
          <div className="monitor-panel-heading recent-heading">
            <div><h2>Recent detections</h2><p>{format(filteredRecent.length)} shown · no message text is collected.</p></div>
            {(verdictFilter !== "all" || engineFilter !== "all" || search) && <button className="clear-filters" type="button" onClick={() => { setVerdictFilter("all"); setEngineFilter("all"); setSearch(""); }}>Clear filters</button>}
          </div>
          <div className="monitor-filters">
            <label className="monitor-control"><span>Verdict</span><select value={verdictFilter} onChange={event => setVerdictFilter(event.target.value)}><option value="all">All verdicts</option><option value="LIKELY_SCAM">Likely scam</option><option value="SUSPICIOUS">Suspicious</option><option value="SAFE">Safe</option></select></label>
            <label className="monitor-control"><span>Analysis engine</span><select value={engineFilter} onChange={event => setEngineFilter(event.target.value)}><option value="all">All engines</option><option value="LLM">AI analysis</option><option value="rule-based">Rule-based fallback</option></select></label>
            <label className="monitor-control search-control"><span>Find model or engine</span><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search model name" type="search" /></label>
          </div>

          {filteredRecent.length === 0 ? <p className="empty-state">No detections match these filters in {rangeLabel[range].toLowerCase()}.</p> : (
            <div className="recent-list">
              {filteredRecent.map((row, index) => (
                <details className="recent-item" key={`${row.createdAt}-${index}`}>
                  <summary className="recent-row">
                    <span>{new Date(row.createdAt).toLocaleString()}</span>
                    <span><b className={`risk-pill risk-${row.riskLevel.toLowerCase()}`}>{row.riskLevel.replace("_", " ")}</b><small>{row.engine}{row.model ? ` · ${row.model}` : ""}</small></span>
                    <span>{format(row.latencyMs)} ms</span>
                    <span>{format(row.inputTokens + row.outputTokens)} tokens</span>
                  </summary>
                  <div className="recent-detail">
                    <span><b>Engine</b>{row.engine}</span>
                    <span><b>Model</b>{row.model ?? "Rule-based detector"}</span>
                    <span><b>Input tokens</b>{format(row.inputTokens)}</span>
                    <span><b>Output tokens</b>{format(row.outputTokens)}</span>
                  </div>
                </details>
              ))}
            </div>
          )}
        </section>
        <p className="monitor-privacy">Stored telemetry: timestamp, verdict, engine/model, latency and token counts only. Submitted text, links, IP addresses and user identities are not recorded.</p>
      </>}
    </main>
  );
}
