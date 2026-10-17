import type { IncidentRecord } from "./types";

export interface IncidentNotification {
  incident: IncidentRecord;
  promiseSummary: string;
  organizationName: string;
  dashboardUrl: string;
}

export interface SlackPreview {
  text: string;
  blocks: readonly {
    type: "section" | "context";
    text: { type: "mrkdwn"; text: string };
  }[];
}

export interface EmailPreview {
  subject: string;
  text: string;
  html: string;
}

export function buildSlackIncidentPreview(
  notification: IncidentNotification,
): SlackPreview {
  const label = incidentLabel(notification.incident);
  const amount = formatAmount(notification.incident);
  const url = safeDashboardUrl(notification.dashboardUrl);
  const summary = escapeSlack(notification.promiseSummary);
  const organization = escapeSlack(notification.organizationName);
  const text = `${label} in ${organization}: ${summary}`;
  const detail = amount ? ` | Amount: ${escapeSlack(amount)}` : "";

  return {
    text,
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*${escapeSlack(label)}*\n${summary}`,
        },
      },
      {
        type: "context",
        text: {
          type: "mrkdwn",
          text: `${organization}${detail} | <${url}|Open in PromiseGuard>`,
        },
      },
    ],
  };
}

export function buildEmailIncidentPreview(
  notification: IncidentNotification,
): EmailPreview {
  const label = incidentLabel(notification.incident);
  const amount = formatAmount(notification.incident);
  const subject = `[PromiseGuard] ${label}: ${notification.organizationName}`;
  const lines = [
    label,
    notification.promiseSummary,
    amount ? `Amount: ${amount}` : null,
    `Severity: ${notification.incident.severity}`,
    `Open: ${safeDashboardUrl(notification.dashboardUrl)}`,
  ].filter((line): line is string => line !== null);
  const url = escapeHtml(safeDashboardUrl(notification.dashboardUrl));

  return {
    subject,
    text: lines.join("\n"),
    html:
      `<h1>${escapeHtml(label)}</h1>` +
      `<p>${escapeHtml(notification.promiseSummary)}</p>` +
      (amount ? `<p><strong>Amount:</strong> ${escapeHtml(amount)}</p>` : "") +
      `<p><strong>Severity:</strong> ${escapeHtml(notification.incident.severity)}</p>` +
      `<p><a href="${url}">Open in PromiseGuard</a></p>`,
  };
}

function incidentLabel(incident: IncidentRecord): string {
  const labels: Record<IncidentRecord["incidentType"], string> = {
    broken_promise: "Broken promise",
    false_completed_claim: "False completed claim",
    unauthorized_promise: "Unauthorized promise",
    over_fulfillment: "Over-fulfillment",
  };
  return labels[incident.incidentType];
}

function formatAmount(incident: IncidentRecord): string | null {
  if (incident.amountMinor === null || incident.currency === null) return null;
  if (!/^-?\d+$/.test(incident.amountMinor)) return null;
  const minor = BigInt(incident.amountMinor);
  const sign = minor < 0n ? "-" : "";
  const absolute = minor < 0n ? -minor : minor;
  return `${sign}${incident.currency} ${absolute / 100n}.${(absolute % 100n)
    .toString()
    .padStart(2, "0")}`;
}

function safeDashboardUrl(value: string): string {
  const url = new URL(value);
  if (url.protocol !== "https:") {
    throw new Error("dashboardUrl must use HTTPS");
  }
  return url.toString();
}

function escapeSlack(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
