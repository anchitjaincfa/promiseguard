import Link from "next/link";

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

const integrations = [
  ["Scenario fixture loader","Simulated","v2026-10-01","In-memory authored corpus powers the demo UI."],
  ["Signed ingest validator","Built—not deployed","v2026-10-01","Validates freshness, HMAC, and schema; does not store."],
  ["Shopify Admin","Planned","—","Orders, refunds, fulfillment, discounts, and store credit."],
  ["Gorgias","Planned","—","Conversation and agent-message source."],
  ["Zendesk","Planned","—","Ticket and conversation source."],
  ["Loop Returns","Planned","—","Return-label evidence and state changes."],
  ["Recharge","Planned","—","Subscription skip, pause, and cancellation evidence."],
  ["Slack delivery","Simulated","v0 preview","UI-only notification preview; nothing is sent."],
  ["Email delivery","Simulated","v0 preview","UI-only notification preview; nothing is sent."]
] as const;

const tones:Record<string,{background:string;color:string}> = {
  "Simulated":{background:"#e9effb",color:"#315fa0"},
  "Planned":{background:"#eef2f1",color:"#52645e"},
  "Built—not deployed":{background:"#fff1d5",color:"#886316"}
};

export default function Integrations() {
  return <main className="content" style={{paddingTop:64,maxWidth:1180,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/integrations"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Integration readiness</div>
    <h1 style={{maxWidth:950}}>A roadmap with the labels left on.</h1>
    <p className="lede">This demo uses authored fixtures. The matrix separates what is simulated, what exists as code but is not deployed, and what remains planned.</p>

    <section aria-label="Status legend" style={{display:"flex",gap:10,flexWrap:"wrap",margin:"38px 0 24px"}}>
      {Object.entries(tones).map(([label,tone])=><span key={label} style={{...tone,borderRadius:99,padding:"7px 11px",fontSize:12,fontWeight:800}}>{label}</span>)}
    </section>

    <section aria-labelledby="matrix-title" className="panel" style={{overflowX:"auto"}}>
      <h2 id="matrix-title" style={{position:"absolute",width:1,height:1,padding:0,margin:-1,overflow:"hidden",clip:"rect(0,0,0,0)",whiteSpace:"nowrap",border:0}}>Integration matrix</h2>
      <div style={{minWidth:780}}>
        <div style={{display:"grid",gridTemplateColumns:"1.1fr 180px 150px 2fr",gap:16,padding:"14px 20px",background:"#f8faf9",fontSize:11,fontWeight:800,color:"#72837e",letterSpacing:".06em"}}>
          <span>INTEGRATION</span><span>STATUS</span><span>API VERSION</span><span>CURRENT SCOPE</span>
        </div>
        {integrations.map(([name,status,version,scope])=><div key={name} style={{display:"grid",gridTemplateColumns:"1.1fr 180px 150px 2fr",alignItems:"center",gap:16,padding:"18px 20px",borderTop:"1px solid #edf1ef"}}>
          <b>{name}</b>
          <span style={{...tones[status],justifySelf:"start",borderRadius:99,padding:"6px 9px",fontSize:11,fontWeight:800}}>{status}</span>
          <code>{version}</code>
          <span style={{color:"#60726c",lineHeight:1.45}}>{scope}</span>
        </div>)}
      </div>
    </section>

    <section aria-labelledby="definitions" style={{marginTop:50}}>
      <div className="eyebrow">Readiness semantics</div>
      <h2 id="definitions" style={{fontSize:32,letterSpacing:"-.035em"}}>What each label commits to</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(270px,1fr))",gap:14}}>
        <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:14,padding:24}}><h3>Simulated</h3><p style={{color:"#60726c",lineHeight:1.6}}>Representative UI and deterministic fixture behavior. No third-party account, network call, or delivery path is active.</p></article>
        <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:14,padding:24}}><h3>Built—not deployed</h3><p style={{color:"#60726c",lineHeight:1.6}}>Code exists and is testable in the repository, but deployment configuration or downstream persistence is intentionally absent.</p></article>
        <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:14,padding:24}}><h3>Planned</h3><p style={{color:"#60726c",lineHeight:1.6}}>Product direction only. No claim of implementation, authorization, partner approval, or release date.</p></article>
      </div>
    </section>

    <aside role="note" style={{marginTop:50,padding:26,borderRadius:14,background:"#10231f",color:"#fff"}}>
      <strong>Contract compatibility</strong>
      <p style={{color:"#b6c7c2",lineHeight:1.6,marginBottom:0}}>The current signed envelope is <code style={{color:"#70e0ba"}}>2026-10-01</code>. Future incompatible envelope changes should receive a new version rather than silently changing this contract.</p>
    </aside>
  </main>;
}
