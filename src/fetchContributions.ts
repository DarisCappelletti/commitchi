import type { Day } from "./streak.js";

const ENDPOINT = "https://api.github.com/graphql";

export function buildQuery(
  from: string,
  to: string,
): { query: string; variables: Record<string, string> } {
  return {
    query: `query($from: DateTime!, $to: DateTime!) {
  viewer {
    contributionsCollection(from: $from, to: $to) {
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
    variables: { from, to },
  };
}

export async function fetchDays(
  token: string,
  from: string,
  to: string,
  get: typeof fetch = fetch,
): Promise<Day[]> {
  const { query, variables } = buildQuery(from, to);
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
    throw new Error(
      `GitHub API error: ${body.errors.map((e) => `${e.type ? e.type + ": " : ""}${e.message}`).join("; ")}`,
    );
  }
  const collection = (
    body.data as
      | { viewer?: { contributionsCollection?: { contributionCalendar?: { weeks?: { contributionDays?: { date: string; contributionCount: number }[] }[] } } } }
      | undefined
  )?.viewer?.contributionsCollection?.contributionCalendar;
  const days: Day[] = [];
  for (const week of collection?.weeks ?? []) {
    for (const d of week.contributionDays ?? []) {
      days.push({ date: d.date.slice(0, 10), count: d.contributionCount });
    }
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  return days;
}
