export const SHOPIFY_ADMIN_API_VERSION = "2026-10" as const;

export interface ShopifyAdminClientOptions {
  enabled: boolean;
  shopDomain: string;
  accessToken: string;
  fetchImpl?: typeof fetch;
  maxPages?: number;
}

export interface ShopifyMoney {
  amountMinor: string;
  currency: string;
}

export interface ShopifyEvidence {
  externalResourceId: string;
  orderId: string;
  orderName: string;
  kind: "refund" | "fulfillment";
  occurredAt: string;
  facts: Readonly<Record<string, unknown>>;
  amount: ShopifyMoney | null;
}

interface MoneyBag {
  shopMoney: { amount: string; currencyCode: string };
}

interface ShopifyOrder {
  id: string;
  name: string;
  updatedAt: string;
  refunds: readonly {
    id: string;
    createdAt: string;
    totalRefundedSet: MoneyBag;
  }[];
  fulfillments: readonly {
    id: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    trackingInfo: readonly {
      number: string | null;
      url: string | null;
      company: string | null;
    }[];
  }[];
}

interface OrdersResponse {
  orders: {
    nodes: readonly ShopifyOrder[];
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
  };
}

interface GraphqlEnvelope<T> {
  data?: T;
  errors?: readonly { message: string }[];
}

const ORDER_EVIDENCE_QUERY = `#graphql
query PromiseGuardOrderEvidence($query: String!, $after: String) {
  orders(first: 50, after: $after, query: $query, sortKey: UPDATED_AT) {
    nodes {
      id
      name
      updatedAt
      refunds {
        id
        createdAt
        totalRefundedSet {
          shopMoney { amount currencyCode }
        }
      }
      fulfillments {
        id
        status
        createdAt
        updatedAt
        trackingInfo { number url company }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

export class ShopifyReadOnlyAdapter {
  private readonly fetchImpl: typeof fetch;
  private readonly endpoint: string;
  private readonly maxPages: number;

  constructor(private readonly options: ShopifyAdminClientOptions) {
    if (!options.enabled) {
      throw new Error("Shopify adapter is disabled");
    }
    if (!isShopifyDomain(options.shopDomain)) {
      throw new Error("shopDomain must be a bare *.myshopify.com hostname");
    }
    if (!options.accessToken) {
      throw new Error("Shopify access token is required");
    }
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.endpoint =
      `https://${options.shopDomain}/admin/api/${SHOPIFY_ADMIN_API_VERSION}/graphql.json`;
    this.maxPages = Math.min(Math.max(options.maxPages ?? 20, 1), 100);
  }

  async listOrderEvidenceUpdatedSince(
    updatedSince: string,
  ): Promise<readonly ShopifyEvidence[]> {
    assertIsoDateTime(updatedSince);
    const evidence: ShopifyEvidence[] = [];
    let after: string | null = null;

    for (let page = 0; page < this.maxPages; page += 1) {
      const response: OrdersResponse = await this.query<OrdersResponse>(ORDER_EVIDENCE_QUERY, {
        query: `updated_at:>=${updatedSince}`,
        after,
      });
      for (const order of response.orders.nodes) {
        evidence.push(...mapShopifyOrderToEvidence(order));
      }
      if (!response.orders.pageInfo.hasNextPage) return evidence;
      after = response.orders.pageInfo.endCursor;
      if (!after) {
        throw new Error("Shopify returned hasNextPage without an endCursor");
      }
    }

    throw new Error(`Shopify pagination exceeded ${this.maxPages} pages`);
  }

  private async query<T>(
    query: string,
    variables: Readonly<Record<string, unknown>>,
  ): Promise<T> {
    const response = await this.fetchImpl(this.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": this.options.accessToken,
      },
      body: JSON.stringify({ query, variables }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      throw new Error(`Shopify GraphQL request failed with HTTP ${response.status}`);
    }
    const envelope = (await response.json()) as GraphqlEnvelope<T>;
    if (envelope.errors?.length) {
      throw new Error(
        `Shopify GraphQL error: ${envelope.errors.map((error) => error.message).join("; ")}`,
      );
    }
    if (!envelope.data) {
      throw new Error("Shopify GraphQL response did not include data");
    }
    return envelope.data;
  }
}

export function mapShopifyOrderToEvidence(
  order: ShopifyOrder,
): readonly ShopifyEvidence[] {
  const refunds: ShopifyEvidence[] = order.refunds.map((refund) => ({
    externalResourceId: refund.id,
    orderId: order.id,
    orderName: order.name,
    kind: "refund",
    occurredAt: refund.createdAt,
    facts: {
      orderUpdatedAt: order.updatedAt,
    },
    amount: moneyToMinor(refund.totalRefundedSet.shopMoney),
  }));

  const fulfillments: ShopifyEvidence[] = order.fulfillments.map(
    (fulfillment) => ({
      externalResourceId: fulfillment.id,
      orderId: order.id,
      orderName: order.name,
      kind: "fulfillment",
      occurredAt: fulfillment.createdAt,
      facts: {
        status: fulfillment.status,
        updatedAt: fulfillment.updatedAt,
        trackingInfo: fulfillment.trackingInfo,
      },
      amount: null,
    }),
  );

  return [...refunds, ...fulfillments];
}

function moneyToMinor(money: {
  amount: string;
  currencyCode: string;
}): ShopifyMoney {
  if (!/^-?\d+(?:\.\d+)?$/.test(money.amount)) {
    throw new Error("Shopify returned an invalid money amount");
  }
  const [whole, fraction = ""] = money.amount.split(".");
  const padded = (fraction + "00").slice(0, 2);
  const sign = whole.startsWith("-") ? -1n : 1n;
  const absoluteWhole = whole.replace("-", "");
  const minor = BigInt(absoluteWhole) * 100n + BigInt(padded);
  return {
    amountMinor: (minor * sign).toString(),
    currency: money.currencyCode,
  };
}

function isShopifyDomain(value: string): boolean {
  return /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(value);
}

function assertIsoDateTime(value: string): void {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) {
    throw new Error("updatedSince must be an ISO 8601 UTC timestamp");
  }
}
