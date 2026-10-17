import Link from "next/link";

export const metadata = {title:"Signed ingest docs · PromiseGuard"};

const links = [
  ["Scenario catalog", "/demo/scenarios"],
  ["Signed ingest", "/demo/docs"],
  ["Evaluation", "/demo/eval"],
  ["Integrations", "/demo/integrations"],
  ["Notifications", "/demo/notifications"]
] as const;

const curlExample = [
  "BODY='{\"version\":\"2026-10-01\",\"eventId\":\"evt_demo_001\",\"organizationId\":\"org_demo\",\"connectorId\":\"helpdesk_demo\",\"conversationId\":\"conv_2048\",\"storeTimezone\":\"America/New_York\",\"occurredAt\":\"2026-10-13T13:00:00.000Z\",\"messages\":[{\"id\":\"msg_1\",\"role\":\"agent\",\"channel\":\"email\",\"body\":\"I will refund $48 today.\",\"createdAt\":\"2026-10-13T13:00:00.000Z\"}],\"hints\":{\"customerId\":\"cus_demo\",\"orderIds\":[\"FH-2081\"]}}'",
  "TIMESTAMP=$(date +%s)",
  "SIGNATURE=$(printf '%s' \"$TIMESTAMP.$BODY\" | openssl dgst -sha256 -hmac \"$INGEST_VALIDATOR_SECRET\" -hex | sed 's/^.* //')",
  "",
  "curl -i https://YOUR_DEPLOYMENT/api/ingest/validate \\",
  "  -H 'content-type: application/json' \\",
  "  -H \"x-promiseguard-timestamp: $TIMESTAMP\" \\",
  "  -H \"x-promiseguard-signature: $SIGNATURE\" \\",
  "  --data \"$BODY\""
].join("\n");

export default function IngestDocs() {
  return <main className="content" style={{paddingTop:64,maxWidth:1180,margin:"0 auto"}}>
    <nav aria-label="Demo resources" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:44}}>
      <Link className="button secondary" href="/demo">← Demo</Link>
      {links.map(([label,href])=><Link key={href} className="button secondary" href={href} aria-current={href==="/demo/docs"?"page":undefined}>{label}</Link>)}
    </nav>

    <div className="eyebrow">Developer docs · contract 2026-10-01</div>
    <h1 style={{maxWidth:900}}>Validate signed conversation events.</h1>
    <p className="lede">The validator checks freshness, HMAC authenticity, and the versioned message envelope. A successful response validates the payload only; it does not store, queue, or forward customer data.</p>

    <aside role="note" style={{margin:"38px 0",padding:24,border:"1px solid #e6c878",borderRadius:14,background:"#fff8e8"}}>
      <strong style={{display:"block",marginBottom:8}}>Deployment truth: built, not deployed for live ingestion</strong>
      <p style={{margin:0,lineHeight:1.55,color:"#665830"}}>If <code>INGEST_VALIDATOR_SECRET</code> is absent, this demo intentionally returns <code>503</code> with <code style={{overflowWrap:"anywhere"}}>{JSON.stringify({error:"not_configured",message:"Live ingestion is disabled in this demo."})}</code>. No queue, database write, replay worker, or live connector is attached. Replays inside the five-minute timestamp tolerance are not detected because this demo has no nonce or idempotency store.</p>
    </aside>

    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(310px,100%),1fr))",gap:18}}>
      <section className="panel" style={{padding:24}}>
        <div className="eyebrow">Endpoint</div>
        <h2 style={{margin:"12px 0",overflowWrap:"anywhere"}}><code>POST /api/ingest/validate</code></h2>
        <p style={{color:"#60726c",lineHeight:1.55}}>Content type must be JSON. Requests are accepted only when the Unix timestamp is within five minutes of server time.</p>
      </section>
      <section className="panel" style={{padding:24}}>
        <div className="eyebrow">Signature</div>
        <h2 style={{margin:"12px 0"}}><code>HMAC-SHA256</code></h2>
        <p style={{color:"#60726c",lineHeight:1.55}}>Sign the exact UTF-8 request bytes as <code>{"<timestamp>.<raw-body>"}</code>. Send the lowercase hexadecimal digest.</p>
      </section>
    </div>

    <section aria-labelledby="headers" style={{marginTop:50}}>
      <h2 id="headers" style={{fontSize:30,letterSpacing:"-.035em"}}>Required headers</h2>
      <div className="panel" role="region" aria-label="Required request headers" tabIndex={0} style={{overflowX:"auto"}}>
        <table aria-labelledby="headers" style={{width:"100%",minWidth:640,borderCollapse:"collapse",textAlign:"left"}}>
          <thead><tr style={{background:"#f8faf9"}}><th scope="col" style={{padding:16}}>Header</th><th scope="col" style={{padding:16}}>Value</th><th scope="col" style={{padding:16}}>Purpose</th></tr></thead>
          <tbody>
            {[["content-type","application/json","Payload media type."],["x-promiseguard-timestamp","Unix seconds","Five-minute timestamp tolerance; this alone does not prevent in-window replay."],["x-promiseguard-signature","64-character hex","HMAC of timestamp plus exact raw body."]].map(([name,value,note])=><tr key={name} style={{borderTop:"1px solid #edf1ef"}}>
              <th scope="row" style={{padding:16,fontWeight:500}}><code>{name}</code></th><td style={{padding:16,fontWeight:700}}>{value}</td><td style={{padding:16,color:"#60726c"}}>{note}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </section>

    <section aria-labelledby="example" style={{marginTop:50}}>
      <h2 id="example" style={{fontSize:30,letterSpacing:"-.035em"}}>Runnable request shape</h2>
      <pre role="region" aria-label="curl signing example" tabIndex={0} style={{background:"#10231f",color:"#d4e3df",padding:24,borderRadius:14,overflowX:"auto",fontSize:13,lineHeight:1.65}}><code>{curlExample}</code></pre><p style={{fontSize:12,color:"#52645e"}}>Run this only in a trusted local shell. Depending on the operating system, expanded command arguments may be visible to other local users.</p>
    </section>

    <section aria-labelledby="responses" style={{marginTop:50}}>
      <h2 id="responses" style={{fontSize:30,letterSpacing:"-.035em"}}>Response contract</h2>
      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(230px,100%),1fr))",gap:12}}>
        {[["200","Valid envelope","Returns valid: true, an advisory deterministic idempotency key, and stored: false; the demo does not enforce deduplication."],["401","Stale or invalid","Timestamp is outside the timestamp tolerance or signature comparison failed."],["422","Invalid contract","Schema validation failed; issues identify rejected fields."],["503","Not configured","Live ingestion is disabled because no validator secret is configured."]].map(([code,title,body])=><article key={code} style={{background:"#fff",border:"1px solid #dfe7e4",borderRadius:12,padding:20}}>
          <code style={{fontSize:20,fontWeight:800,color:code==="200"?"#0e6f54":"#a15c2a"}}>{code}</code><h3 style={{margin:"10px 0 6px"}}>{title}</h3><p style={{color:"#60726c",lineHeight:1.5,margin:0}}>{body}</p>
        </article>)}
      </div>
    </section>

    <section aria-labelledby="fields" style={{marginTop:50}}>
      <h2 id="fields" style={{fontSize:30,letterSpacing:"-.035em"}}>Envelope constraints</h2>
      <div className="checks">
        {["version is exactly 2026-10-01","eventId and organizationId are required","occurredAt and message createdAt are ISO datetimes","at least one message is required","role: customer, bot, agent, or system","channel: email, chat, sms, or social","message body maximum: 50,000 characters","hints are optional"].map(item=><div key={item}>✓ <b>{item}</b><span>Validator-enforced</span></div>)}
      </div><p style={{color:"#60726c"}}>Contract semantics: hints are optional resolution aids, not authoritative customer or order identities.</p>
    </section>
  </main>;
}
