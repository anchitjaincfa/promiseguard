import Link from "next/link";
import {scenarios} from "@/lib/scenarios";

export const metadata = {title:"Evaluation detail · PromiseGuard"};

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

export default function EvaluationDetail() {
  const incidents=scenarios.filter(s=>s.incident!==null).length;
  const review=scenarios.filter(s=>s.expectedDisplay==="Needs review").length;
  const blindSpots=scenarios.filter(s=>s.expectedDisplay==="Can't verify").length;
  const statuses=[...new Set(scenarios.map(s=>s.expectedDisplay))].length;

  return <main className="content" style={{paddingTop:64,maxWidth:1180,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/eval"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Evaluation detail · authored synthetic · n={scenarios.length}</div>
    <h1 style={{maxWidth:960}}>A specification suite, not an accuracy claim.</h1>
    <p className="lede">This report describes an authored synthetic corpus of <b>n={scenarios.length}</b>. It demonstrates expected behavior on named fixtures. It does not estimate precision, recall, production reliability, model accuracy, or customer impact.</p>

    <section aria-label="Corpus summary" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(190px,100%),1fr))",gap:14,margin:"50px 0"}}>
      {[[scenarios.length,"Authored cases"],[statuses,"Display states"],[incidents,"Expected incident histories"],[review,"Human-review cases"],[blindSpots,"Declared blind spots"]].map(([value,label])=><article key={label} style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:12,padding:20}}>
        <strong style={{display:"block",fontSize:32}}>{value}</strong><span style={{color:"#60726c",fontSize:13}}>{label}</span>
      </article>)}
    </section>

    <section aria-label="Interpretation" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(300px,100%),1fr))",gap:18}}>
      <article style={{background:"#eaf8f1",border:"1px solid #baddcc",borderRadius:14,padding:26}}>
        <div className="eyebrow">What it supports</div>
        <h2 style={{fontSize:26}}>Contract-level confidence</h2>
        <ul style={{paddingLeft:20,lineHeight:1.8,color:"#405750"}}>
          <li>All named examples parse against the typed scenario schema.</li>
          <li>Expected status precedence is executable and reviewable.</li>
          <li>Directional money totals distinguish owed from excess.</li>
          <li>Timing, lifecycle, ambiguity, and retraction edges are represented.</li>
        </ul>
      </article>
      <article style={{background:"#fff1ef",border:"1px solid #edc5bf",borderRadius:14,padding:26}}>
        <div className="eyebrow" style={{color:"#a63b31"}}>What it does not support</div>
        <h2 style={{fontSize:26}}>Real-world performance claims</h2>
        <ul style={{paddingLeft:20,lineHeight:1.8,color:"#604944"}}>
          <li>No production conversations were sampled.</li>
          <li>No annotator agreement or confidence interval was measured.</li>
          <li>No load, latency, drift, or adversarial benchmark was run.</li>
          <li>No live connector delivery or notification delivery was tested.</li>
        </ul>
      </article>
    </section>

    <section aria-labelledby="coverage" style={{marginTop:54}}>
      <div className="eyebrow">Coverage map</div>
      <h2 id="coverage" style={{fontSize:32,letterSpacing:"-.035em"}}>Authored behaviors in n={scenarios.length}</h2>
      <div className="checks" style={{maxWidth:"none"}}>
        {[
          ["Promise matching","full, partial, under, surplus, substitution, pre-existing"],
          ["Timing","not due, on time, late, breached, infeasible"],
          ["Lifecycle","active, superseded, released, closed"],
          ["Authorization","authorized, review required, violation"],
          ["Verification","verifiable, blind spot, evaluator error"],
          ["Assertion type","future promise, completed claim, restatement"],
          ["Conditions","none and met"],
          ["Evidence changes","backdated observation and retraction"],
          ["Money direction","owed to customer and paid beyond promise"],
          ["Human judgment","ambiguous resolution and manager review"]
        ].map(([title,detail])=><div key={title} style={{gridTemplateColumns:"auto minmax(0,1fr)"}}>✓ <b>{title}</b><span style={{gridColumn:"2",overflowWrap:"anywhere"}}>{detail}</span></div>)}
      </div>
    </section>

    <section aria-labelledby="promotion" style={{marginTop:54,padding:28,background:"#10231f",color:"#fff",borderRadius:16}}>
      <div className="eyebrow" style={{color:"#70e0ba"}}>Promotion gate</div>
      <h2 id="promotion" style={{fontSize:30}}>Before calling this production-ready</h2>
      <p style={{color:"#b6c7c2",lineHeight:1.65,maxWidth:850}}>Add independently labeled real-world holdouts, measure per-class precision and recall with confidence intervals, publish error slices, test replay/idempotency and connector lag, run accessibility and load audits, and verify delivery from source event through operator notification.</p>
    </section>
  </main>;
}
