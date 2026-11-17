import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ValidateFunction } from "ajv";
import { loadQuestionValidator } from "@/lib/questions/load";
import { parseQuestionFile } from "@/lib/questions/parse";
import { buildQuestion, type SubmissionInput } from "@/lib/submissions/build";
import { getGitHubConfig, GitHubError, openQuestionPullRequest } from "./pull-request";
import { questionToFile } from "./question-file";

const input: SubmissionInput = {
  topic: "respiratory",
  extraTags: "",
  stem: "Line one of the stem.\n\nWhat is the answer?",
  options: { A: "No", B: "yes", C: "On", D: "1.5", E: "A: tricky: colons" },
  answer: "B",
  explanation: "Because.\n\nA: no. C: on.",
  location: "UK",
  exam: "UKMLA",
  difficulty: "2",
  references: [{ title: "A guideline: with colon", publisher: "NICE", year: "2024", url: "https://example.org/x" }],
  needsReference: false,
  author: "Dr O'Brien",
  originalWork: true,
};

let validate: ValidateFunction;
beforeAll(async () => {
  validate = await loadQuestionValidator();
});

describe("questionToFile", () => {
  it("writes a file that the app's own parser and the shared schema accept, unchanged", () => {
    const q = buildQuestion(input, "respiratory-abc123");
    const file = questionToFile(q, "Submitted through the website.");
    expect(file.startsWith("---\nid: respiratory-abc123\n")).toBe(true);
    const parsed = parseQuestionFile("respiratory-abc123.md", file, validate);
    expect(parsed).toEqual(q);
  });

  it("quotes words that YAML 1.1 (PyYAML) would read as true/false", () => {
    const file = questionToFile(buildQuestion(input, "respiratory-abc123"));
    expect(file).toMatch(/A: "No"/);
    expect(file).toMatch(/B: "yes"/);
    expect(file).toMatch(/C: "On"/);
  });

  it("uses block style for multi-line text", () => {
    const file = questionToFile(buildQuestion(input, "respiratory-abc123"));
    expect(file).toMatch(/stem: \|/);
  });
});

describe("getGitHubConfig", () => {
  it("returns null until the token and repo are set", () => {
    expect(getGitHubConfig({})).toBeNull();
    expect(getGitHubConfig({ GITHUB_TOKEN: "t", GITHUB_REPO: "not a repo" })).toBeNull();
    expect(getGitHubConfig({ GITHUB_TOKEN: "t", GITHUB_REPO: "owner/repo" })).toEqual({
      token: "t",
      repo: "owner/repo",
      baseBranch: "main",
    });
  });
});

describe("openQuestionPullRequest", () => {
  const config = { token: "secret", repo: "owner/repo", baseBranch: "main" };
  const pr = {
    questionId: "respiratory-abc123",
    fileContent: "---\nid: x\n---\n",
    title: "Add question",
    body: "Body",
  };

  it("creates a branch, adds the file and opens the PR", async () => {
    const responses = [
      { object: { sha: "abc" } },
      {},
      {},
      { number: 7, html_url: "https://github.com/owner/repo/pull/7" },
    ];
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(responses.shift()), { status: 200 }));
    const result = await openQuestionPullRequest(config, pr, fetchMock as unknown as typeof fetch);

    expect(result).toEqual({ number: 7, url: "https://github.com/owner/repo/pull/7" });
    const calls = fetchMock.mock.calls as unknown as [string, RequestInit][];
    expect(
      calls.map(([url, init]) => `${init.method} ${url.replace("https://api.github.com/repos/owner/repo", "")}`),
    ).toEqual([
      "GET /git/ref/heads/main",
      "POST /git/refs",
      "PUT /contents/questions/respiratory-abc123.md",
      "POST /pulls",
    ]);
    expect(JSON.parse(String(calls[1][1].body))).toEqual({ ref: "refs/heads/question/respiratory-abc123", sha: "abc" });
    const put = JSON.parse(String(calls[2][1].body));
    expect(Buffer.from(put.content, "base64").toString("utf8")).toBe(pr.fileContent);
    expect((calls[0][1].headers as Record<string, string>).Authorization).toBe("Bearer secret");
  });

  it("reports GitHub errors with the status", async () => {
    const fetchMock = vi.fn(async () => new Response("Bad credentials", { status: 401 }));
    await expect(openQuestionPullRequest(config, pr, fetchMock as unknown as typeof fetch)).rejects.toBeInstanceOf(
      GitHubError,
    );
  });
});
