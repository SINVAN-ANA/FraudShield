import { describe, expect, it } from "vitest";
import { analyzeRuleBased, samples } from "../shared/fraud";
import { analyzeMessage, parseAnalysis } from "./analyzer";

const good = {
  risk_level: "LIKELY_SCAM",
  confidence: 91,
  scam_signals: ["Threatens arrest", "Demands payment"],
  explanation: "This message threatens arrest and demands money. Those are strong warning signs.",
  next_step: "Hang up and verify using an official number you find yourself.",
};

function fakeFetch(body: unknown, status = 200): typeof fetch {
  return (async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })) as typeof fetch;
}

describe("Fraud Shield built-in examples (rule-based engine)", () => {
  it.each(samples)("$label: returns expected $expected verdict", ({ input, expected }) => {
    expect(analyzeRuleBased(input).risk_level).toBe(expected);
  });
});

describe("LLM analyzer integration and fallback", () => {
  it("accepts a valid LLM result and identifies the engine", async () => {
    const result = await analyzeMessage("A suspicious message", {
      baseUrl: "https://example.test", apiKey: "test-only",
      fetcher: fakeFetch({ choices: [{ message: { content: JSON.stringify(good) } }] }),
    });
    expect(result.engine).toBe("LLM");
    expect(result.risk_level).toBe("LIKELY_SCAM");
    expect(result.confidence).toBe(91);
  });

  it("falls back when the LLM returns malformed output", async () => {
    const input = "CBI says digital arrest, don't tell anyone and transfer money now";
    const result = await analyzeMessage(input, {
      baseUrl: "https://example.test", apiKey: "test-only",
      fetcher: fakeFetch({ choices: [{ message: { content: "not json" } }] }),
    });
    expect(result.engine).toBe("rule-based");
    expect(result.risk_level).toBe(analyzeRuleBased(input).risk_level);
  });

  it("falls back when the AI service returns a failure", async () => {
    const result = await analyzeMessage(samples[1].input, {
      baseUrl: "https://example.test", apiKey: "test-only", fetcher: fakeFetch({ error: "unavailable" }, 503),
    });
    expect(result.engine).toBe("rule-based");
    expect(result.risk_level).toBe("LIKELY_SCAM");
  });

  it("uses the detector without credentials", async () => {
    const result = await analyzeMessage(samples[2].input, { baseUrl: "", apiKey: "" });
    expect(result.engine).toBe("rule-based");
    expect(result.risk_level).toBe("LIKELY_SCAM");
  });

  it("rejects invalid structured output", () => {
    expect(parseAnalysis({ ...good, confidence: 101 })).toBeNull();
    expect(parseAnalysis({ ...good, explanation: "One. Two. Three." })).toBeNull();
  });
});
