import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Licences · LibreMedicine",
  description: "How LibreMedicine's questions and code are licensed.",
};

export default function LicencesPage() {
  return (
    <main className="container prose">
      <h1>Licences</h1>
      <p>LibreMedicine is open in two parts, each under its own licence.</p>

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

      <h2>Code: MIT (provisional)</h2>
      <p>
        The website&apos;s code is currently under the MIT licence, which lets anyone use, copy and change it. This is
        provisional: the project may move to the AGPL, which would also require anyone running a modified copy as a
        website to share their changes.
      </p>
    </main>
  );
}
