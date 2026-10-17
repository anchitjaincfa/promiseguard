import { describe, expect, it } from "vitest";
import {
  buildEmailIncidentPreview,
  buildSlackIncidentPreview,
  type IncidentNotification,
} from "./notifications";

const fixture: IncidentNotification = {
  organizationName: "Acme & Sons",
  promiseSummary: "Refund <script>alert(1)</script>",
  dashboardUrl: "https://app.example/incidents/i-1",
  incident: {
    organizationId: "org-1",
    id: "i-1",
    promiseId: "p-1",
    evaluationId: "e-1",
    incidentType: "broken_promise",
    severity: "high",
    amountMinor: "1234",
    currency: "USD",
    state: "open",
    openedAt: "2026-10-16T00:00:00Z",
  },
};

describe("notification previews", () => {
  it("builds escaped Slack blocks without sending anything", () => {
    const preview = buildSlackIncidentPreview(fixture);

    expect(preview.text).toContain("Acme &amp; Sons");
    expect(JSON.stringify(preview.blocks)).not.toContain("<script>");
    expect(JSON.stringify(preview.blocks)).toContain("USD 12.34");
  });

  it("builds escaped multipart email content", () => {
    const preview = buildEmailIncidentPreview(fixture);

    expect(preview.subject).toContain("Broken promise");
    expect(preview.text).toContain("USD 12.34");
    expect(preview.html).toContain("&lt;script&gt;");
    expect(preview.html).not.toContain("<script>");
  });

  it("rejects non-HTTPS dashboard links", () => {
    expect(() =>
      buildEmailIncidentPreview({
        ...fixture,
        dashboardUrl: "javascript:alert(1)",
      }),
    ).toThrow("HTTPS");
  });
});
