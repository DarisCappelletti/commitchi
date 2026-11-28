import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);

function identityEnv(actor: string): NodeJS.ProcessEnv {
  return {
    GIT_AUTHOR_NAME: actor,
    GIT_AUTHOR_EMAIL: `${actor}@users.noreply.github.com`,
    GIT_COMMITTER_NAME: actor,
    GIT_COMMITTER_EMAIL: `${actor}@users.noreply.github.com`,
  };
}

export async function commitIfChanged(
  files: string[],
  message: string,
  cwd: string,
  actor: string,
): Promise<boolean> {
  const env: NodeJS.ProcessEnv = { ...process.env, ...identityEnv(actor) };
  const git = (args: string[]) => exec("git", args, { cwd, env });
  await git(["add", "--", ...files]);
  const { stdout } = await git(["diff", "--cached", "--name-only"]);
  if (!stdout.trim()) return false;
  await git(["commit", "-q", "-m", message]);
  const remotes = await git(["remote"]);
  if (remotes.stdout.trim()) {
    const { stdout: branch } = await git(["rev-parse", "--abbrev-ref", "HEAD"]);
    await git(["fetch", "origin"]);
    await git(["pull", "--rebase", "origin", branch.trim()]);
    await git(["push", "--quiet", "origin", branch.trim()]);
  }
  return true;
}
