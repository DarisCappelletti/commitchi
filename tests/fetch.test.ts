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

const noSleep = async () => {};

describe("fetchContributions", () => {
  it("test_build_query", () => {
    const q = buildQuery("octocat");
    expect(q.query).toContain('user(login: $login)');
    expect(q.query).toContain("contributionsCollection");
    expect(q.query).toContain("contributionCalendar");
    expect(q.variables).toEqual({ login: "octocat" });
  });

  it("test_parses_fixture", async () => {
    let called: { url: string; init?: RequestInit } | undefined;
    const get = (async (url: string | URL, init?: RequestInit) => {
      called = { url: String(url), init };
      return new Response(JSON.stringify(loadFixture("calendar-fixture.json")), { status: 200 });
    }) as typeof fetch;
    const days = await fetchDays("tok", "octocat", get, noSleep);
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
    const days = await fetchDays("tok", "octocat", mockFetch(loadFixture("calendar-short.json")), noSleep);
    expect(days).toEqual([{ date: "2026-11-20", count: 3 }]);
  });

  it("retries transient GraphQL errors before succeeding", async () => {
    let calls = 0;
    const flaky = (async () => {
      calls++;
      if (calls < 3) {
        return new Response(JSON.stringify({ errors: [{ message: "Something went wrong" }] }), { status: 200 });
      }
      return new Response(JSON.stringify(loadFixture("calendar-short.json")), { status: 200 });
    }) as typeof fetch;
    const sleeps: number[] = [];
    const days = await fetchDays("tok", "octocat", flaky, async (ms: number) => {
      sleeps.push(ms);
    });
    expect(calls).toBe(3);
    expect(sleeps).toEqual([1000, 3000]);
    expect(days).toEqual([{ date: "2026-11-20", count: 3 }]);
  });

  it("test_graphql_errors_throw", async () => {
    await expect(
      fetchDays("tok", "octocat", mockFetch({ errors: [{ message: "Bad credentials", type: "INSUFFICIENT_SCOPES" }] }), noSleep),
    ).rejects.toThrow("INSUFFICIENT_SCOPES: Bad credentials");
  });
});
