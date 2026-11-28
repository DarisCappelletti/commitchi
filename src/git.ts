import { execFile } from "node:child_process";
import { promisify } from "node:util";

const exec = promisify(execFile);

export async function commitIfChanged(
  files: string[],
  message: string,
  cwd: string,
  actor: string,
): Promise<boolean> {
  await exec("git", ["add", "--", ...files], { cwd });
  const { stdout } = await exec("git", ["diff", "--cached", "--name-only"], { cwd });
  if (!stdout.trim()) return false;
  await exec(
    "git",
    [
      "-c",
      `user.name=${actor}`,
      "-c",
      `user.email=${actor}@users.noreply.github.com`,
      "commit",
      "-q",
      "-m",
      message,
    ],
    { cwd },
  );
  const remotes = await exec("git", ["remote"], { cwd });
  if (remotes.stdout.trim()) {
    await exec("git", ["push", "--quiet", "origin", "HEAD"], { cwd });
  }
  return true;
}
