import { describe, it, expect, beforeEach } from "vitest";
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { run } from "../src/index.js";
import { commitIfChanged } from "../src/git.js";
import { MARKER_START } from "../src/readme.js";

const exec = promisify(execFile);
const DAY_MS = 86_400_000;

function isoDay(offset: number): string {
  return new Date(Date.now() - offset * DAY_MS).toISOString().slice(0, 10);
}

function fixtureFor(greens: number[]): typeof fetch {
  const max = Math.max(...greens, 2);
  const days: { date: string; contributionCount: number }[] = [];
  for (let i = 0; i <= max; i++) {
    const date = isoDay(i);
    days.push({ date, contributionCount: greens.includes(i) ? 3 : 0 });
  }
  const body = {
    data: {
      viewer: {
        contributionsCollection: {
          contributionCalendar: { weeks: [{ contributionDays: days }] },
        },
      },
    },
  };
  return (async () => new Response(JSON.stringify(body), { status: 200 })) as typeof fetch;
}

let dir: string;
let remote: string;
beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), "commitchi-ws-"));
  await exec("git", ["init", "-q"], { cwd: dir });
  await exec("git", ["config", "user.email", "test@example.com"], { cwd: dir });
  await exec("git", ["config", "user.name", "Test"], { cwd: dir });
  writeFileSync(join(dir, "README.md"), "# Profile\n\nAbout me.\n");
  await exec("git", ["add", "-A"], { cwd: dir });
  await exec("git", ["commit", "-q", "-m", "init"], { cwd: dir });
  remote = mkdtempSync(join(tmpdir(), "commitchi-remote-"));
  await exec("git", ["clone", "--bare", "--quiet", dir, remote]);
  await exec("git", ["remote", "add", "origin", remote], { cwd: dir });
  return () => rmSync(dir, { recursive: true, force: true });
});

function envFor(workspace: string): NodeJS.ProcessEnv {
  return { GITHUB_WORKSPACE: workspace, GITHUB_TOKEN: "tok", GITHUB_ACTOR: "octocat" } as NodeJS.ProcessEnv;
}

async function headCount(): Promise<number> {
  const r = await exec("git", ["rev-list", "--count", "HEAD"], { cwd: dir });
  return Number(r.stdout.trim());
}

describe("pipeline", () => {
  it("first run writes sprite, state, README block and commits; second identical run commits nothing", async () => {
    await run(envFor(dir), fixtureFor([1, 2]));
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    expect(readme).toContain(MARKER_START);
    expect(readme).toContain("![Commitchi](commitchi.svg?v=");
    expect(readme).toContain("Level: Baby | Streak: 2 days | Mood: Pensive");
    expect(readme).toContain("- Days lived: 1");
    expect(existsSync(join(dir, "commitchi.svg"))).toBe(true);
    const svg = readFileSync(join(dir, "commitchi.svg"), "utf8");
    expect(svg).toContain("<svg");
    const state = JSON.parse(readFileSync(join(dir, "commitchi-state.json"), "utf8"));
    expect(state.peakStreak).toBe(2);
    expect(state.fled).toBe(false);
    const log = await exec("git", ["log", "-1", "--format=%s|%an"], { cwd: dir });
    expect(log.stdout.trim()).toBe("chore(commitchi): update creature [skip ci]|octocat");
    const before = await headCount();
    await run(envFor(dir), fixtureFor([1, 2]));
    expect(await headCount()).toBe(before);
  });

  it("fled: note replaces sprite link and state records fled", async () => {
    await run(envFor(dir), fixtureFor([20]));
    const readme = readFileSync(join(dir, "README.md"), "utf8");
    expect(readme).toContain("ran away");
    expect(readme).not.toContain("![Commitchi]");
    expect(readme).not.toContain("Level:");
    const state = JSON.parse(readFileSync(join(dir, "commitchi-state.json"), "utf8"));
    expect(state.fled).toBe(true);
  });

  it("scheduled run pushes the creature commit to origin", async () => {
    await run(envFor(dir), fixtureFor([1, 2]));
    const pushed = await exec("git", ["rev-list", "--count", "HEAD"], { cwd: remote });
    expect(Number(pushed.stdout.trim())).toBe(2);
    const log = await exec("git", ["log", "-1", "--format=%s"], { cwd: remote });
    expect(log.stdout.trim()).toBe("chore(commitchi): update creature [skip ci]");
    const before = Number(pushed.stdout.trim());
    await run(envFor(dir), fixtureFor([1, 2]));
    const after = await exec("git", ["rev-list", "--count", "HEAD"], { cwd: remote });
    expect(Number(after.stdout.trim())).toBe(before);
  });

  it("request window stays safely under the one-year GraphQL limit", async () => {
    let body: unknown;
    const get = (async (_url: string | URL, init?: RequestInit) => {
      body = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({ data: { viewer: { contributionsCollection: { contributionCalendar: { weeks: [] } } } } }), { status: 200 });
    }) as typeof fetch;
    await run(envFor(dir), get);
    const { from, to } = (body as { variables: { from: string; to: string } }).variables;
    expect(from).not.toMatch(/\.\d+Z$/);
    expect(to).not.toMatch(/\.\d+Z$/);
    const spanDays = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    expect(spanDays).toBeGreaterThan(360);
    expect(spanDays).toBeLessThan(364.5);
  });
});

describe("commitIfChanged", () => {
  it("commits only when content differs", async () => {
    writeFileSync(join(dir, "notes.txt"), "a\n");
    expect(await commitIfChanged(["notes.txt"], "add notes", dir, "octocat")).toBe(true);
    expect(await commitIfChanged(["notes.txt"], "add notes", dir, "octocat")).toBe(false);
    writeFileSync(join(dir, "notes.txt"), "b\n");
    expect(await commitIfChanged(["notes.txt"], "add notes", dir, "octocat")).toBe(true);
  });
});
