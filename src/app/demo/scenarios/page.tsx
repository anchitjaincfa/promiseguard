import Link from "next/link";
import {scenarios} from "@/lib/scenarios";

export const metadata = {title:"Scenario catalog · PromiseGuard"};

const tour = [
  ["01", "Start with the promise", "Read the exact support-language span that created the obligation."],
  ["02", "Inspect the evidence", "Compare commerce events, timing, policy, and allocation signals."],
  ["03", "Read the verdict", "See the deterministic display status and any incident classification."],
  ["04", "Choose the next action", "Escalate ambiguity, repair a breach, or close verified work."]
] as const;

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

export default function ScenarioCatalog() {
  return <main className="content" style={{paddingTop:64,maxWidth:1440,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/scenarios"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Scenario catalog · authored synthetic corpus</div>
    <h1 style={{maxWidth:900}}>Every hard edge should have a named example.</h1>
    <p className="lede">{scenarios.length} scenarios below are authored fixtures—not customer traffic and not a measured production accuracy set. Together they exercise promise extraction, verification, policy, money direction, lifecycle, and failure handling.</p>

    <section aria-labelledby="tour-heading" style={{marginTop:56}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"end",gap:24,flexWrap:"wrap"}}>
        <div><div className="eyebrow">Guided tour</div><h2 id="tour-heading" style={{fontSize:32,letterSpacing:"-.035em",margin:"10px 0 0"}}>How to read a case</h2></div>
        <Link className="button primary" href="/demo">Open the interactive evidence drawer →</Link>
      </div>
      <ol role="list" style={{listStyle:"none",padding:0,display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(220px,100%),1fr))",gap:14,margin:"24px 0 64px"}}>
        {tour.map(([number,title,body])=><li key={number} style={{background:"#10231f",color:"#fff",borderRadius:14,padding:24}}>
          <span style={{color:"#70e0ba",fontSize:12,fontWeight:800,letterSpacing:".12em"}}>STEP {number}</span>
          <h3 style={{margin:"14px 0 8px"}}>{title}</h3>
          <p style={{color:"#b6c7c2",lineHeight:1.55,margin:0}}>{body}</p>
        </li>)}
      </ol>
    </section>

    <section aria-labelledby="catalog-heading">
      <div style={{display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:20,flexWrap:"wrap",marginBottom:20}}>
        <div><div className="eyebrow">Golden set</div><h2 id="catalog-heading" style={{fontSize:32,letterSpacing:"-.035em",margin:"10px 0 0"}}>All scenarios</h2></div>
        <p style={{color:"#60726c",margin:0}}><b>{scenarios.length}</b> authored cases · versioned in source</p>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(310px,100%),1fr))",gap:14}}>
        {scenarios.map(s=><article key={s.id} style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:14,padding:22,display:"grid",gap:14}}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12}}>
            <code style={{fontWeight:800,color:"#0e6f54"}}>{s.id}</code>
            <span className={"pill "+s.expectedDisplay.toLowerCase().replaceAll(" ","-")}>{s.expectedDisplay}</span>
          </div>
          <div>
            <h3 style={{fontSize:18,margin:"0 0 7px"}}>{s.title}</h3>
            <p style={{color:"#60726c",lineHeight:1.5,margin:0}}>{s.summary}</p>
          </div>
          <dl style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10,margin:0}}>
            <div style={{background:"#f5f8f7",borderRadius:8,padding:10}}><dt style={{fontSize:11,color:"#52645e"}}>ACTION</dt><dd style={{fontWeight:700,margin:"4px 0 0"}}>{s.action.replaceAll("_"," ")}</dd></div>
            <div style={{background:"#f5f8f7",borderRadius:8,padding:10}}><dt style={{fontSize:11,color:"#52645e"}}>SEVERITY</dt><dd style={{fontWeight:700,margin:"4px 0 0"}}>{s.severity}</dd></div>
          </dl>
          <blockquote style={{margin:0,borderLeft:"3px solid #209474",padding:"10px 14px",background:"#f0f6f3",color:"#405750",fontSize:14,lineHeight:1.5}}>“{s.sourceSpan}”</blockquote>
          <p style={{fontSize:12,color:"#52645e",margin:0}}>{s.evidence.length} evidence item{s.evidence.length===1?"":"s"} · provenance: {s.provenance}</p>
        </article>)}
      </div>
    </section>
  </main>;
}
