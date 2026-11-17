import { getGitHubConfig, openQuestionPullRequest } from "@/lib/github/pull-request";
import { questionToFile } from "@/lib/github/question-file";
import { loadQuestionValidator } from "@/lib/questions/load";
import type { Question } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/server";
import { schemaProblems } from "./build";

export type PublishResult = { ok: true; url: string } | { ok: false; error: string };

/**
 * Opens a pull request adding an accepted submission's question file, and stores
 * the PR link on the submission. Reviewers only (RLS on submissions enforces it;
 * call it from a Server Action that has already checked the user's role).
 */
export async function openPullRequestForSubmission(submissionId: string): Promise<PublishResult> {
  const config = getGitHubConfig();
  if (!config) {
    return {
      ok: false,
      error: "GitHub isn't connected yet, so no pull request was opened (see docs/SETUP-github.md).",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("submissions")
    .select("id, question_id, content, status, pull_request_url")
    .eq("id", submissionId)
    .single();
  if (error || !data) return { ok: false, error: "That submission couldn't be found." };
  if (data.status !== "accepted") return { ok: false, error: "Only accepted submissions can be published." };
  if (data.pull_request_url) return { ok: true, url: data.pull_request_url as string };

  const question = data.content as Question;
  const invalid = schemaProblems(question, await loadQuestionValidator());
  if (invalid.length) return { ok: false, error: `The question no longer passes the schema: ${invalid.join("; ")}` };

  try {
    const pr = await openQuestionPullRequest(config, {
      questionId: question.id,
      fileContent: questionToFile(question, `Submitted through the website (submission ${data.id}).`),
      title: `Add question ${question.id}`,
      body: [
        `Adds \`questions/${question.id}.md\`, written through the website and accepted in the review queue.`,
        "",
        "The question still has `status: draft-needs-clinical-review`; it needs clinical review before it is marked reviewed.",
      ].join("\n"),
    });
    await supabase.from("submissions").update({ pull_request_url: pr.url }).eq("id", data.id);
    return { ok: true, url: pr.url };
  } catch (e) {
    console.error("Could not open pull request:", e);
    return { ok: false, error: "GitHub refused the pull request. Check the token and repository settings." };
  }
}
