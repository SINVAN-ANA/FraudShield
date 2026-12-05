import { useState } from "react";
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2, CircleHelp, ExternalLink, LoaderCircle, LockKeyhole, ShieldCheck, TriangleAlert } from "lucide-react";
import { analyzeRuleBased, samples, type Analysis, type RiskLevel } from "../../../shared/fraud";
import { scamGuides } from "../../../shared/scamGuides";
import "../home-extra.css";

type Result = Analysis & { engine: "LLM" | "rule-based" };
type TestResult = { label: string; expected: RiskLevel; actual: RiskLevel; passed: boolean };

const labels: Record<RiskLevel, string> = { SAFE: "No strong warning signs", SUSPICIOUS: "Pause and check", LIKELY_SCAM: "Likely scam" };

export default function Home() {
  const [input, setInput] = useState(() => new URLSearchParams(window.location.search).get("message")?.slice(0, 4000) ?? "");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tests, setTests] = useState<TestResult[] | null>(null);

  async function checkMessage(value = input) {
    if (!value.trim() || busy) return;
    setInput(value);
    setResult(null);
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: value.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "We couldn’t check that. Please try again.");
      setResult(data as Result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Connection problem. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function runTests() {
    const rows = samples.map(sample => {
      const actual = analyzeRuleBased(sample.input).risk_level;
      return { label: sample.label, expected: sample.expected, actual, passed: actual === sample.expected };
    });
    setTests(rows);
  }

  return (
    <main className="fraud-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Experian Shield home"><span className="logo"><ShieldCheck size={22} /></span><span>Experian <b>Shield</b></span></a>
        <div className="topbar-actions"><a className="guides-link" href="/guides"><BookOpen size={16}/> Scam guides</a><span className="local-note"><LockKeyhole size={15} /> Your message is not saved</span></div>
      </header>
      <div className="independent-note"><ShieldCheck size={17} aria-hidden="true" /><span>Independent educational project · Not affiliated with Experian, banks, or government agencies</span></div>
      <section className="intro"><div className="eyebrow"><span /> A calm second opinion</div><h1>Not sure about that<br /><em>message?</em></h1><p>Paste what you received. We’ll help you spot warning signs and choose a safer next step.</p></section>

      <section className="checker" aria-label="Check a message">
        <label htmlFor="message">Paste the message, link, or call summary you received</label>
        <textarea id="message" value={input} onChange={event => { setInput(event.target.value); setResult(null); setError(""); }} maxLength={4000} placeholder="Paste the message here…" />
        <div className="form-foot"><span>{input.length}/4000 characters</span><span>Don’t include passwords or private details.</span></div>
        <button className="check-button" onClick={() => checkMessage()} disabled={busy || !input.trim()}>{busy ? <><LoaderCircle className="spin" size={20} /> Checking…</> : <>Check it <ArrowRight size={20} /></>}</button>
        {error && <div className="error-box" role="alert"><AlertTriangle size={18} /> {error}</div>}
      </section>

      {result && <section className={`result-card ${result.risk_level.toLowerCase()}`} aria-live="polite">
        <div className="result-top"><span className="result-symbol">{result.risk_level === "SAFE" ? <CheckCircle2 size={25} /> : <TriangleAlert size={25} />}</span><div><span className="result-kicker">CHECK RESULT</span><h2>{labels[result.risk_level]}</h2></div><span className="engine-badge">Engine: {result.engine}</span></div>
        <p className="explanation">{result.explanation}</p>
        {result.scam_signals.length > 0 && <div className="signals"><strong>Things to notice</strong>{result.scam_signals.map((signal, index) => <span key={`${index}-${signal}`}><span className="signal-dot" />{signal}</span>)}</div>}
        <p className="next-step"><strong>Your next step: </strong>{result.next_step}</p>
        <p className="confidence">Estimate confidence: {result.confidence}% · This is guidance, not proof of who sent it.</p>
        <button className="check-another" onClick={() => { setInput(""); setResult(null); }}><ArrowLeft size={16} /> Check another message</button>
      </section>}

      <aside className="safety-box"><h2><ShieldCheck size={21} /> Stay safe</h2><ul><li>Never share an OTP, PIN, or password with anyone who calls or messages you.</li><li>Hang up and call the bank or police number printed on your card or on the official website.</li><li>Do not click unknown links.</li><li>Talk to a family member before paying anything.</li></ul></aside>

      <section className="scam-guides-home"><div className="section-heading"><span className="guide-mark"><BookOpen size={18}/></span><div><h2>Three pressure tricks to watch for</h2><p>Simple guides, real warning signs, and a sample you can check.</p></div><a href="/guides">All guides <ArrowRight size={16}/></a></div><div className="scam-guide-cards">{scamGuides.map(guide => <a href={`/guides/${guide.slug}`} className={`scam-guide-card home-${guide.accent}`} key={guide.slug}><span className="home-guide-number">{guide.number}</span><strong>{guide.shortTitle}</strong><span>{guide.subtitle}</span><span className="home-guide-open">Open guide <ArrowRight size={15}/></span></a>)}</div></section>

      <details className="tests-panel"><summary><span><CircleHelp size={18} /> Built-in test panel</span><span className="summary-note">8 sample messages</span></summary><div className="tests-content"><p>Run the built-in examples against the local rule-based detector. Sample inputs stay in your browser and are not sent to the AI service.</p><button className="test-button" onClick={runTests}>Run all tests <ArrowRight size={17} /></button>{tests && <div className="test-results"><strong>{tests.filter(test => test.passed).length} / {tests.length} passed</strong>{tests.map(test => <div className={`test-row ${test.passed ? "pass" : "fail"}`} key={test.label}><span>{test.passed ? "PASS" : "FAIL"} · {test.label}</span><span>Expected {test.expected} · Got {test.actual}</span></div>)}</div>}</div></details>
      <footer className="footer"><span>Experian Shield helps you pause. It cannot prove a message is genuine.</span><div className="footer-links"><a href="/help">Need help now?</a><a href="https://www.cybercrime.gov.in/" target="_blank" rel="noreferrer">India cybercrime reporting <ExternalLink size={14} /></a></div></footer>
    </main>
  );
}
