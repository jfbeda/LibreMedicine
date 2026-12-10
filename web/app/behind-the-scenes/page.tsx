import type { Metadata } from "next";
import Link from "next/link";
import { DIFFICULTY_REUSE_MS } from "@/lib/difficulty/data";
import { LEVEL_STEP, MIN_PEOPLE_FOR_MEASURED, USER_K, USER_START, questionK } from "@/lib/difficulty/elo";
import { MILESTONE_EVERY, WRITE_PROMPT_EVERY } from "@/lib/donate/milestone";
import { WITHDRAW_AT_REPORTERS } from "@/lib/moderation/flags";
import { RATING_PROMPT_CHANCE } from "@/lib/quality/prompt";
import {
  HIDE_BELOW_FRACTION,
  HIDE_MIN_RATINGS,
  LESS_BELOW_FRACTION,
  LESS_MIN_RATINGS,
  LESS_WEIGHT,
  NEW_MIN_RATINGS,
} from "@/lib/quality/ranking";
import { MIN_RESPONSES } from "@/lib/questions/distribution";
import { ADD_EMAIL_EVERY } from "@/lib/auth/no-email";
import { MilestonePreview } from "./MilestonePreview";

export const metadata: Metadata = {
  title: "Behind the scenes · LibreMedicine",
  description: "How LibreMedicine measures difficulty, ranks questions and keeps an open bank in good shape.",
};

const REPO = "https://github.com/jfbeda/LibreMedicine";

/** 0.4 on the 0-1 scale back to stars (1 star = 0, 5 stars = 1), e.g. 2.6. */
function stars(fraction: number): string {
  return String(Math.round((1 + fraction * 4) * 10) / 10);
}

/**
 * How the clever parts work (34.2), in plain English. The numbers are imported from
 * the code that uses them, so the page can't drift out of date when a threshold changes.
 */
export default function BehindTheScenesPage() {
  const questionStartK = questionK(0);
  const questionFloorK = questionK(Number.MAX_SAFE_INTEGER);
  const reuseMinutes = DIFFICULTY_REUSE_MS / 60_000;

  return (
    <main className="container prose">
      <h1>Behind the scenes</h1>
      <p>
        LibreMedicine has no editors checking questions before they go live. Instead, a few small pieces of maths and
        some careful rules keep the bank useful. This page explains them. All of the code is open on{" "}
        <a href={REPO}>GitHub</a>, so you can check any of it.
      </p>

      <h2>How difficulty is measured</h2>
      <p>
        Difficulty uses the same idea as chess ratings (the Elo system). Every question and every person has a rating.
        When you answer a question, we compare your rating with the question&apos;s to predict how likely you were to
        get it right. Then both ratings move by how surprising the result was:
      </p>
      <ul>
        <li>
          If you get it <strong>right</strong>, your rating goes up and the question&apos;s goes down: it was a bit
          easier than it looked.
        </li>
        <li>
          If you get it <strong>wrong</strong>, the reverse happens.
        </li>
        <li>
          A surprise counts for more than an expected result. A strong student missing a question pushes it up a lot;
          a newcomer missing it hardly moves it.
        </li>
      </ul>
      <p>That last point is why we don&apos;t simply use &ldquo;the percentage who got it right&rdquo;: who answered matters.</p>
      <p>
        Unlike chess, a multiple choice question can be got right by luck. With five options, anyone has at least a one
        in five chance, so the prediction never drops below that. A lucky guess on a hard question therefore moves the
        ratings less than it would in chess, and missing an easy question moves them more.
      </p>
      <p>The details:</p>
      <ul>
        <li>
          Only each person&apos;s <strong>first</strong> answer to a question counts, so practising the same question
          until you get it right doesn&apos;t make it look easy. Answers from &ldquo;Try 10 questions&rdquo; without an
          account aren&apos;t saved, so they never count.
        </li>
        <li>
          Everyone starts at {USER_START}. Each level on the 1 to 5 scale is {LEVEL_STEP} rating points apart, with
          level 3 at {USER_START}.
        </li>
        <li>
          A question starts from its writer&apos;s own 1 to 5 estimate. Its rating moves quickly at first (by up to{" "}
          {questionStartK} points an answer), then settles as evidence builds (down to {questionFloorK}). A
          person&apos;s rating moves by up to {USER_K} points an answer.
        </li>
        <li>
          The site shows the writer&apos;s estimate until {MIN_PEOPLE_FOR_MEASURED} people have answered, then the
          measured level, and it says which one you&apos;re seeing.
        </li>
        <li>
          The calculation replays every first answer in the order they were given. It sees each person only as a number,
          never their account, and it&apos;s worked out again every {reuseMinutes} minutes or so rather
          than on every answer.
        </li>
      </ul>

      <h3>What we might use instead</h3>
      <p>
        Elo is simple and works from the first answer, but it has limits. It depends a little on the order answers come
        in, and it treats ability as one number, so someone strong in cardiology but new to obstetrics gets averaged
        out. Exam boards usually use <strong>item response theory</strong> (IRT), which fits every question and every
        person to all the answers at once, so order doesn&apos;t matter. Its fuller versions also measure how well a
        question separates strong from weak students, and how much guessing plays a part. IRT needs a lot more
        answers per question than we have yet, so we plan to switch once the bank is used widely enough.
      </p>

      <h2>How the best questions rise</h2>
      <p>
        You&apos;re sometimes asked to rate a question (about {Math.round(RATING_PROMPT_CHANCE * 100)}% of the time,
        and never twice for the same one). A plain average would put a question with one 5-star rating above one with
        a hundred 4-star ratings. So we rank by how <em>confident</em> we can be that a question is good: the lower
        end of a 95% confidence range around its average (the &ldquo;Wilson score&rdquo;). A few ratings give a wide
        range and a modest score; many consistent ratings give a score close to the average.
      </p>
      <p>
        Questions with fewer than {NEW_MIN_RATINGS} ratings are placed in the middle, so new questions get seen
        instead of sinking to the bottom before anyone has tried them.
      </p>

      <h2>How poor questions sink</h2>
      <ul>
        <li>
          <strong>Shown less:</strong> after {LESS_MIN_RATINGS} ratings averaging under about{" "}
          {stars(LESS_BELOW_FRACTION)} stars, a question gets {Math.round(LESS_WEIGHT * 100)}% of the usual weight
          when random practice picks questions, so it comes up much less often.
        </li>
        <li>
          <strong>Hidden:</strong> after {HIDE_MIN_RATINGS} ratings averaging under {stars(HIDE_BELOW_FRACTION)}{" "}
          stars, it&apos;s left out of practice and topic lists. An admin can keep a question visible if the ratings
          are unfair.
        </li>
        <li>
          <strong>Out of rotation:</strong> when {WITHDRAW_AT_REPORTERS} different people have open error reports on a
          question, it&apos;s taken out until someone fixes it. Several reports from the same person count once.
        </li>
      </ul>

      <h2>&ldquo;How others answered&rdquo;</h2>
      <p>
        After you answer, bars show how everyone else answered. Like difficulty, they count only first answers, and
        they appear once {MIN_RESPONSES} people have answered (fewer would be misleading).
      </p>
      <p>
        Answers are stored with the <em>text</em> of the option chosen, not just its letter, because letters change
        when options are added or reordered. When someone fixes a typo in an option as a <strong>minor edit</strong>,
        the site records the rename, so earlier answers follow the option to its new wording. A bigger change to an
        option starts its count again, because people were answering something different.
      </p>

      <h2>Letters that follow the options</h2>
      <p>
        Options are always listed in alphabetical order, as in many medical exams, so the correct answer&apos;s
        position gives nothing away. That means letters move whenever an option is added or reworded. Explanations therefore don&apos;t say
        &ldquo;B is correct&rdquo;. Writers use placeholders such as <code>\correct</code> or{" "}
        <code>{"\\answer2"}</code>, which the site turns into the right letter at the moment you see it.
      </p>

      <h2>Edits without editors</h2>
      <ul>
        <li>
          <strong>Every version is kept.</strong> Anyone signed in can improve a question, and anyone can restore an
          earlier version from its history, so a bad edit is one click from undone.
        </li>
        <li>
          <strong>No lost work.</strong> If two people edit the same question at once, the second save is stopped
          with a message instead of quietly overwriting the first person&apos;s changes.
        </li>
        <li>
          <strong>Limits on bursts.</strong> Each person can save up to 30 questions or edits an hour, which slows
          down vandalism without getting in anyone&apos;s way.
        </li>
        <li>
          <strong>Rules in the database.</strong> Who can see and change what is enforced by the database itself (its
          row level security), not just by the website, and a test script checks those rules by acting as different
          kinds of users.
        </li>
      </ul>

      <h2>Fast answers</h2>
      <p>
        While you read a question, the site quietly fetches its answer and explanation, so your result appears the
        moment you press &ldquo;Submit answer&rdquo;. Your answer is still sent to the server, which marks it again
        and saves it; if the question changed in the meantime, the server&apos;s verdict wins. The next question is
        loaded in the background too, so &ldquo;Next question&rdquo; opens straight away. (Every answer is public on
        GitHub anyway, so fetching it early gives nothing away.)
      </p>

      <h2>Questions that belong to everyone</h2>
      <p>
        Every question is released under the Creative Commons BY-SA 4.0 licence, and copies of the questions are kept in the{" "}
        <a href={`${REPO}/tree/main/questions`}>GitHub repository</a> as plain text files. Each file is checked by an
        automatic validator (options in order, placeholders that point at real options, citations that match the
        references) before it&apos;s accepted. If this website ever disappeared, the questions wouldn&apos;t. See{" "}
        <Link href="/licences">Licences</Link> and the <Link href="/manifesto">manifesto</Link>.
      </p>

      <h2>Small touches</h2>
      <ul>
        <li>
          A practice session lives in the page&apos;s address, so you can share a set of questions, and the header&apos;s
          Practise link takes you back to where you left off.
        </li>
        <li>
          Every {MILESTONE_EVERY} different questions you answer, a thank-you note appears once (going back over old
          questions doesn&apos;t count), remembered in your browser rather than on our servers.{" "}
          <MilestonePreview kind="donate">See the thank-you note</MilestonePreview>. In between, every{" "}
          {WRITE_PROMPT_EVERY} questions, a note suggests writing a question of your own.{" "}
          <MilestonePreview kind="write">See that note</MilestonePreview>. You can turn that one off on your{" "}
          <Link href="/account">Account</Link> page. An account made without an email gets a reminder to add one
          instead, every {ADD_EMAIL_EVERY} questions (except where the thank-you shows), since without one a forgotten
          password can&apos;t be reset. <MilestonePreview kind="add-email">See the reminder</MilestonePreview>.
        </li>
        <li>
          Right and wrong are always shown with words and symbols, not colour alone, and the site&apos;s pages are
          checked automatically for accessibility in light mode, dark mode and at phone width.
        </li>
      </ul>

      <p>
        Spotted something that could work better? <Link href="/feedback">Send feedback</Link>.
      </p>
    </main>
  );
}
