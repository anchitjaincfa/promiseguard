import {describe,expect,it} from "vitest";
import {deriveDisplayStatus,evaluateScenario,summarize} from "./engine";
import {scenarios} from "./scenarios";
import {scenarioSchema} from "./contracts";
describe("golden matrix",()=>{
 it("evaluates all 27 scenarios",()=>{expect(()=>scenarioSchema.array().parse(scenarios)).not.toThrow();expect(scenarios).toHaveLength(27);for(const s of scenarios)expect(evaluateScenario(s).display).toBe(s.expectedDisplay)});
 it("rejects unverifiable matches",()=>{const factors={...scenarios[0].factors,verifiability:"not_verifiable" as const};expect(()=>deriveDisplayStatus(factors)).toThrow(/cannot carry/)});
 it("keeps partial work on track before breach",()=>{const factors={...scenarios[2].factors,timeliness:"due_soon" as const};expect(deriveDisplayStatus(factors)).toBe("On track")});
 it("separates money directions",()=>{const x=summarize(scenarios);expect(x.tracked).toBe(27);expect(Number(x.owedMinor)).toBeGreaterThan(0);expect(Number(x.excessMinor)).toBeGreaterThan(0)});
});
