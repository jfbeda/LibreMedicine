"""Tests for scripts/validate_questions.py.

Each invalid fixture breaks exactly one rule. Every test copies the
fixture(s) it needs into a fresh temporary folder and runs the validator
on that folder, so fixtures never interfere with each other.
"""
from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

import pytest

SCRIPTS = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SCRIPTS))

import validate_questions as vq  # noqa: E402

FIXTURES = Path(__file__).resolve().parent / "fixtures"
VALID = FIXTURES / "valid" / "test-valid-001.md"
INVALID = FIXTURES / "invalid"


def make_dir(tmp_path: Path, *files: Path) -> Path:
    qdir = tmp_path / "questions"
    qdir.mkdir()
    for f in files:
        shutil.copy(f, qdir / f.name)
    return qdir


def errors_for(qdir: Path) -> list[str]:
    return [e for errs in vq.validate_dir(qdir).values() for e in errs]


def test_empty_folder_passes(tmp_path):
    qdir = make_dir(tmp_path)
    assert vq.main(["validate", str(qdir)]) == 0


def test_valid_question_passes(tmp_path):
    qdir = make_dir(tmp_path, VALID)
    assert errors_for(qdir) == []
    assert vq.main(["validate", str(qdir)]) == 0


def test_template_is_skipped(tmp_path):
    root = Path(__file__).resolve().parents[2]
    qdir = make_dir(tmp_path, root / "questions" / "_template.md")
    assert vq.validate_dir(qdir) == {}


def test_licence_and_readme_are_skipped(tmp_path):
    root = Path(__file__).resolve().parents[2]
    qdir = make_dir(tmp_path, root / "questions" / "LICENSE.md")
    (qdir / "README.md").write_text("# Not a question\n", encoding="utf-8")
    assert vq.validate_dir(qdir) == {}


def test_valid_question_with_reference_and_date(tmp_path):
    text = VALID.read_text().replace(
        "references: []",
        "references:\n  - title: Example\n    publisher: Example body\n    year: 2024",
    ).replace("  - needs-reference\n", "").replace(
        "status: draft-needs-clinical-review", "status: reviewed"
    ).replace("last_reviewed: null", "last_reviewed: 2026-01-31")
    qdir = tmp_path / "q"
    qdir.mkdir()
    (qdir / VALID.name).write_text(text)
    assert errors_for(qdir) == []


def _with_references(tmp_path: Path, refs_yaml: str) -> list[str]:
    text = VALID.read_text().replace("references: []", "references:\n" + refs_yaml).replace(
        "  - needs-reference\n", ""
    )
    qdir = tmp_path / "q"
    qdir.mkdir()
    (qdir / VALID.name).write_text(text)
    return errors_for(qdir)


def test_reference_quote_is_optional_and_checked(tmp_path):
    """The sentence being cited is optional and must not be blank (task 41.5)."""
    assert _with_references(tmp_path, "  - title: Example guideline\n    quote: Give it first.") == []
    blank = tmp_path / "blank"
    blank.mkdir()
    assert _with_references(blank, "  - title: Example guideline\n    quote: \"  \"") != []


def test_reference_points_are_optional_checked_and_unique(tmp_path):
    """A reference's points, such as NICE recommendation 1.3.4 (task 47.1)."""
    ok = "  - title: Example guideline\n    points:\n      - label: 1.3.4\n        text: Offer it first.\n"
    assert _with_references(tmp_path, ok) == []
    for name, refs in {
        "no_text": "  - title: Example guideline\n    points:\n      - label: 1.3.4\n",
        "blank_label": "  - title: Example guideline\n    points:\n      - label: \"  \"\n        text: Offer it.\n",
        "extra_key": "  - title: Example guideline\n    points:\n      - label: 1.3.4\n        text: Offer it.\n        page: 3\n",
    }.items():
        d = tmp_path / name
        d.mkdir()
        assert _with_references(d, refs) != [], name
    dup = tmp_path / "dup"
    dup.mkdir()
    errors = _with_references(
        dup,
        "  - title: Example guideline\n    points:\n      - label: 1.3.4\n        text: One.\n      - label: \" 1.3.4\"\n        text: Two.\n",
    )
    assert any("more than once" in e for e in errors), errors



def test_reference_with_only_a_title_or_only_a_link_is_valid(tmp_path):
    """Title and publisher are optional (task 19.3); a title or a url is enough."""
    assert _with_references(tmp_path, "  - title: Example guideline\n  - url: https://example.org/guide") == []


@pytest.mark.parametrize(
    "refs_yaml",
    ["  - publisher: Example body\n", "  - year: 2024\n", "  - publisher: Example body\n    year: 2024\n"],
)
def test_reference_without_title_or_link_fails(tmp_path, refs_yaml):
    errs = _with_references(tmp_path, refs_yaml)
    assert any("needs a title or a url" in e for e in errs), errs


OWN_IMAGE = """image:
  url: https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.png
  source: own-work
  author: Anonymous
  licence: CC-BY-SA-4.0
  privacy_confirmed: true
"""

EXTERNAL_IMAGE = """image:
  url: https://abc.supabase.co/storage/v1/object/public/question-images/x/abcdefghijklmnop.jpg
  alt: ECG showing atrial fibrillation
  source: external
  author: Jane Doe
  licence: CC-BY-SA-3.0
  source_url: https://commons.wikimedia.org/wiki/File:Example.jpg
  title: Atrial fibrillation ECG
  changes: cropped
  privacy_confirmed: true
"""


def _with_image(tmp_path: Path, image_yaml: str) -> list[str]:
    text = VALID.read_text().replace("original_work: true", image_yaml + "original_work: true")
    qdir = tmp_path / "q"
    qdir.mkdir()
    (qdir / VALID.name).write_text(text)
    return errors_for(qdir)


@pytest.mark.parametrize("image_yaml", [OWN_IMAGE, EXTERNAL_IMAGE])
def test_image_with_full_credit_is_valid(tmp_path, image_yaml):
    """Both image routes (task 21.3) pass with their credit."""
    assert _with_image(tmp_path, image_yaml) == []


@pytest.mark.parametrize(
    "image_yaml, expected",
    [
        (OWN_IMAGE.replace("licence: CC-BY-SA-4.0", "licence: CC-BY-4.0"), "own-work image must be licensed"),
        (EXTERNAL_IMAGE.replace("  source_url: https://commons.wikimedia.org/wiki/File:Example.jpg\n", ""), "needs source_url"),
        (OWN_IMAGE.replace("  privacy_confirmed: true\n", ""), "privacy_confirmed must be true"),
        (OWN_IMAGE.replace("  author: Anonymous\n", ""), "image needs author"),
        (EXTERNAL_IMAGE.replace("licence: CC-BY-SA-3.0", "licence: CC-BY-NC-4.0"), "schema: image.licence"),
        ("image:\n  url: https://example.org/x.png\n  alt: An old image with no credit\n", "image needs source"),
    ],
)
def test_image_without_full_credit_fails(tmp_path, image_yaml, expected):
    errs = _with_image(tmp_path, image_yaml)
    assert any(expected in e for e in errs), errs


def test_image_copy_in_the_repository_must_exist(tmp_path):
    """export-questions writes image.file (task 39.12); the file has to be there."""
    with_copy = OWN_IMAGE + "  file: images/test-valid-001-abcdefghijklmnop.png\n"
    errs = _with_image(tmp_path, with_copy)
    assert any("no such file" in e for e in errs), errs
    images = tmp_path / "q" / "images"
    images.mkdir()
    (images / "test-valid-001-abcdefghijklmnop.png").write_bytes(b"png")
    assert errors_for(tmp_path / "q") == []


def test_image_copy_outside_images_folder_fails(tmp_path):
    errs = _with_image(tmp_path, OWN_IMAGE + "  file: ../secret.png\n")
    assert any("schema: image.file" in e for e in errs), errs


@pytest.mark.parametrize(
    "fixture, expected",
    [
        ("bad-filename-mismatch.md", "does not match filename"),
        ("bad-answer-not-option.md", "is not one of the option letters"),
        ("bad-original-work.md", "original_work must be true"),
        ("bad-missing-needs-reference.md", "needs-reference"),
        ("bad-empty-explanation.md", "explanation must not be empty"),
        ("bad-reviewed-no-date.md", "last_reviewed has no date"),
        ("bad-no-front-matter.md", "front matter"),
        ("bad-options-order.md", "alphabetical order"),
    ],
)
def test_invalid_fixture_fails(tmp_path, fixture, expected):
    qdir = make_dir(tmp_path, INVALID / fixture)
    errs = errors_for(qdir)
    assert any(expected in e for e in errs), errs
    assert vq.main(["validate", str(qdir)]) == 1


def test_duplicate_ids_fail(tmp_path):
    dup = INVALID / "duplicate-ids"
    qdir = make_dir(tmp_path, *sorted(dup.glob("*.md")))
    errs = errors_for(qdir)
    assert any("duplicate id 'dup-id-001'" in e for e in errs), errs
    assert vq.main(["validate", str(qdir)]) == 1


def test_impossible_date_is_reported_not_crashed(tmp_path):
    text = VALID.read_text().replace("last_reviewed: null", "last_reviewed: 2026-02-30")
    qdir = tmp_path / "q"
    qdir.mkdir()
    (qdir / VALID.name).write_text(text)
    errs = errors_for(qdir)
    assert any("check dates" in e for e in errs), errs
    assert vq.main(["validate", str(qdir)]) == 1


def test_command_line_exit_code(tmp_path):
    qdir = make_dir(tmp_path, INVALID / "bad-original-work.md")
    result = subprocess.run(
        [sys.executable, str(SCRIPTS / "validate_questions.py"), str(qdir)],
        capture_output=True,
        text=True,
    )
    assert result.returncode == 1
    assert "FAIL bad-original-work.md" in result.stdout


def test_status_and_last_reviewed_are_optional(tmp_path):
    """The bank has no review step, so a question may leave out status and last_reviewed."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    lines = [ln for ln in text.splitlines() if not ln.startswith(("status:", "last_reviewed:"))]
    (qdir / VALID.name).write_text("\n".join(lines) + "\n", encoding="utf-8")
    assert errors_for(qdir) == []


def test_location_and_exam_are_optional(tmp_path):
    """Writers may leave location and exam unselected."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    lines = [ln for ln in text.splitlines() if not ln.startswith(("location:", "exam:"))]
    (qdir / VALID.name).write_text("\n".join(lines) + "\n", encoding="utf-8")
    assert errors_for(qdir) == []


def test_difficulty_estimate_is_optional_but_checked(tmp_path):
    """Task 24.3: writers aren't asked for a difficulty; one that is given must be 1 to 5."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    assert "difficulty_estimate: 2" in text
    lines = [ln for ln in text.splitlines() if not ln.startswith("difficulty_estimate:")]
    (qdir / VALID.name).write_text("\n".join(lines) + "\n", encoding="utf-8")
    assert errors_for(qdir) == []

    (qdir / VALID.name).write_text(text.replace("difficulty_estimate: 2", "difficulty_estimate: 6"), encoding="utf-8")
    assert any("difficulty_estimate" in e for e in errors_for(qdir))


def test_natural_key_matches_the_website_sort():
    """Same order as compareNatural() in web/lib/questions/order.test.ts."""
    items = ["beta blocker", "10 mg", "Alpha", "2 mg", "alpha 2"]
    assert sorted(items, key=vq.natural_key) == ["2 mg", "10 mg", "Alpha", "alpha 2", "beta blocker"]
    assert sorted(["1.5 mg", "0.5 mg", "1 mg"], key=vq.natural_key) == ["0.5 mg", "1 mg", "1.5 mg"]


def test_optional_image_is_accepted_and_checked(tmp_path):
    """A question may carry one image with its credit; alt text is optional since task 24.4."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    credit = "  source: own-work\n  author: Anonymous\n  licence: CC-BY-SA-4.0\n  privacy_confirmed: true\n"
    with_image = text.replace(
        "original_work: true",
        "image:\n  url: https://abc.supabase.co/storage/v1/object/public/question-images/x/y.png\n"
        "  alt: Chest X-ray showing a left-sided pneumothorax\n" + credit + "original_work: true",
    )
    (qdir / VALID.name).write_text(with_image, encoding="utf-8")
    assert errors_for(qdir) == []

    no_alt = text.replace(
        "original_work: true",
        "image:\n  url: https://abc.supabase.co/storage/v1/object/public/question-images/x/y.png\n"
        + credit
        + "original_work: true",
    )
    (qdir / VALID.name).write_text(no_alt, encoding="utf-8")
    assert errors_for(qdir) == []

    long_alt = with_image.replace("Chest X-ray showing a left-sided pneumothorax", "x" * 301)
    (qdir / VALID.name).write_text(long_alt, encoding="utf-8")
    assert any("alt" in e for e in errors_for(qdir))


def test_explanation_placeholders_are_checked(tmp_path):
    """\\correct and \\answerA..E are fine; typos and missing options are errors."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    original = "B is right because this is a test fixture. A, C, D and E are wrong."

    def check(explanation: str) -> list[str]:
        (qdir / VALID.name).write_text(text.replace(original, explanation), encoding="utf-8")
        return errors_for(qdir)

    assert check("Answer \\correct is right. Answer \\answerE is wrong.") == []
    assert any("not a placeholder" in e for e in check("Answer \\answerF is wrong."))
    assert any("not a placeholder" in e for e in check("Answer \\answer1 is wrong."))
    assert any("not a placeholder" in e for e in check("Answer \\correctt is right."))

    four = text.replace("  E: Option E\n", "")
    (qdir / VALID.name).write_text(four.replace(original, "Answer \\answerE is wrong."), encoding="utf-8")
    assert any("no option E" in e for e in errors_for(qdir))


def test_option_explanations_are_optional_and_checked(tmp_path):
    """One reason per option (task 26.5): only real options, with valid placeholders."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    anchor = "tags:\n"
    assert anchor in text

    def check(block: str) -> list[str]:
        (qdir / VALID.name).write_text(text.replace(anchor, block + anchor, 1), encoding="utf-8")
        return errors_for(qdir)

    assert check("") == []
    assert check("option_explanations:\n  A: Wrong because \\correct fits better.\n  B: Right, as \\answerB shows.\n") == []
    assert any("no option F" in e or "option_explanations" in e for e in check("option_explanations:\n  F: Nope\n"))
    assert any(
        "option_explanations.A has '\\answer9'" in e for e in check("option_explanations:\n  A: See \\answer9.\n")
    )
    assert any("option_explanations" in e for e in check("option_explanations:\n  A: \"\"\n"))

    four = text.replace("  E: Option E\n", "")
    (qdir / VALID.name).write_text(four.replace(anchor, "option_explanations:\n  E: Gone\n" + anchor, 1), encoding="utf-8")
    assert any("option_explanations has E, but there is no option E" in e for e in errors_for(qdir))


def test_citations_are_checked(tmp_path):
    """\\cite{n} must be well-formed and point to a reference that exists (task 26.6)."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    original = "B is right because this is a test fixture. A, C, D and E are wrong."
    two_refs = (
        "references:\n"
        '  - title: "First source"\n'
        '  - url: "https://example.org/second"\n'
    )

    def check(explanation: str, refs: str | None = two_refs, extra: str = "") -> list[str]:
        body = text.replace(original, explanation)
        if refs is not None:
            body = body.replace("references: []\n", refs)
        body = body.replace("tags:\n", extra + "tags:\n", 1)
        (qdir / VALID.name).write_text(body, encoding="utf-8")
        return errors_for(qdir)

    assert check("Right \\cite{1}, see also \\cite{1, 2}.") == []
    assert check("No citations at all.", refs=None) == []
    assert any("cites reference 3, but there are 2" in e for e in check("Too far \\cite{3}."))
    assert any("cites reference 1, but there are 0" in e for e in check("None \\cite{1}.", refs=None))
    assert any("not a citation" in e for e in check("Typo \\cite{a}."))
    assert any("not a citation" in e for e in check("Typo \\cite[1]."))
    assert check("A page \\cite[p. 3]{1}, two \\cite[ch. 2]{1,2}.") == []
    assert any("cites reference 3, but there are 2" in e for e in check("Page too far \\cite[p. 3]{3}."))
    assert any("not a citation" in e for e in check("No number \\cite[p. 3]{}."))
    assert check("\\citation is just a word.") == []
    # \cite{?} reads "[citation needed]" (task 41.4), with or without references.
    assert check("Needs a source \\cite{?}.") == []
    assert check("Needs a source \\cite{?}.", refs=None) == []
    assert any("not a citation" in e for e in check("Note on a gap \\cite[p. 3]{?}."))
    reasons = "option_explanations:\n  A: Wrong \\cite{9}.\n"
    assert any("option_explanations.A cites reference 9" in e for e in check("Fine \\cite{1}.", extra=reasons))


def test_explanation_may_be_empty_when_every_wrong_option_is_explained(tmp_path):
    """Task 36.8: no explanation is fine if each wrong option has a reason; otherwise it's required."""
    qdir = tmp_path / "questions"
    qdir.mkdir()
    text = VALID.read_text(encoding="utf-8")
    old = "explanation: |\n  B is right because this is a test fixture. A, C, D and E are wrong.\n"
    assert old in text

    def check(replacement: str) -> list[str]:
        (qdir / VALID.name).write_text(text.replace(old, replacement, 1), encoding="utf-8")
        return errors_for(qdir)

    all_wrong = "option_explanations:\n  A: Not A.\n  C: Not C.\n  D: Not D.\n  E: Not E.\n"
    assert check('explanation: ""\n' + all_wrong) == []
    missing_e = "option_explanations:\n  A: Not A.\n  C: Not C.\n  D: Not D.\n  B: B is right.\n"
    assert any("explanation must not be empty" in e for e in check('explanation: ""\n' + missing_e))
    assert any("explanation must not be empty" in e for e in check('explanation: ""\n'))
