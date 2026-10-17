import type { DisplayStatus,Factors,Scenario } from "./contracts";

const inactive=new Set<Factors["lifecycle"]>(["lapsed_condition_unmet","released_by_customer","superseded","closed"]);
const breached=new Set<Factors["timeliness"]>(["breached_open","late","infeasible"]);

export function assertValidFactors(f:Factors):void{
 const positive=f.match!=="none";
 if((f.verifiability==="not_verifiable"||f.verifiability==="evaluation_error")&&positive)throw new Error("Unverifiable promises cannot carry an evidence match");
 if(["full","partial","under","surplus","substituted","pre_existing"].includes(f.match)&&f.resolution!=="resolved")throw new Error("Matched evidence requires a resolved target");
 if(["full","surplus"].includes(f.match)&&!["on_time","late"].includes(f.timeliness))throw new Error("Fulfilled evidence must be on time or late");
 if(f.match==="pre_existing"&&!["completed_claim","restatement"].includes(f.assertionKind))throw new Error("Pre-existing evidence cannot fulfill a future promise");
 if(["on_time","late"].includes(f.timeliness)&&!positive)throw new Error("On-time or late requires positive evidence");
}
export function deriveDisplayStatus(f:Factors):DisplayStatus{
 assertValidFactors(f);
 if(f.verifiability==="evaluation_error")return "System issue";
 if(f.disposition==="false_positive_extraction")return "Closed";
 if(f.extraction==="auto_low_confidence"||f.resolution!=="resolved"||f.authorization==="needs_review"||f.conditionState==="unknowable")return "Needs review";
 if(f.authorization==="violation")return "Policy breach";
 if(inactive.has(f.lifecycle))return "Closed";
 if(f.verifiability==="not_verifiable")return "Can't verify";
 if(f.match==="substituted"&&f.disposition==="accepted_substitution")return "Kept";
 if((["partial","under","substituted"].includes(f.match)&&breached.has(f.timeliness))||(f.match==="none"&&["breached_open","infeasible"].includes(f.timeliness)))return "Broken";
 if(f.match==="surplus")return "Over-delivered";
 if(f.match==="full"&&f.timeliness==="late")return "Kept late";
 if(f.match==="full"&&f.timeliness==="on_time")return "Kept";
 if(f.match==="pre_existing")return "Already done";
 return "On track";
}
export function evaluateScenario(s:Scenario):Scenario&{display:DisplayStatus}{
 const display=deriveDisplayStatus(s.factors);
 if(display!==s.expectedDisplay)throw new Error(`${s.id}: expected ${s.expectedDisplay}, got ${display}`);
 if(s.sourceSpan&&!s.transcript.includes(s.sourceSpan))throw new Error(`${s.id}: missing source span`);
 return {...s,display};
}
export function summarize(items:Scenario[]){
 const rows=items.map(evaluateScenario),open=rows.filter(s=>s.incident&&["Broken","Policy breach","Over-delivered"].includes(s.display));
 const total=(direction:string)=>open.filter(s=>s.amount?.direction===direction).reduce((n,s)=>n+Number(s.amount?.amountMinor??0),0);
 return {tracked:rows.length,openIncidents:open.length,kept:rows.filter(s=>["Kept","Already done"].includes(s.display)).length,review:rows.filter(s=>s.display==="Needs review").length,blindSpots:rows.filter(s=>s.display==="Can't verify").length,owedMinor:String(total("owed_to_customer")),excessMinor:String(total("paid_beyond_promise"))};
}
