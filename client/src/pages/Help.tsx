import { ArrowLeft, ArrowRight, ExternalLink, HandHeart, LockKeyhole, PhoneCall, ShieldCheck } from "lucide-react";
import "../guides.css";

const actions = [
  { icon: PhoneCall, title: "1. Stop the pressure", text: "End the call or chat when safe. Do not transfer more money, share another code, or install anything the caller asks you to install." },
  { icon: LockKeyhole, title: "2. Contact your bank now", text: "Use the official app or a number from your bank card or independently opened website. Tell them what happened and ask how to secure the account, card, or payment." },
  { icon: HandHeart, title: "3. Bring in someone you trust", text: "Tell a family member or trusted person. You do not have to handle a threatening or confusing call alone." },
  { icon: ShieldCheck, title: "4. Keep useful evidence", text: "Save message screenshots, call details, payment references, and receipts. Do not forward private codes or passwords to anyone." },
];

export default function Help() {
  return (
    <main className="guide-shell help-page">
      <header className="guide-nav"><a className="guide-brand" href="/"><ShieldCheck size={20}/>Experian Shield</a><a className="guide-back" href="/guides"><ArrowLeft size={16}/>Scam guides</a></header>
      <section className="help-hero"><span className="guide-kicker">NO BLAME. TAKE ONE STEP AT A TIME.</span><h1>If you already<br/><em>paid or shared details</em></h1><p>It can happen under pressure. Focus on protecting yourself now, not on blaming yourself.</p></section>
      <section className="help-actions" aria-label="Steps to take now">{actions.map(({ icon: Icon, title, text }) => <article className="help-action" key={title}><span className="help-action-icon"><Icon size={22}/></span><div><h2>{title}</h2><p>{text}</p></div></article>)}</section>
      <section className="help-alert"><h2>If you may have lost money</h2><p>Contact your bank immediately through an official channel and report the incident using the Government of India cybercrime portal. If you feel in immediate danger, contact local emergency services or someone nearby you trust.</p><a className="guide-button" href="https://www.cybercrime.gov.in/" target="_blank" rel="noreferrer">Open cybercrime.gov.in <ExternalLink size={16}/></a></section>
      <section className="help-reminder"><ShieldCheck size={23}/><p>Never share an OTP, PIN, or password. For any callback, find the official contact yourself—don’t use a number or link supplied by the person who contacted you.</p></section>
      <footer className="guide-footer"><span>Independent project—not affiliated with Experian. Not an emergency service or official investigation.</span><a href="/">Check another message <ArrowRight size={15}/></a></footer>
    </main>
  );
}
