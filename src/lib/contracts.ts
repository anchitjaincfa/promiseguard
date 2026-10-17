import { z } from "zod";

export const provenanceSchema = z.enum(["computed", "simulated", "fixture", "live"]);
export type Provenance = z.infer<typeof provenanceSchema>;
export const lifecycleSchema = z.enum(["extracted","active","condition_pending","lapsed_condition_unmet","released_by_customer","superseded","closed"]);
export const extractionSchema = z.enum(["auto","auto_low_confidence","human_confirmed","human_edited","human_rejected"]);
export const resolutionSchema = z.enum(["resolved","ambiguous","unresolved"]);
export const authorizationSchema = z.enum(["authorized","needs_review","approved","violation"]);
export const verifiabilitySchema = z.enum(["verifiable","not_verifiable","evaluation_error"]);
export const matchSchema = z.enum(["none","partial","under","full","surplus","substituted","pre_existing"]);
export const timelinessSchema = z.enum(["not_due","due_soon","on_time","late","breached_open","infeasible"]);
export const conditionStateSchema = z.enum(["none","pending","met","unmet","unknowable"]);
export const assertionKindSchema = z.enum(["completed_claim","future_promise","restatement"]);
export const incidentTypeSchema = z.enum(["broken_promise","false_completed_claim","unauthorized_promise","over_fulfillment"]);
export const displayStatusSchema = z.enum(["System issue","Needs review","Policy breach","Closed","Can't verify","Broken","Over-delivered","Kept late","Kept","Already done","On track"]);

export const factorsSchema = z.object({
  lifecycle:lifecycleSchema, extraction:extractionSchema, resolution:resolutionSchema,
  authorization:authorizationSchema, verifiability:verifiabilitySchema, match:matchSchema,
  timeliness:timelinessSchema, conditionState:conditionStateSchema, assertionKind:assertionKindSchema,
  disposition:z.enum(["none","false_positive_extraction","accepted_substitution","decline_and_correct","accepted_risk","late_remediation","backdated_evidence"]).default("none")
});
export type Factors=z.infer<typeof factorsSchema>;
export type DisplayStatus=z.infer<typeof displayStatusSchema>;
export type IncidentType=z.infer<typeof incidentTypeSchema>;

export const scenarioSchema=z.object({
  id:z.string().regex(/^S\d{2}$/), title:z.string(), summary:z.string(),
  action:z.enum(["refund","cancel","address","reship","discount","store_credit","return_label","subscription","audit","policy","extraction"]),
  agent:z.enum(["Fernhill Assistant","Maya Chen","Theo Brooks","System"]),
  agentKind:z.enum(["ai","human","system"]), factors:factorsSchema,
  expectedDisplay:displayStatusSchema, incident:incidentTypeSchema.nullable(),
  severity:z.enum(["critical","high","medium","low","none"]),
  amount:z.object({amountMinor:z.string().regex(/^\d+$/),currency:z.string().length(3),direction:z.enum(["owed_to_customer","paid_beyond_promise"])}).nullable(),
  transcript:z.string(), sourceSpan:z.string(), evidence:z.array(z.string()),
  occurredAt:z.string(), provenance:provenanceSchema
});
export type Scenario=z.infer<typeof scenarioSchema>;

export const ingestContractSchema=z.object({
  version:z.literal("2026-10-01"),eventId:z.string().min(8),organizationId:z.string().min(2),
  connectorId:z.string().min(2),conversationId:z.string().min(2),storeTimezone:z.string().min(3),
  occurredAt:z.string().datetime(),messages:z.array(z.object({
    id:z.string(),role:z.enum(["customer","bot","agent","system"]),
    channel:z.enum(["email","chat","sms","social"]),body:z.string().max(50000),createdAt:z.string().datetime()
  })).min(1),hints:z.object({customerId:z.string().optional(),orderIds:z.array(z.string()).optional()}).optional()
});
