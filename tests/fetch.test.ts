import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildQuery, fetchDays } from "../src/fetchContributions.js";

function loadFixture(name: string): unknown {
  return JSON.parse(readFileSync(join("tests", "fixtures", name), "utf8"));
}

function mockFetch(body: unknown): typeof fetch {
  return (async () =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as typeof fetch;
}

describe("fetchContributions", () => {
  it("test_build_query", () => {
    const q = buildQuery("2025-11-29T00:00:00Z", "2026-11-28T00:00:00Z");
    expect(q.query).toContain("contributionsCollection");
    expect(q.query).toContain("contributionCalendar");
    expect(q.variables).toEqual({ from: "2025-11-29T00:00:00Z", to: "2026-11-28T00:00:00Z" });
  });

  it("test_parses_fixture", async () => {
    let called: { url: string; init?: RequestInit } | undefined;
    const get = (async (url: string | URL, init?: RequestInit) => {
      called = { url: String(url), init };
      return new Response(JSON.stringify(loadFixture("calendar-fixture.json")), { status: 200 });
    }) as typeof fetch;
    const days = await fetchDays("tok", "2026-11-01T00:00:00Z", "2026-11-15T00:00:00Z", get);
    expect(called?.url).toBe("https://api.github.com/graphql");
    const auth = called?.init?.headers as Record<string, string>;
    expect(auth.Authorization).toBe("Bearer tok");
    expect(days).toEqual([
      { date: "2026-11-01", count: 0 },
      { date: "2026-11-07", count: 5 },
      { date: "2026-11-08", count: 2 },
      { date: "2026-11-14", count: 0 },
      { date: "2026-11-15", count: 1 },
    ]);
  });

  it("test_short_history_fixture", async () => {
    const days = await fetchDays(
      "tok",
      "2026-11-01T00:00:00Z",
      "2026-11-20T00:00:00Z",
      mockFetch(loadFixture("calendar-short.json")),
    );
    expect(days).toEqual([{ date: "2026-11-20", count: 3 }]);
  });

  it("test_graphql_errors_throw", async () => {
    await expect(
      fetchDays("tok", "2026-11-01T00:00:00Z", "2026-11-15T00:00:00Z", mockFetch({ errors: [{ message: "Bad credentials" }] })),
    ).rejects.toThrow("Bad credentials");
  });
});
