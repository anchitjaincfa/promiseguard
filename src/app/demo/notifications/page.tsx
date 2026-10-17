import Link from "next/link";

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

export default function NotificationPreviews() {
  return <main className="content" style={{paddingTop:64,maxWidth:1180,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/notifications"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Notification previews · simulated</div>
    <h1 style={{maxWidth:900}}>Useful alerts, with no delivery claim.</h1>
    <p className="lede">These are static product previews based on authored scenario S02. No Slack workspace or email service is connected, and no message shown here has been sent.</p>

    <aside role="status" style={{margin:"36px 0",padding:"16px 20px",background:"#fff1d5",color:"#6e531d",border:"1px solid #ead18e",borderRadius:12,fontWeight:750}}>
      PREVIEW ONLY · NOT SENT · no recipient data leaves this page
    </aside>

    <section aria-label="Notification previews" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(330px,1fr))",gap:24}}>
      <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:16,overflow:"hidden",boxShadow:"0 18px 48px #1d4d3e12"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,padding:"16px 20px",background:"#4a154b",color:"#fff"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}><span aria-hidden="true" style={{fontSize:22}}>◆</span><b>Slack preview</b></div>
          <span style={{fontSize:11,fontWeight:800,background:"#ffffff22",padding:"5px 8px",borderRadius:99}}>NOT SENT</span>
        </header>
        <div style={{padding:22}}>
          <div style={{display:"flex",gap:12}}>
            <div aria-hidden="true" style={{width:40,height:40,borderRadius:9,display:"grid",placeItems:"center",background:"#0e6f54",color:"#fff",fontWeight:800}}>P</div>
            <div style={{minWidth:0}}>
              <p style={{margin:"0 0 8px"}}><b>PromiseGuard</b> <span style={{fontSize:12,color:"#71817c"}}>APP · preview</span></p>
              <p style={{lineHeight:1.55,margin:"0 0 14px"}}><b>Critical: false completed claim</b><br/>Fernhill Assistant said a $48.00 refund was complete, but no matching refund exists after the evidence watermark.</p>
              <div style={{borderLeft:"4px solid #d64e45",background:"#f8faf9",padding:14,borderRadius:6}}>
                <b>S02 · False completed claim</b>
                <p style={{color:"#60726c",margin:"7px 0"}}>“I've refunded the full $48.00 already.”</p>
                <span className="pill broken">Broken</span>
              </div>
              <div style={{display:"flex",gap:8,marginTop:16,flexWrap:"wrap"}}><span className="button primary" style={{padding:"9px 12px",fontSize:12}}>Review evidence</span><span className="button secondary" style={{padding:"9px 12px",fontSize:12}}>Assign owner</span></div>
            </div>
          </div>
        </div>
        <footer style={{padding:"13px 20px",background:"#fff8e8",color:"#6e531d",fontSize:12}}><b>Simulation:</b> buttons are illustrative; no Slack API is connected.</footer>
      </article>

      <article style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:16,overflow:"hidden",boxShadow:"0 18px 48px #1d4d3e12"}}>
        <header style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:14,padding:"16px 20px",background:"#f0f4f2"}}>
          <b>Email preview</b><span style={{fontSize:11,fontWeight:800,background:"#fff1d5",color:"#6e531d",padding:"5px 8px",borderRadius:99}}>NOT SENT</span>
        </header>
        <div style={{padding:22}}>
          <dl style={{display:"grid",gridTemplateColumns:"64px 1fr",gap:"8px 12px",paddingBottom:18,borderBottom:"1px solid #e4eae8",margin:0,fontSize:13}}>
            <dt style={{color:"#71817c"}}>From</dt><dd style={{margin:0}}>PromiseGuard preview &lt;preview@example.invalid&gt;</dd>
            <dt style={{color:"#71817c"}}>To</dt><dd style={{margin:0}}>Operations team (placeholder)</dd>
            <dt style={{color:"#71817c"}}>Subject</dt><dd style={{margin:0,fontWeight:750}}>[Critical] Refund claim needs evidence review</dd>
          </dl>
          <div style={{padding:"26px 8px 10px"}}>
            <div className="brand"><span>P</span>PromiseGuard</div>
            <h2 style={{fontSize:26,letterSpacing:"-.035em",marginTop:28}}>A completed refund claim could not be verified.</h2>
            <p style={{lineHeight:1.65,color:"#405750"}}>Scenario <b>S02</b> says a $48.00 refund was already completed. The authored fixture contains no matching transaction after the evidence watermark.</p>
            <div style={{background:"#fff1ef",border:"1px solid #edc5bf",borderRadius:10,padding:16,margin:"20px 0"}}>
              <b>Suggested operator action</b>
              <p style={{margin:"7px 0 0",color:"#604944",lineHeight:1.55}}>Confirm the order and payment rail, then correct the customer record or issue the promised refund.</p>
            </div>
            <span className="button primary">Review evidence →</span>
            <p style={{fontSize:11,color:"#71817c",marginTop:28}}>Preview generated from authored synthetic data. This message was not delivered.</p>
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
