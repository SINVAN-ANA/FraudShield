export type RiskLevel = "SAFE" | "SUSPICIOUS" | "LIKELY_SCAM";
export type Analysis = {
  risk_level: RiskLevel;
  confidence: number;
  scam_signals: string[];
  explanation: string;
  next_step: string;
};

export const samples: Array<{ label: string; expected: RiskLevel; input: string }> = [
  { label: "Digital arrest call", expected: "LIKELY_SCAM", input: "This is CBI. You are under digital arrest. Stay on the call, do not tell anyone, and transfer money now to verify your account." },
  { label: "Fake SBI KYC SMS", expected: "LIKELY_SCAM", input: "SBI: Your bank KYC is expired. Update immediately or your account will be blocked. Click this link to verify your account and enter your OTP." },
  { label: "Parcel fee WhatsApp", expected: "LIKELY_SCAM", input: "Your parcel is held. Pay the pending delivery fee now using this payment link or your package will be returned." },
  { label: "Urgent family money request", expected: "LIKELY_SCAM", input: "Grandma, I'm in trouble, send money now, don't tell Dad." },
  { label: "Bank OTP safety alert", expected: "SAFE", input: "We will never ask you for your OTP. Please do not share your OTP with anyone." },
  { label: "Delivery tracking update", expected: "SAFE", input: "Your delivery is on the way. Tracking number: TRK482901. No action is needed." },
  { label: "Doctor appointment reminder", expected: "SAFE", input: "Reminder: Your appointment with Dr. Mehta is tomorrow at 10:30 AM." },
  { label: "Friend lunch message", expected: "SAFE", input: "Hey, are you free for lunch today?" },
];

const patterns: Array<[RegExp, string]> = [
  [/\b(urgent|immediately|right now|act now|within \d+|last chance|today only|now)\b/i, "Creates urgency or rushes you to act"],
  [/\b(arrest|digital arrest|police|cbi|court|legal action|warrant|blocked|suspend|freeze|penalty)\b/i, "Uses a threat or impersonates police, CBI, or an institution"],
  [/\b(don't tell|do not tell|keep (this )?secret|don't inform|do not inform|stay on the call|tell no one)\b/i, "Asks you to keep it secret or stay isolated"],
  [/\b(otp|one.?time password|pin|password|cvv|verification code)\b/i, "Mentions a request for an OTP, PIN, password, or verification code"],
  [/\b(pay|payment|transfer|send money|fee|deposit|upi|refund|account number)\b/i, "Requests money, a payment, or a transfer"],
  [/\b(kyc|sbi|bank|account)\b/i, "Claims to be about a bank account or KYC"],
  [/\b(courier|parcel|package|delivery|shipment)\b/i, "Claims there is a courier or parcel issue"],
  [/(https?:\/\/|www\.|bit\.ly|tinyurl|\.com\/[^\s]*)/i, "Contains a link that should be checked carefully"],
];

export function analyzeRuleBased(input: string): Analysis {
  const text = input.trim();
  const signals = patterns.filter(([pattern]) => pattern.test(text)).map(([, signal]) => signal);
  const directCodeRequest = /\b(send|share|tell|give|enter|confirm|provide)\b.{0,30}\b(otp|pin|password|cvv|code)\b|\b(otp|pin|password|cvv|code)\b.{0,30}\b(send|share|tell|give|enter|confirm|provide)\b/i.test(text);
  const paymentDemand = /\b(pay|payment|transfer|send money|fee|deposit|upi)\b/i.test(text);
  const threat = /\b(arrest|digital arrest|police|cbi|court|warrant|account will be blocked|account blocked)\b/i.test(text);
  const secrecy = /\b(don't tell|do not tell|keep (this )?secret|don't inform|stay on the call|tell no one)\b/i.test(text);
  const url = /(https?:\/\/|www\.|bit\.ly|tinyurl|\.[a-z]{2,}\/)/i.test(text);
  const transactionalFraud = (paymentDemand && (url || /parcel|courier|delivery|fee/i.test(text))) || (directCodeRequest && /kyc|sbi|bank/i.test(text));
  const likely = threat || secrecy || transactionalFraud || (directCodeRequest && paymentDemand);
  const risk_level: RiskLevel = !text ? "SUSPICIOUS" : likely ? "LIKELY_SCAM" : signals.length >= 2 ? "SUSPICIOUS" : "SAFE";
  const confidence = risk_level === "LIKELY_SCAM" ? Math.min(98, 78 + signals.length * 3) : risk_level === "SUSPICIOUS" ? Math.min(75, 52 + signals.length * 5) : 78;
  const explanation = risk_level === "LIKELY_SCAM"
    ? "This message uses common scam pressure or asks for money or sensitive details. Treat it as unsafe until you verify it independently."
    : risk_level === "SUSPICIOUS"
      ? "This message has something worth checking carefully. Do not use its links or contact details to verify it."
      : "We did not find strong scam warning signs in this text. A result marked safe cannot prove who sent it.";
  const next_step = risk_level === "SAFE"
    ? "If it asks for money or private details later, stop and check through the official app or a number you already trust."
    : "Do not click the link, pay, or share an OTP or PIN; contact the real organisation using an official number you find yourself.";
  return { risk_level, confidence, scam_signals: signals, explanation, next_step };
}
