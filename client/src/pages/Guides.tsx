import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeAlert, CheckCircle2, CircleHelp, ExternalLink, Search, ShieldCheck } from "lucide-react";
import { findScamGuide, scamGuides } from "../../../shared/scamGuides";
import "../guides.css";

export default function Guides({ slug }: { slug?: string }) {
  const [query, setQuery] = useState("");
  const guide = slug ? findScamGuide(slug) : undefined;
  const term = query.trim().toLowerCase();
  const visibleGuides = useMemo(() => scamGuides.filter(item =>
    !term || `${item.title} ${item.shortTitle} ${item.subtitle} ${item.summary} ${item.warningSigns.join(" ")}`.toLowerCase().includes(term)
  ), [term]);

  if (slug && !guide) {
    return <main className="guide-shell"><a className="guide-back" href="/guides"><ArrowLeft size={17}/>All scam guides</a><section className="guide-not-found"><h1>That guide isn’t here</h1><p>Choose one of the three scam patterns we cover.</p><a className="guide-button" href="/guides">Browse guides <ArrowRight size={17}/></a></section></main>;
  }

  if (guide) {
    return (
      <main className={`guide-shell guide-detail accent-${guide.accent}`}>
        <header className="guide-nav"><a className="guide-brand" href="/"><ShieldCheck size={20}/>Experian Shield</a><a className="guide-back" href="/guides"><ArrowLeft size={16}/>All guides</a></header>
        <div className="guide-detail-hero">
          <span className="guide-kicker">SCAM GUIDE {guide.number} · {guide.shortTitle.toUpperCase()}</span>
          <h1>{guide.title}</h1>
          <p>{guide.subtitle}</p>
        </div>
        <div className="guide-detail-layout">
          <div className="guide-main-column">
            <section className="guide-content-card"><span className="guide-label">WHAT MAY BE HAPPENING</span><p className="guide-summary">{guide.summary}</p><div className="pressure-note"><BadgeAlert size={21}/><span><b>The pressure tactic</b>{guide.pressure}</span></div></section>
            <section className="guide-content-card"><h2>Pause if you notice</h2><ul className="warning-list">{guide.warningSigns.map(sign => <li key={sign}><span aria-hidden="true">!</span>{sign}</li>)}</ul></section>
            <section className="safer-move-card"><span className="guide-label">A SAFER NEXT STEP</span><p>{guide.saferMove}</p><div className="safety-pills"><span><CheckCircle2 size={16}/>Don’t share an OTP or PIN</span><span><CheckCircle2 size={16}/>Use a number you found yourself</span></div></section>
          </div>
          <aside className="guide-side-column">
            <section className="sample-card"><span className="guide-label">SAMPLE MESSAGE</span><blockquote>{guide.example}</blockquote><p>This is an example only. Real messages can look different.</p><a className="guide-button" href={`/?message=${encodeURIComponent(guide.example)}`}>Check this sample <ArrowRight size={17}/></a></section>
            <section className="guide-small-card"><h2>Need help now?</h2><p>If you have paid or shared information, take calm steps to secure your account and ask for help.</p><a href="/help">See what to do next <ArrowRight size={16}/></a></section>
            <a className="official-link" href="https://www.cybercrime.gov.in/" target="_blank" rel="noreferrer">India cybercrime reporting <ExternalLink size={14}/></a>
          </aside>
        </div>
        <footer className="guide-footer"><span>Independent educational project—not affiliated with Experian. Guidance is not proof of who contacted you.</span><a href="/">Check a message <ArrowRight size={15}/></a></footer>
      </main>
    );
  }

  return (
    <main className="guide-shell guide-index">
      <header className="guide-nav"><a className="guide-brand" href="/"><ShieldCheck size={20}/>Experian Shield</a><a className="guide-back" href="/"><ArrowLeft size={16}/>Back to checker</a></header>
      <section className="guide-index-hero"><span className="guide-kicker">THE PRESSURE PLAYBOOK</span><h1>Know the trick.<br/><em>Take back a moment.</em></h1><p>Short, practical guides for the three scam approaches Experian Shield checks. Learn the warning signs, then try a sample in the checker.</p>
        <label className="guide-search"><Search size={19}/><span className="sr-only">Search the scam guides</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search KYC, parcel, police…" /></label>
      </section>
      <section className="guide-card-grid" aria-label="Scam guides">
        {visibleGuides.map(item => <a className={`guide-card card-${item.accent}`} href={`/guides/${item.slug}`} key={item.slug}>
          <div className="guide-card-top"><span className="guide-number">{item.number}</span><span className="guide-card-tag">{item.shortTitle}</span></div>
          <h2>{item.title}</h2><p>{item.subtitle}</p><span className="guide-card-link">Read the guide <ArrowRight size={17}/></span>
        </a>)}
        {visibleGuides.length === 0 && <p className="guide-empty">No guide matches that search. Try “bank”, “parcel”, or “police”.</p>}
      </section>
      <section className="guide-help-banner"><div><CircleHelp size={25}/><span><b>Already paid or shared details?</b><small>There are calm, practical steps you can take now.</small></span></div><a className="guide-button" href="/help">Get help now <ArrowRight size={17}/></a></section>
      <footer className="guide-footer"><span>Independent educational project—not affiliated with Experian. Message content isn’t stored by the checker.</span><a href="/">Go to the checker <ArrowRight size={15}/></a></footer>
    </main>
  );
}
