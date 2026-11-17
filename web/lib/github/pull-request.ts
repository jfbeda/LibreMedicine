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

/** A small GitHub REST client for one repository. */
function githubClient(config: GitHubConfig, fetchImpl: Fetch) {
  const api = `https://api.github.com/repos/${config.repo}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${config.token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
  return async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetchImpl(`${api}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new GitHubError(`GitHub ${method} ${path} failed (${res.status}): ${detail.slice(0, 200)}`, res.status);
    }
    return (await res.json()) as T;
  };
}

type Call = ReturnType<typeof githubClient>;

async function createBranch(call: Call, config: GitHubConfig, branch: string) {
  const base = await call<{ object: { sha: string } }>(
    "GET",
    `/git/ref/heads/${encodeURIComponent(config.baseBranch)}`,
  );
  await call("POST", "/git/refs", { ref: `refs/heads/${branch}`, sha: base.object.sha });
}

async function openPullRequest(call: Call, config: GitHubConfig, branch: string, title: string, body: string) {
  const pr = await call<{ number: number; html_url: string }>("POST", "/pulls", {
    title,
    head: branch,
    base: config.baseBranch,
    body,
  });
  return { number: pr.number, url: pr.html_url };
}

const toBase64 = (text: string) => Buffer.from(text, "utf8").toString("base64");

/** Opens a pull request that adds a new question file. */
export async function openQuestionPullRequest(
  config: GitHubConfig,
  input: PullRequestInput,
  fetchImpl: Fetch = fetch,
): Promise<{ number: number; url: string }> {
  const call = githubClient(config, fetchImpl);
  const branch = `question/${input.questionId}`;
  await createBranch(call, config, branch);
  await call("PUT", `/contents/questions/${input.questionId}.md`, {
    message: `Add question ${input.questionId}`,
    content: toBase64(input.fileContent),
    branch,
  });
  return openPullRequest(call, config, branch, input.title, input.body);
}

/**
 * Opens a pull request that changes an existing question file. Reads the file's
 * current text from the base branch, applies `change`, and commits the result.
 */
export async function openQuestionChangePullRequest(
  config: GitHubConfig,
  input: { questionId: string; branchSuffix: string; change: (text: string) => string; title: string; body: string },
  fetchImpl: Fetch = fetch,
): Promise<{ number: number; url: string }> {
  const call = githubClient(config, fetchImpl);
  const path = `/contents/questions/${input.questionId}.md`;
  const current = await call<{ sha: string; content: string }>(
    "GET",
    `${path}?ref=${encodeURIComponent(config.baseBranch)}`,
  );
  const text = Buffer.from(current.content, "base64").toString("utf8");
  const changed = input.change(text);
  if (changed === text) throw new GitHubError("Nothing to change in the question file", 422);

  const branch = `question/${input.questionId}-${input.branchSuffix}`;
  await createBranch(call, config, branch);
  await call("PUT", path, { message: input.title, content: toBase64(changed), sha: current.sha, branch });
  return openPullRequest(call, config, branch, input.title, input.body);
}
