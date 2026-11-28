import type { Day } from "./streak.js";

const ENDPOINT = "https://api.github.com/graphql";
const RETRY_DELAYS_MS = [1000, 3000];

export function buildQuery(login: string): {
  query: string;
  variables: Record<string, string>;
} {
  return {
    query: `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}`,
    variables: { login },
  };
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export async function fetchDays(
  token: string,
  login: string,
  get: typeof fetch = fetch,
  wait: (ms: number) => Promise<void> = sleep,
): Promise<Day[]> {
  const { query, variables } = buildQuery(login);
  for (let attempt = 0; ; attempt++) {
    const res = await get(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "User-Agent": "commitchi-action",
      },
      body: JSON.stringify({ query, variables }),
    });
    if (!res.ok) {
      throw new Error(`GitHub API returned ${res.status}`);
    }
    const body = (await res.json()) as {
      data?: unknown;
      errors?: { message: string; type?: string }[];
    };
    if (body.errors?.length) {
      if (attempt >= RETRY_DELAYS_MS.length) {
        throw new Error(
          `GitHub API error: ${body.errors.map((e) => `${e.type ? e.type + ": " : ""}${e.message}`).join("; ")}`,
        );
      }
      await wait(RETRY_DELAYS_MS[attempt]);
      continue;
    }
    const collection = (
      body.data as
        | { user?: { contributionsCollection?: { contributionCalendar?: { weeks?: { contributionDays?: { date: string; contributionCount: number }[] }[] } } } }
        | undefined
    )?.user?.contributionsCollection?.contributionCalendar;
    if (!collection) {
      throw new Error(`GitHub API returned no contribution data for user "${login}"`);
    }
    const days: Day[] = [];
    for (const week of collection?.weeks ?? []) {
      for (const d of week.contributionDays ?? []) {
        days.push({ date: d.date.slice(0, 10), count: d.contributionCount });
      }
    }
    days.sort((a, b) => a.date.localeCompare(b.date));
    return days;
  }
}
