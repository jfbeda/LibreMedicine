import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Licences · LibreMedicine",
  description: "How LibreMedicine's questions and code are licensed.",
};

export default function LicencesPage() {
  return (
    <main className="container prose">
      <h1>Licences</h1>
      <p>
        LibreMedicine is open in two parts, each under its own licence: the questions and the code that runs this site.
      </p>

      <h2>Questions: CC BY-SA 4.0</h2>
      <p>
        Every question is released under the{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">
          Creative Commons Attribution-ShareAlike 4.0 International licence
        </a>
        . You may copy, share and adapt the questions, including for commercial use, as long as you credit the authors
        and release what you make under the same licence. The link above has the full legal text.
      </p>
      <p>
        Contributors confirm that each question is their own original work and agree to release it under this licence.
        Tag descriptions are released under the same licence.
      </p>

      <h2>Images</h2>
      <p>
        An image in a question may carry its own licence, shown in the credit under the image with a link to its
        source and licence. Images drawn by contributors are released under CC BY-SA 4.0, like the questions. Other
        images are used under licences that allow anyone to reuse and change them: public domain, CC0, CC BY or CC
        BY-SA. If you reuse an image, follow the licence named in its credit.
      </p>

      <h2>Code: AGPL-3.0</h2>
      <p>
        The website&apos;s code is released under the{" "}
        <a href="https://www.gnu.org/licenses/agpl-3.0.html">GNU Affero General Public License, version 3</a> or (at
        your option) any later version. Anyone may use, study, change and share it. Anyone who runs a modified copy as a
        website must also offer its source code to the people using it, so the platform stays open, like the questions.
      </p>
      <p>
        <strong>Source code:</strong>{" "}
        <a href="https://github.com/jfbeda/LibreMedicine">github.com/jfbeda/LibreMedicine</a>
      </p>

      <h2>The LibreMedicine name and logo</h2>
      <p>
        The licences above cover the code and the questions. They don&apos;t cover the name &ldquo;LibreMedicine&rdquo;
        or its logo, which are kept for the official project.
      </p>
      <ul>
        <li>
          <strong>Forks are welcome.</strong> You may copy and change the code and questions under their licences, but a
          fork must use a different name and logo, and must not suggest that it is the official LibreMedicine or
          endorsed by it.
        </li>
        <li>
          <strong>Mentioning us is fine.</strong> Factual statements such as &ldquo;based on LibreMedicine&rdquo; or
          &ldquo;questions from LibreMedicine (CC BY-SA 4.0)&rdquo; are welcome, and the question licence asks you to
          credit the source.
        </li>
      </ul>
    </main>
  );
}
