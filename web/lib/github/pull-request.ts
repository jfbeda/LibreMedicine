/**
 * Opens a pull request that adds one question file, using the GitHub REST API.
 * Needs a token with "Contents: read and write" and "Pull requests: read and write"
 * on the repository (see docs/SETUP-github.md). Server-side only.
 */

export type GitHubConfig = { token: string; repo: string; baseBranch: string };

/** Reads the GitHub settings from the environment, or null if they're not set. */
export function getGitHubConfig(env: Record<string, string | undefined> = process.env): GitHubConfig | null {
  const token = env.GITHUB_TOKEN;
  const repo = env.GITHUB_REPO;
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return null;
  return { token, repo, baseBranch: env.GITHUB_BASE_BRANCH || "main" };
}

export type PullRequestInput = {
  questionId: string;
  fileContent: string;
  title: string;
  body: string;
};

export class GitHubError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

type Fetch = typeof fetch;

export async function openQuestionPullRequest(
  config: GitHubConfig,
  input: PullRequestInput,
  fetchImpl: Fetch = fetch,
): Promise<{ number: number; url: string }> {
  const api = `https://api.github.com/repos/${config.repo}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${config.token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${api}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new GitHubError(`GitHub ${method} ${path} failed (${res.status}): ${detail.slice(0, 200)}`, res.status);
    }
    return (await res.json()) as T;
  }

  const branch = `question/${input.questionId}`;
  const base = await call<{ object: { sha: string } }>(
    "GET",
    `/git/ref/heads/${encodeURIComponent(config.baseBranch)}`,
  );
  await call("POST", "/git/refs", { ref: `refs/heads/${branch}`, sha: base.object.sha });
  await call("PUT", `/contents/questions/${input.questionId}.md`, {
    message: `Add question ${input.questionId}`,
    content: Buffer.from(input.fileContent, "utf8").toString("base64"),
    branch,
  });
  const pr = await call<{ number: number; html_url: string }>("POST", "/pulls", {
    title: input.title,
    head: branch,
    base: config.baseBranch,
    body: input.body,
  });
  return { number: pr.number, url: pr.html_url };
}
