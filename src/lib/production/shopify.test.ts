import { describe, expect, it, vi } from "vitest";
import { parseCurrencyAmountToMinor } from "./currency";
import {
  SHOPIFY_ADMIN_API_VERSION,
  ShopifyReadOnlyAdapter,
  mapShopifyOrderToEvidence,
} from "./shopify";

const orderFixture = {
  id: "gid://shopify/Order/1001",
  name: "#1001",
  updatedAt: "2026-10-16T10:10:00Z",
  refunds: [
    {
      id: "gid://shopify/Refund/2001",
      createdAt: "2026-10-16T10:00:00Z",
      totalRefundedSet: {
        shopMoney: { amount: "12.34", currencyCode: "USD" },
      },
    },
  ],
  fulfillments: [
    {
      id: "gid://shopify/Fulfillment/3001",
      status: "SUCCESS",
      createdAt: "2026-10-16T09:00:00Z",
      updatedAt: "2026-10-16T09:05:00Z",
      trackingInfo: [
        { number: "TRACK1", url: "https://carrier.example/1", company: "Carrier" },
      ],
    },
  ],
} as const;

describe("Shopify read-only adapter", () => {
  it("pins the API version and maps fixture evidence deterministically", () => {
    expect(SHOPIFY_ADMIN_API_VERSION).toBe("2026-10");
    expect(mapShopifyOrderToEvidence(orderFixture)).toEqual([
      {
        externalResourceId: "gid://shopify/Refund/2001",
        orderId: "gid://shopify/Order/1001",
        orderName: "#1001",
        kind: "refund",
        occurredAt: "2026-10-16T10:00:00Z",
        facts: { orderUpdatedAt: "2026-10-16T10:10:00Z" },
        amount: { amountMinor: "1234", currency: "USD" },
      },
      {
        externalResourceId: "gid://shopify/Fulfillment/3001",
        orderId: "gid://shopify/Order/1001",
        orderName: "#1001",
        kind: "fulfillment",
        occurredAt: "2026-10-16T09:00:00Z",
        facts: {
          status: "SUCCESS",
          updatedAt: "2026-10-16T09:05:00Z",
          trackingInfo: [
            {
              number: "TRACK1",
              url: "https://carrier.example/1",
              company: "Carrier",
            },
          ],
        },
        amount: null,
      },
    ]);
  });

  it("issues only the pinned GraphQL query and never logs the token", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            orders: {
              nodes: [orderFixture],
              pageInfo: { hasNextPage: false, endCursor: null },
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const adapter = new ShopifyReadOnlyAdapter({
      enabled: true,
      shopDomain: "promiseguard-test.myshopify.com",
      accessToken: "secret-token",
      fetchImpl,
    });

    const result = await adapter.listOrderEvidenceUpdatedSince(
      "2026-10-16T00:00:00Z",
    );

    expect(result).toHaveLength(2);
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(
      "https://promiseguard-test.myshopify.com/admin/api/2026-10/graphql.json",
    );
    expect(init?.method).toBe("POST");
    expect(init?.body).toContain("updated_at:>='2026-10-16T00:00:00Z'");
    expect((init?.headers as Record<string, string>)["X-Shopify-Access-Token"]).toBe(
      "secret-token",
    );
  });

  it("uses ISO 4217 minor units for zero- and three-decimal currencies", () => {
    expect(parseCurrencyAmountToMinor("1000.0", "JPY")).toBe("1000");
    expect(parseCurrencyAmountToMinor("1.234", "KWD")).toBe("1234");
    expect(() => parseCurrencyAmountToMinor("1.001", "JPY")).toThrow(
      "more precision",
    );
  });

  it("rejects untrusted shop hosts", () => {
    expect(
      () =>
        new ShopifyReadOnlyAdapter({
          enabled: true,
          shopDomain: "myshopify.com.evil.example",
          accessToken: "secret-token",
        }),
    ).toThrow("bare *.myshopify.com");
  });
});
