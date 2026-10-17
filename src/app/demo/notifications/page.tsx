import Link from "next/link";
import {scenarios} from "@/lib/scenarios";

export const metadata = {title:"Notification previews · PromiseGuard"};

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

export default function NotificationPreviews() {
  const scenario=scenarios.find(item=>item.id==="S02");
  if(!scenario) throw new Error("Required authored scenario S02 is missing");
  if(!scenario.amount) throw new Error("Required authored scenario S02 amount is missing");
  const amount=new Intl.NumberFormat("en-US",{style:"currency",currency:scenario.amount.currency}).format(Number(scenario.amount.amountMinor)/100);
  const incidentLabel=scenario.incident?.replaceAll("_"," ") ?? "promise review";
  return <main className="content" style={{paddingTop:64,maxWidth:1180,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/notifications"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Notification previews · simulated</div>
    <h1 style={{maxWidth:900}}>Useful alerts, with no delivery claim.</h1>
    <p className="lede">These are static product previews based on authored scenario S02. No Slack workspace or email service is connected, and no message shown here has been sent.</p>

    <aside role="note" style={{margin:"36px 0",padding:"16px 20px",background:"#fff1d5",color:"#6e531d",border:"1px solid #ead18e",borderRadius:12,fontWeight:750}}>
      PREVIEW ONLY · NOT SENT · no recipient data leaves this page
    </aside>

    <section aria-label="Notification previews" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(330px,100%),1fr))",gap:24}}>
      <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:16,overflow:"hidden",boxShadow:"0 18px 48px #1d4d3e12"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,padding:"16px 20px",background:"#4a154b",color:"#fff"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}><span aria-hidden="true" style={{fontSize:22}}>◆</span><h2 style={{fontSize:18,margin:0}}>Slack preview</h2></div>
          <span style={{fontSize:11,fontWeight:800,background:"#ffffff22",padding:"5px 8px",borderRadius:99}}>NOT SENT</span>
        </header>
        <div style={{padding:22}}>
          <div style={{display:"flex",gap:12}}>
            <div aria-hidden="true" style={{width:40,height:40,borderRadius:9,display:"grid",placeItems:"center",background:"#0e6f54",color:"#fff",fontWeight:800}}>P</div>
            <div style={{minWidth:0}}>
              <p style={{margin:"0 0 8px"}}><b>PromiseGuard</b> <span style={{fontSize:12,color:"#52645e"}}>APP · preview</span></p>
              <p style={{lineHeight:1.55,margin:"0 0 14px"}}><b style={{textTransform:"capitalize"}}>{scenario.severity}: {incidentLabel}</b><br/>{scenario.agent} · {amount} · {scenario.summary}</p>
              <div style={{borderLeft:"4px solid #d64e45",background:"#f8faf9",padding:14,borderRadius:6}}>
                <b>{scenario.id} · {scenario.title}</b>
                <p style={{color:"#60726c",margin:"7px 0"}}>“{scenario.sourceSpan}”</p>
                <span className={"pill "+scenario.expectedDisplay.toLowerCase().replaceAll(" ","-")}>{scenario.expectedDisplay}</span>
              </div>
              <div style={{display:"flex",gap:8,marginTop:16,flexWrap:"wrap"}}><span style={{padding:"9px 12px",fontSize:12,border:"1px dashed #60726c",borderRadius:9,opacity:.72,cursor:"not-allowed"}}>Review evidence (preview)</span><span style={{padding:"9px 12px",fontSize:12,border:"1px dashed #60726c",borderRadius:9,opacity:.72,cursor:"not-allowed"}}>Assign owner (preview)</span></div>
            </div>
          </div>
        </div>
        <footer style={{padding:"13px 20px",background:"#fff8e8",color:"#6e531d",fontSize:12}}><b>Simulation:</b> buttons are illustrative; no Slack API is connected.</footer>
      </article>

      <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:16,overflow:"hidden",boxShadow:"0 18px 48px #1d4d3e12"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,padding:"16px 20px",background:"#f0f4f2"}}>
          <h2 style={{fontSize:18,margin:0}}>Email preview</h2><span style={{fontSize:11,fontWeight:800,background:"#fff1d5",color:"#6e531d",padding:"5px 8px",borderRadius:99}}>NOT SENT</span>
        </header>
        <div style={{padding:22}}>
          <dl style={{display:"grid",gridTemplateColumns:"64px minmax(0,1fr)",gap:"8px 12px",paddingBottom:18,borderBottom:"1px solid #e4eae8",margin:0,fontSize:13}}>
            <dt style={{color:"#52645e"}}>From</dt><dd style={{margin:0,overflowWrap:"anywhere"}}>PromiseGuard preview &lt;preview@example.invalid&gt;</dd>
            <dt style={{color:"#52645e"}}>To</dt><dd style={{margin:0,overflowWrap:"anywhere"}}>Operations team (placeholder)</dd>
            <dt style={{color:"#52645e"}}>Subject</dt><dd style={{margin:0,fontWeight:750,overflowWrap:"anywhere",textTransform:"capitalize"}}>[{scenario.severity}] {incidentLabel} needs evidence review</dd>
          </dl>
          <div style={{padding:"26px 8px 10px"}}>
            <div className="brand"><span>P</span>PromiseGuard</div>
            <h3 style={{fontSize:26,letterSpacing:"-.035em",marginTop:28}}>{scenario.title}</h3>
            <p style={{lineHeight:1.65,color:"#405750"}}>Scenario <b>{scenario.id}</b> concerns {amount}. {scenario.summary} The authored fixture source span is “{scenario.sourceSpan}”</p>
            <div style={{background:"#fff1ef",border:"1px solid #edc5bf",borderRadius:10,padding:16,margin:"20px 0"}}>
              <b>Suggested operator action</b>
              <p style={{margin:"7px 0 0",color:"#604944",lineHeight:1.55}}>Review the {scenario.action.replaceAll("_"," ")} evidence, confirm the order and payment rail, then correct the customer record or satisfy the promise.</p>
            </div>
            <span style={{display:"inline-flex",padding:"12px 16px",border:"1px dashed #60726c",borderRadius:9,opacity:.72,cursor:"not-allowed"}}>Review evidence (preview)</span>
            <p style={{fontSize:11,color:"#52645e",marginTop:28}}>Preview generated from authored synthetic data. This message was not delivered.</p>
          </div>
        </div>
        <footer style={{padding:"13px 20px",background:"#fff8e8",color:"#6e531d",fontSize:12}}><b>Simulation:</b> recipient, sender, and CTA are placeholders.</footer>
      </article>
    </section>

    <section aria-labelledby="delivery-gates" style={{marginTop:54}}>
      <div className="eyebrow">Before real delivery</div>
      <h2 id="delivery-gates" style={{fontSize:32,letterSpacing:"-.035em"}}>Required controls</h2>
      <div className="checks" style={{maxWidth:"none"}}>
        {["Explicit workspace/domain authorization","Recipient allowlists and test mode","Deduplication and idempotency","Severity and quiet-hour routing","PII minimization and redaction","Unsubscribe and preference handling","Delivery receipts and retry policy","Audit record linking alert to evidence"].map(item=><div key={item}>○ <b>{item}</b><span>Not implemented in this demo</span></div>)}
      </div>
    </section>
  </main>;
}
